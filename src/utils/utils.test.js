import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  addIsoDays,
  defaultDate,
  dueDateForPeriod,
  generationPeriodFor,
  formatDate,
  formatMoney,
  formatPaymentDate,
  isoToday,
  monthKeyFromFilters,
  monthRange,
  parseLocalDate,
  paymentStatus,
  pendingTemplateOccurrences,
  quickFilters,
  reminderBuckets,
  shiftMonth,
} from "./utils";

describe("utils · fechas", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2027, 0, 15, 10, 30));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("defaultDate devuelve el día 1 del mes actual", () => {
    expect(defaultDate()).toBe("2027-01-01");
  });

  it("isoToday devuelve la fecha local en YYYY-MM-DD", () => {
    expect(isoToday()).toBe("2027-01-15");
  });

  it("parseLocalDate interpreta date-only sin corrimiento de zona", () => {
    const date = parseLocalDate("2027-01-09");
    expect(date.getFullYear()).toBe(2027);
    expect(date.getMonth()).toBe(0);
    expect(date.getDate()).toBe(9);
  });

  it("parseLocalDate interpreta datetime y descarta valores inválidos", () => {
    const date = parseLocalDate("2027-01-09T23:45:00");
    expect(date.getHours()).toBe(23);
    expect(date.getMinutes()).toBe(45);
    expect(parseLocalDate("no-es-fecha")).toBeNull();
    expect(parseLocalDate(null)).toBeNull();
  });

  it("formatDate y formatPaymentDate usan el locale pedido", () => {
    expect(formatDate("2027-01-09", "en-US")).toBe("01/09/2027");
    expect(formatPaymentDate("2027-01-09T09:05:00", "en-US")).toBe(
      "01/09/2027 09:05",
    );
    expect(formatDate("2027-01-09", "es-CO")).toBe("09/01/2027");
  });

  it("formatMoney agrupa miles y tolera vacíos", () => {
    expect(formatMoney(1395500, "en-US")).toBe("$1,395,500");
    expect(formatMoney(null, "en-US")).toBe("$0");
  });
});

describe("utils · quickFilters", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2027, 0, 15, 10, 30));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  const valueOf = (id) => quickFilters.find((f) => f.id === id).get();

  it("overdue vence hasta ayer", () => {
    expect(valueOf("overdue")).toEqual({
      deadlineSince: "",
      deadlineUntil: "2027-01-14",
    });
  });

  it("today cubre solo el día de hoy", () => {
    expect(valueOf("today")).toEqual({
      deadlineSince: "2027-01-15",
      deadlineUntil: "2027-01-15",
    });
  });

  it("month arranca el día 1 sin tope", () => {
    expect(valueOf("month")).toEqual({
      deadlineSince: "2027-01-01",
      deadlineUntil: "",
    });
  });

  it("next30 cubre de hoy a 30 días", () => {
    expect(valueOf("next30")).toEqual({
      deadlineSince: "2027-01-15",
      deadlineUntil: "2027-02-14",
    });
  });

  it("all no aplica fechas", () => {
    expect(valueOf("all")).toEqual({ deadlineSince: "", deadlineUntil: "" });
  });
});

describe("utils · navegación de meses", () => {
  it("monthRange cubre del primer al último día del mes", () => {
    expect(monthRange("2027-01")).toEqual({
      deadlineSince: "2027-01-01",
      deadlineUntil: "2027-01-31",
    });
    expect(monthRange("2027-04")).toEqual({
      deadlineSince: "2027-04-01",
      deadlineUntil: "2027-04-30",
    });
    expect(monthRange("2028-02")).toEqual({
      deadlineSince: "2028-02-01",
      deadlineUntil: "2028-02-29",
    });
    expect(monthRange("2027-02")).toEqual({
      deadlineSince: "2027-02-01",
      deadlineUntil: "2027-02-28",
    });
  });

  it("shiftMonth cruza el cambio de año en ambos sentidos", () => {
    expect(shiftMonth("2027-12", 1)).toBe("2028-01");
    expect(shiftMonth("2027-01", -1)).toBe("2026-12");
    expect(shiftMonth("2027-01", 1)).toBe("2027-02");
  });

  it("monthKeyFromFilters reconoce el rango de mes y rechaza otros filtros", () => {
    expect(
      monthKeyFromFilters({
        deadlineSince: "2027-02-01",
        deadlineUntil: "2027-02-28",
      }),
    ).toBe("2027-02");
    expect(
      monthKeyFromFilters({ deadlineSince: "2027-02-01", deadlineUntil: "" }),
    ).toBe("2027-02");
    expect(
      monthKeyFromFilters({
        deadlineSince: "2027-02-01",
        deadlineUntil: "2027-03-15",
      }),
    ).toBeNull();
    expect(
      monthKeyFromFilters({ deadlineSince: "", deadlineUntil: "" }),
    ).toBeNull();
  });
});

