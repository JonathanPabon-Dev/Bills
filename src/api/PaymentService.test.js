import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../supabase/supabaseClient", () => ({
  supabase: { from: vi.fn() },
  validateConnection: vi.fn(async () => true),
}));

const { summarizeBills } = await import("./PaymentService");
const { default: PaymentService } = await import("./PaymentService");
const { supabase, validateConnection } = await import(
  "../supabase/supabaseClient"
);

const today = new Date(2027, 0, 15, 12, 0);

describe("PaymentService · summarizeBills", () => {
  it("suma monto, pagado y saldo pendiente del conjunto filtrado", () => {
    const summary = summarizeBills(
      [
        { amount: 240000, totalPaid: 240000, paymentDeadline: "2027-01-09" },
        { amount: 553000, totalPaid: 221000, paymentDeadline: "2027-01-31" },
      ],
      today,
    );

    expect(summary.totalAmount).toBe(793000);
    expect(summary.totalPaid).toBe(461000);
    expect(summary.remaining).toBe(332000);
    expect(summary.count).toBe(2);
  });

  it("acumula el monto por medio de pago", () => {
    const summary = summarizeBills(
      [
        { amount: 100, paymentMethod: "Efectivo", paymentDeadline: "2027-01-09" },
        { amount: 300, paymentMethod: "Transferencia", paymentDeadline: "2027-01-09" },
        { amount: 200, paymentMethod: "Efectivo", paymentDeadline: "2027-01-09" },
        { amount: 50, paymentDeadline: "2027-01-09" },
      ],
      today,
    );

    expect(summary.methods).toEqual({ Efectivo: 300, Transferencia: 300, "": 50 });
  });

  it("no cuenta saldo negativo cuando se pagó de más", () => {
    const summary = summarizeBills(
      [{ amount: 100, totalPaid: 150, paymentDeadline: "2027-01-09" }],
      today,
    );

    expect(summary.remaining).toBe(0);
    expect(summary.totalPaid).toBe(150);
  });

  it("separa vencidas de pendientes y excluye las pagadas de ambas", () => {
    const summary = summarizeBills(
      [
        { amount: 100, totalPaid: 100, paymentDeadline: "2026-12-01" },
        { amount: 200, totalPaid: 0, paymentDeadline: "2027-01-14" },
        { amount: 300, totalPaid: 50, paymentDeadline: "2027-01-10" },
        { amount: 400, totalPaid: 0, paymentDeadline: "2027-02-01" },
        { amount: 500, totalPaid: 0, paymentDeadline: "2027-01-15" },
      ],
      today,
    );

    expect(summary.count).toBe(5);
    expect(summary.overdueCount).toBe(2);
    expect(summary.pendingCount).toBe(2);
  });

  it("devuelve ceros con la lista vacía", () => {
    expect(summarizeBills([], today)).toEqual({
      totalAmount: 0,
      totalPaid: 0,
      remaining: 0,
      count: 0,
      pendingCount: 0,
      overdueCount: 0,
      methods: {},
    });
  });
});

describe("PaymentService · getUpcomingBills", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    validateConnection.mockResolvedValue(true);
    supabase.from.mockReset();
  });

  it("devuelve las facturas próximas consultando el rango de fechas", async () => {
    const rows = [
      {
        id: "a",
        billName: "Luz",
        description: null,
        amount: 150000,
        totalPaid: 0,
        paymentDeadline: "2027-01-16",
        paymentMethod: "Efectivo",
      },
    ];
    const chain = {
      select: vi.fn().mockReturnThis(),
      gte: vi.fn().mockReturnThis(),
      lte: vi.fn().mockReturnThis(),
      order: vi.fn().mockResolvedValue({ data: rows, error: null }),
    };
    supabase.from.mockReturnValue(chain);

    await expect(
      PaymentService.getUpcomingBills({
        from: "2027-01-15",
        until: "2027-01-17",
      }),
    ).resolves.toEqual(rows);
    expect(supabase.from).toHaveBeenCalledWith("bills");
    expect(chain.select).toHaveBeenCalledWith(
      "id, billName, description, amount, totalPaid, paymentDeadline, paymentMethod",
    );
    expect(chain.gte).toHaveBeenCalledWith("paymentDeadline", "2027-01-15");
    expect(chain.lte).toHaveBeenCalledWith("paymentDeadline", "2027-01-17");
    expect(chain.order).toHaveBeenCalledWith("paymentDeadline", {
      ascending: true,
    });
  });

  it("rechaza cuando Supabase devuelve error", async () => {
    const dbError = new Error("boom");
    const chain = {
      select: vi.fn().mockReturnThis(),
      gte: vi.fn().mockReturnThis(),
      lte: vi.fn().mockReturnThis(),
      order: vi.fn().mockResolvedValue({ data: null, error: dbError }),
    };
    supabase.from.mockReturnValue(chain);
    const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    await expect(
      PaymentService.getUpcomingBills({
        from: "2027-01-15",
        until: "2027-01-17",
      }),
    ).rejects.toBe(dbError);
    expect(consoleSpy).toHaveBeenCalledWith(
      "Error fetching upcoming bills:",
      dbError,
    );
  });

  it("corta la consulta cuando validateConnection devuelve false", async () => {
    validateConnection.mockResolvedValueOnce(false);
    supabase.from.mockClear();
    const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    await expect(
      PaymentService.getUpcomingBills({
        from: "2027-01-15",
        until: "2027-01-17",
      }),
    ).rejects.toThrow("Connection error!");
    expect(supabase.from).not.toHaveBeenCalled();
    expect(consoleSpy).toHaveBeenCalled();
  });
});

describe("PaymentService · errores de red y conexión", () => {
  it("corta la lectura cuando validateConnection devuelve false", async () => {
    validateConnection.mockResolvedValueOnce(false);
    supabase.from.mockClear();

    await expect(PaymentService.getPayments()).rejects.toThrow(
      "Connection error!",
    );
    expect(supabase.from).not.toHaveBeenCalled();
  });

  it("rechaza createPayment con el error de red en vez de resolver undefined", async () => {
    const networkError = new Error("Failed to fetch");
    supabase.from.mockReturnValue({
      insert: vi.fn().mockRejectedValue(networkError),
    });

    await expect(
      PaymentService.createPayment({ billName: "Luz", amount: 100 }),
    ).rejects.toBe(networkError);
  });

  it("rechaza updatePayment y deletePayment cuando Supabase devuelve error", async () => {
    const dbError = new Error("new row violates row-level security policy");
    supabase.from.mockReturnValue({
      update: vi.fn().mockReturnValue({
        eq: vi.fn().mockResolvedValue({ status: 403, error: dbError }),
      }),
      delete: vi.fn().mockReturnValue({
        eq: vi.fn().mockRejectedValue(new Error("Failed to fetch")),
      }),
    });

    await expect(PaymentService.updatePayment({ id: 1 })).rejects.toBe(
      dbError,
    );
    await expect(PaymentService.deletePayment(1)).rejects.toThrow(
      "Failed to fetch",
    );
  });

  it("devuelve la respuesta cuando la escritura sucede", async () => {
    const response = { status: 201, error: null };
    supabase.from.mockReturnValue({
      insert: vi.fn().mockResolvedValue(response),
    });

    await expect(PaymentService.createPayment({})).resolves.toBe(response);
  });
});