describe("utils · reminderBuckets", () => {
  const today = "2027-01-15";
  const base = { amount: 100, totalPaid: 0 };
  const bills = [
    { ...base, id: "today", paymentDeadline: today },
    { ...base, id: "tomorrow", paymentDeadline: "2027-01-16" },
    { ...base, id: "inTwoDays", paymentDeadline: "2027-01-17" },
    {
      ...base,
      id: "paidToday",
      amount: 100,
      totalPaid: 100,
      paymentDeadline: today,
    },
    { ...base, id: "yesterday", paymentDeadline: "2027-01-14" },
    { ...base, id: "overdue", paymentDeadline: "2027-01-10" },
    { ...base, id: "threeDays", paymentDeadline: "2027-01-18" },
    { ...base, id: "noDeadline" },
  ];
  const ids = (bucket) => bucket.bills.map((bill) => bill.id);

  it("agrupa facturas a 0, 1 y 2 días", () => {
    const buckets = reminderBuckets(bills, today);

    expect(buckets.map((bucket) => bucket.id)).toEqual([
      "today",
      "tomorrow",
      "inTwoDays",
    ]);
    expect(ids(buckets[0])).toEqual(["today"]);
    expect(ids(buckets[1])).toEqual(["tomorrow"]);
    expect(ids(buckets[2])).toEqual(["inTwoDays"]);
  });

  it("excluye pagadas, vencidas, de ayer, a 3 días y sin vencimiento", () => {
    const included = reminderBuckets(bills, today).flatMap(ids);

    expect(included).not.toContain("paidToday");
    expect(included).not.toContain("yesterday");
    expect(included).not.toContain("overdue");
    expect(included).not.toContain("threeDays");
    expect(included).not.toContain("noDeadline");
  });
});

describe("utils · addIsoDays", () => {
  it("suma días cruzando el límite de mes y de año", () => {
    expect(addIsoDays("2027-01-30", 2)).toBe("2027-02-01");
    expect(addIsoDays("2027-12-31", 1)).toBe("2028-01-01");
    expect(addIsoDays("2027-01-15", 2)).toBe("2027-01-17");
  });
});

describe("utils · paymentStatus", () => {
  const today = "2027-01-15";

  it("pagado cuando lo pagado alcanza el monto", () => {
    expect(
      paymentStatus(
        { amount: 100, totalPaid: 100, paymentDeadline: "2026-12-01" },
        today,
      ),
    ).toBe("paid");
  });

  it("parcial cuando hay pago pero no alcanza y no venció", () => {
    expect(
      paymentStatus(
        { amount: 100, totalPaid: 40, paymentDeadline: today },
        today,
      ),
    ).toBe("partial");
  });

  it("vencido tiene prioridad sobre parcial", () => {
    expect(
      paymentStatus(
        { amount: 100, totalPaid: 40, paymentDeadline: "2027-01-14" },
        today,
      ),
    ).toBe("overdue");
  });

  it("pendiente cuando no hay pagos y no venció", () => {
    expect(
      paymentStatus(
        { amount: 100, totalPaid: null, paymentDeadline: "2027-02-01" },
        today,
      ),
    ).toBe("pending");
  });

  it("el día de vencimiento todavía no está vencido", () => {
    expect(
      paymentStatus(
        { amount: 100, totalPaid: 0, paymentDeadline: today },
        today,
      ),
    ).toBe("pending");
  });

  it("sin fecha de vencimiento no vence", () => {
    expect(paymentStatus({ amount: 100, totalPaid: 0 }, today)).toBe("pending");
  });
});

describe("utils · generación de plantillas", () => {
  it("generationPeriodFor apunta al mes siguiente solo en los últimos 5 días", () => {
    expect(generationPeriodFor("2026-01-26")).toBe("2026-01");
    expect(generationPeriodFor("2026-01-27")).toBe("2026-02");
    expect(generationPeriodFor("2026-01-31")).toBe("2026-02");
    expect(generationPeriodFor("2027-02-23")).toBe("2027-02");
    expect(generationPeriodFor("2027-02-24")).toBe("2027-03");
    expect(generationPeriodFor("2028-02-24")).toBe("2028-02");
    expect(generationPeriodFor("2028-02-25")).toBe("2028-03");
    expect(generationPeriodFor("2027-04-25")).toBe("2027-04");
    expect(generationPeriodFor("2027-04-26")).toBe("2027-05");
    expect(generationPeriodFor("2027-12-27")).toBe("2028-01");
  });

  it("dueDateForPeriod acota el día al último día del mes destino", () => {
    expect(dueDateForPeriod("2027-02", 31)).toBe("2027-02-28");
    expect(dueDateForPeriod("2028-02", 31)).toBe("2028-02-29");
    expect(dueDateForPeriod("2027-04", 31)).toBe("2027-04-30");
    expect(dueDateForPeriod("2027-01", 15)).toBe("2027-01-15");
  });

  it("pendingTemplateOccurrences arma filas para plantillas activas sin registro previo", () => {
    const templates = [
      {
        id: "t1",
        billName: "Luz",
        description: null,
        amount: 150000,
        dueDay: 31,
        paymentMethod: "Efectivo",
        isActive: true,
      },
      {
        id: "t2",
        billName: "Agua",
        description: null,
        amount: 90000,
        dueDay: 5,
        paymentMethod: "Transferencia",
        isActive: true,
      },
      {
        id: "t3",
        billName: "Gas",
        amount: 50000,
        dueDay: 10,
        isActive: false,
      },
      {
        id: "t4",
        billName: "Otro",
        description: "Internet",
        amount: 80000,
        dueDay: 10,
        paymentMethod: null,
        isActive: true,
      },
    ];

    expect(pendingTemplateOccurrences(templates, ["t2"], "2027-02")).toEqual([
      {
        billName: "Luz",
        description: null,
        amount: 150000,
        paymentDeadline: "2027-02-28",
        paymentDate: null,
        totalPaid: 0,
        paymentMethod: "Efectivo",
        templateId: "t1",
        period: "2027-02",
      },
      {
        billName: "Otro",
        description: "Internet",
        amount: 80000,
        paymentDeadline: "2027-02-10",
        paymentDate: null,
        totalPaid: 0,
        paymentMethod: null,
        templateId: "t4",
        period: "2027-02",
      },
    ]);
  });
});
