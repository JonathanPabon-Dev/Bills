import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import PaymentContainer from "./PaymentContainer";
import { currentMonthKey, monthRange } from "../utils/utils";
import { renderWithLanguage } from "../test/render";

const mocks = vi.hoisted(() => ({
  paymentService: {
    getPayments: vi.fn(),
    getPaymentsSummary: vi.fn(),
    getUpcomingBills: vi.fn(),
    createPayment: vi.fn(),
    updatePayment: vi.fn(),
    deletePayment: vi.fn(),
    findDuplicatePayment: vi.fn(),
  },
  toast: { success: vi.fn(), error: vi.fn(), info: vi.fn() },
  swal: { fire: vi.fn(() => Promise.resolve({ isConfirmed: false })) },
  notify: vi.fn(),
  generateRecurringPayments: vi.fn(),
}));

vi.mock("../api/PaymentService", () => ({ default: mocks.paymentService }));
vi.mock("react-toastify", () => ({ toast: mocks.toast }));
vi.mock("sweetalert2", () => ({ default: mocks.swal }));
vi.mock("../pwa/notifications", () => ({
  showDueReminderNotifications: mocks.notify,
}));
vi.mock("../templates/recurringPayments", () => ({
  generateRecurringPayments: mocks.generateRecurringPayments,
}));

const money = (value) => `$${Number(value).toLocaleString("es-CO")}`;

const payments = [
  {
    id: "a",
    billName: "Agua",
    amount: 240000,
    totalPaid: 240000,
    paymentDeadline: "2099-01-09",
    paymentMethod: "Efectivo",
  },
  {
    id: "b",
    billName: "Arriendo",
    amount: 553000,
    totalPaid: 221000,
    paymentDeadline: "2000-01-31",
    paymentMethod: "Transferencia",
  },
];

const summary = {
  totalAmount: 793000,
  totalPaid: 461000,
  remaining: 332000,
  count: 2,
  pendingCount: 2,
  overdueCount: 3,
  methods: { Efectivo: 300000, Transferencia: 413000, Crédito: 80000 },
};

beforeEach(() => {
  vi.clearAllMocks();
  mocks.paymentService.getPayments.mockResolvedValue({
    data: payments,
    totalItems: payments.length,
  });
  mocks.paymentService.getPaymentsSummary.mockResolvedValue(summary);
  mocks.paymentService.getUpcomingBills.mockResolvedValue([]);
  mocks.notify.mockResolvedValue([]);
  mocks.generateRecurringPayments.mockResolvedValue({
    period: "",
    created: 0,
  });
  mocks.paymentService.createPayment.mockResolvedValue({ status: 201 });
  mocks.paymentService.updatePayment.mockResolvedValue({ status: 204 });
  mocks.paymentService.findDuplicatePayment.mockResolvedValue(null);
});

describe("PaymentContainer", () => {
  it("muestra el hero y el bento con los totales del período", async () => {
    renderWithLanguage(<PaymentContainer />);

    expect(await screen.findByText(money(332000))).toBeInTheDocument();
    expect(screen.getByText("2 facturas")).toBeInTheDocument();
    const hero = document.getElementById("period-total").closest("section");
    expect(hero.textContent).not.toMatch(/Falta pagar/);

    const bento = screen.getByRole("region", { name: "Resumen del período" });
    expect(within(bento).getByText("Pagado")).toBeInTheDocument();
    expect(within(bento).getByText(money(461000))).toBeInTheDocument();
    expect(
      within(bento).getByText("58% del total", { selector: "p" }),
    ).toBeInTheDocument();
    const pending = within(bento).getByText("Pendientes").parentElement;
    const overdue = within(bento).getByText("Vencidas").parentElement;
    expect(within(pending).getByText("2")).toBeInTheDocument();
    expect(within(overdue).getByText("3")).toBeInTheDocument();
  });

  it("muestra recordatorios de vencimientos próximos y excluye pagados y lejanos", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2027, 0, 15, 10, 0));
    mocks.paymentService.getUpcomingBills.mockResolvedValue([
      {
        id: "r1",
        billName: "Agua",
        amount: 100,
        totalPaid: 0,
        paymentDeadline: "2027-01-15",
        paymentMethod: "Efectivo",
      },
      {
        id: "r2",
        billName: "Luz",
        amount: 100,
        totalPaid: 0,
        paymentDeadline: "2027-01-16",
        paymentMethod: "Efectivo",
      },
      {
        id: "r3",
        billName: "Gas",
        amount: 100,
        totalPaid: 0,
        paymentDeadline: "2027-01-17",
        paymentMethod: "Efectivo",
      },
      {
        id: "r4",
        billName: "Arriendo",
        amount: 100,
        totalPaid: 0,
        paymentDeadline: "2027-01-18",
        paymentMethod: "Efectivo",
      },
      {
        id: "r5",
        billName: "Cine",
        amount: 100,
        totalPaid: 100,
        paymentDeadline: "2027-01-15",
        paymentMethod: "Efectivo",
      },
    ]);
    renderWithLanguage(<PaymentContainer />);

    const reminders = await screen.findByRole("region", {
      name: "Próximos vencimientos",
    });
    expect(mocks.paymentService.getUpcomingBills).toHaveBeenCalledWith({
      from: "2027-01-15",
      until: "2027-01-17",
    });
    expect(within(reminders).getByText("Vence hoy")).toBeInTheDocument();
    expect(within(reminders).getByText("Vence mañana")).toBeInTheDocument();
    expect(within(reminders).getByText("Vence en 2 días")).toBeInTheDocument();
    expect(within(reminders).getByText("Agua")).toBeInTheDocument();
    expect(within(reminders).getByText("Luz")).toBeInTheDocument();
    expect(within(reminders).getByText("Gas")).toBeInTheDocument();
    expect(within(reminders).queryByText("Arriendo")).toBeNull();
    expect(within(reminders).queryByText("Cine")).toBeNull();
    vi.useRealTimers();
  });

  it("ignora recordatorios viejos si llega una respuesta posterior", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2027, 0, 15, 10, 0));
    const user = userEvent.setup();
    let resolveFirst;
    let resolveSecond;
    mocks.paymentService.getUpcomingBills
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            resolveFirst = resolve;
          }),
      )
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            resolveSecond = resolve;
          }),
      );
    renderWithLanguage(<PaymentContainer />);
    await screen.findByText(money(332000));

    const bento = screen.getByRole("region", { name: "Resumen del período" });
    await user.click(within(bento).getByText("Vencidas").closest("button"));
    await waitFor(() =>
      expect(mocks.paymentService.getUpcomingBills).toHaveBeenCalledTimes(2),
    );

    resolveSecond([
      {
        id: "new",
        billName: "Gas",
        amount: 100,
        totalPaid: 0,
        paymentDeadline: "2027-01-15",
      },
    ]);
    const region = await screen.findByRole("region", {
      name: "Próximos vencimientos",
    });
    expect(within(region).getByText("Gas")).toBeInTheDocument();

    resolveFirst([
      {
        id: "old",
        billName: "Arriendo",
        amount: 100,
        totalPaid: 0,
        paymentDeadline: "2027-01-15",
      },
    ]);
    await waitFor(() =>
      expect(within(region).queryByText("Arriendo")).toBeNull(),
    );
    expect(within(region).getByText("Gas")).toBeInTheDocument();
    vi.useRealTimers();
  });

  it("no rompe el panel si falla el envío de notificaciones", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2027, 0, 15, 10, 0));
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    mocks.paymentService.getUpcomingBills.mockResolvedValue([
      {
        id: "r1",
        billName: "Agua",
        amount: 100,
        totalPaid: 0,
        paymentDeadline: "2027-01-15",
      },
    ]);
    mocks.notify.mockRejectedValueOnce(new Error("blocked"));
    renderWithLanguage(<PaymentContainer />);

    await screen.findByText(money(332000));
    expect(
      screen.getByRole("region", { name: "Próximos vencimientos" }),
    ).toBeInTheDocument();
    await waitFor(() =>
      expect(errorSpy).toHaveBeenCalledWith(
        "Error notifying reminders:",
        expect.any(Error),
      ),
    );
    vi.useRealTimers();
  });

  it("muestra el total del mes en muted, a la derecha y antes de la barra", async () => {
    renderWithLanguage(<PaymentContainer />);
    await screen.findByText(money(332000));

    const bento = screen.getByRole("region", { name: "Resumen del período" });
    const tile = within(bento).getByText("Pagado").closest("button");
    expect(within(tile).getByText(money(461000))).toBeInTheDocument();
    const total = within(tile).getByText(money(793000));
    expect(total.className).toContain("text-[11px]");
    expect(total.className).toContain("text-muted-foreground");
    expect(total.className).toContain("text-right");
    expect(total.className).toContain("md:order-2");
    expect(total.parentElement.className).toContain("md:flex");
    expect(tile.textContent).not.toMatch(/Total/);
    const bar = within(tile).getByRole("img");
    expect(
      total.compareDocumentPosition(bar) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("muestra el porcentaje como tooltip de la barra y lo oculta en escritorio", async () => {
    renderWithLanguage(<PaymentContainer />);
    await screen.findByText(money(332000));

    const bento = screen.getByRole("region", { name: "Resumen del período" });
    const tile = within(bento).getByText("Pagado").closest("button");
    const bar = within(tile).getByRole("img");
    const tooltip = within(bar).getByText("58% del total", { selector: "span" });
    expect(tooltip).toHaveAttribute("aria-hidden", "true");
    expect(tooltip.className).toContain("opacity-0");
    expect(tooltip.className).toContain("group-hover:opacity-100");
    expect(tooltip.className).toContain("group-focus:opacity-100");
    expect(tooltip.style.left).toBe("58%");
    expect(bar).toHaveAttribute("tabindex", "0");

    const note = within(tile).getByText("58% del total", {
      selector: "p",
    });
    expect(note.className).toContain("md:hidden");
  });

  it("omite medios con 0% y reparte la torta en 100 con conic-gradient", async () => {
    mocks.paymentService.getPaymentsSummary.mockResolvedValueOnce({
      ...summary,
      methods: { A: 1, B: 1, C: 1, D: 0 },
    });
    renderWithLanguage(<PaymentContainer />);
    await screen.findByText(money(332000));

    const bento = screen.getByRole("region", { name: "Resumen del período" });
    const methods = within(bento).getByText("Métodos de pago").parentElement;
    const pie = within(methods).getByRole("img");
    expect(pie.style.background).toContain("conic-gradient");
    const items = within(methods).getAllByRole("listitem");
    expect(items).toHaveLength(3);
    expect(
      items.reduce(
        (acc, item) => acc + Number(item.textContent.match(/(\d+)%/)[1]),
        0,
      ),
    ).toBe(100);
    expect(within(methods).queryByText("D")).toBeNull();
  });

  it("muestra el totalizador del mes y la torta por medio de pago", async () => {
    renderWithLanguage(<PaymentContainer />);
    await screen.findByText(money(332000));

    const bento = screen.getByRole("region", { name: "Resumen del período" });
    expect(within(bento).getByText(money(793000))).toBeInTheDocument();

    const methods = within(bento).getByText("Métodos de pago").parentElement;
    const pie = within(methods).getByRole("img");
    expect(pie.style.background).toContain("conic-gradient");
    expect(pie).toHaveAccessibleName(
      "Reparto por medio de pago: Transferencia 52%, Efectivo 38%, Crédito 10%",
    );
    expect(within(methods).getByText("52%")).toBeInTheDocument();
    expect(within(methods).getByText("38%")).toBeInTheDocument();
    expect(within(methods).getByText("10%")).toBeInTheDocument();
  });

  it("lista los pagos como cards y como tabla", async () => {
    renderWithLanguage(<PaymentContainer />);

    await waitFor(() => expect(screen.getAllByRole("article")).toHaveLength(2));
    expect(screen.getByRole("table")).toBeInTheDocument();
  });

  it("navega mes a mes con botones a los lados del período mostrado", async () => {
    const user = userEvent.setup();
    const now = new Date();
    const pad = (value) => String(value).padStart(2, "0");
    const rangeOf = (monthDate) => {
      const year = monthDate.getFullYear();
      const month = pad(monthDate.getMonth() + 1);
      const lastDay = new Date(year, monthDate.getMonth() + 1, 0).getDate();
      return {
        deadlineSince: `${year}-${month}-01`,
        deadlineUntil: `${year}-${month}-${pad(lastDay)}`,
      };
    };
    const labelOf = (monthDate) => {
      const monthName = monthDate
        .toLocaleDateString("es-CO", { month: "long" })
        .replace(/^./, (letter) => letter.toUpperCase());
      return `${monthName} ${monthDate.getFullYear()}`;
    };
    const currentMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const nextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1);
    const previousMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);

    renderWithLanguage(<PaymentContainer />);
    await screen.findByText(money(332000));

    const hero = document.getElementById("period-total").closest("section");
    const heroButtons = within(hero).getAllByRole("button");
    expect(heroButtons).toHaveLength(3);
    expect(heroButtons[0]).toHaveAccessibleName("Mes anterior");
    expect(heroButtons[1]).toHaveAccessibleName(
      `Elegir período: ${labelOf(currentMonth)}`,
    );
    expect(heroButtons[2]).toHaveAccessibleName("Mes siguiente");
    expect(within(hero).getByText(labelOf(currentMonth))).toBeInTheDocument();

    const clickNav = async (name) => {
      const [button] = screen.getAllByRole("button", { name });
      await user.click(button);
    };

    await clickNav("Mes siguiente");
    await waitFor(() =>
      expect(mocks.paymentService.getPayments).toHaveBeenCalledWith(
        { ...rangeOf(nextMonth), billName: "" },
        1,
        10,
      ),
    );
    expect(screen.getAllByText(labelOf(nextMonth)).length).toBeGreaterThan(0);

    await clickNav("Mes anterior");
    await clickNav("Mes anterior");
    await waitFor(() =>
      expect(mocks.paymentService.getPayments).toHaveBeenCalledWith(
        { ...rangeOf(previousMonth), billName: "" },
        1,
        10,
      ),
    );
    expect(
      screen.getAllByText(labelOf(previousMonth)).length,
    ).toBeGreaterThan(0);
  });

  it("permite elegir cualquier mes desde el botón del período y volver a todos", async () => {
    const user = userEvent.setup();
    const now = new Date();
    const pad = (value) => String(value).padStart(2, "0");
    const target = new Date(now.getFullYear(), now.getMonth() + 1, 1);
    const rangeOf = (monthDate) => {
      const year = monthDate.getFullYear();
      const month = pad(monthDate.getMonth() + 1);
      const lastDay = new Date(year, monthDate.getMonth() + 1, 0).getDate();
      return {
        deadlineSince: `${year}-${month}-01`,
        deadlineUntil: `${year}-${month}-${pad(lastDay)}`,
      };
    };
    const monthNameOf = (monthDate) =>
      monthDate
        .toLocaleDateString("es-CO", { month: "long" })
        .replace(/^./, (letter) => letter.toUpperCase());
    const labelOf = (monthDate) =>
      `${monthNameOf(monthDate)} ${monthDate.getFullYear()}`;

    renderWithLanguage(<PaymentContainer />);
    await screen.findByText(money(332000));

    await user.click(
      screen.getAllByRole("button", { name: /^Elegir período:/ })[0],
    );
    if (target.getFullYear() !== now.getFullYear()) {
      await user.click(
        screen.getByRole("button", { name: "Año siguiente" }),
      );
    }
    await user.click(
      screen.getByRole("button", {
        name: `${monthNameOf(target)} ${target.getFullYear()}`,
      }),
    );

    await waitFor(() =>
      expect(mocks.paymentService.getPayments).toHaveBeenCalledWith(
        { ...rangeOf(target), billName: "" },
        1,
        10,
      ),
    );
    expect(screen.getAllByText(labelOf(target)).length).toBeGreaterThan(0);

    await user.click(
      screen
        .getAllByRole("button", { name: /^Elegir período:/ })
        .find((button) =>
          button.getAttribute("aria-label").includes(labelOf(target)),
        ),
    );
    await user.click(
      screen.getByRole("button", { name: "Todos los períodos" }),
    );
    await waitFor(() =>
      expect(mocks.paymentService.getPayments).toHaveBeenCalledWith(
        { deadlineSince: "", deadlineUntil: "", billName: "" },
        1,
        10,
      ),
    );
    expect(screen.getAllByText("Todos los períodos").length).toBeGreaterThan(0);
    expect(screen.queryAllByRole("button", { name: "Mes siguiente" })).toEqual(
      [],
    );
  });

  it("marca un pago como pagado en un clic y recarga la lista", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2027, 0, 15, 10, 30, 0));
    const user = userEvent.setup();
    renderWithLanguage(<PaymentContainer />);
    await screen.findByText(money(332000));
    const callsBefore = mocks.paymentService.getPayments.mock.calls.length;

    const [markButton] = screen.getAllByRole("button", {
      name: "Marcar como pagado",
    });
    await user.click(markButton);

    await waitFor(() =>
      expect(mocks.paymentService.updatePayment).toHaveBeenCalledWith(
        expect.objectContaining({
          id: "b",
          amount: 553000,
          totalPaid: 553000,
          paymentDate: "2027-01-15T10:30:00",
          paymentMethod: "Transferencia",
        }),
      ),
    );
    expect(mocks.toast.success).toHaveBeenCalledWith(
      "Factura marcada como pagada",
    );
    expect(mocks.swal.fire).not.toHaveBeenCalled();
    await waitFor(() =>
      expect(mocks.paymentService.getPayments.mock.calls.length).toBeGreaterThan(
        callsBefore,
      ),
    );
    vi.useRealTimers();
  });

  it("mantiene el lock mientras la recarga posterior está en vuelo y no permite un segundo marcado", async () => {
    const user = userEvent.setup();
    renderWithLanguage(<PaymentContainer />);
    await screen.findByText(money(332000));
    const callsBefore = mocks.paymentService.getPayments.mock.calls.length;

    // La recarga que dispara el marcado queda pendiente hasta que el test la libera.
    let releaseReload;
    mocks.paymentService.getPayments.mockReturnValueOnce(
      new Promise((resolve) => {
        releaseReload = () =>
          resolve({
            data: payments,
            totalItems: payments.length,
          });
      }),
    );

    const [markButton] = screen.getAllByRole("button", {
      name: "Marcar como pagado",
    });
    await user.click(markButton);

    await waitFor(() =>
      expect(mocks.paymentService.getPayments.mock.calls.length).toBe(
        callsBefore + 1,
      ),
    );

    // Durante la recarga en vuelo el lock sigue activo: el botón está deshabilitado
    // y un nuevo clic no dispara un segundo updatePayment.
    expect(markButton).toBeDisabled();
    await user.click(markButton);
    expect(mocks.paymentService.updatePayment).toHaveBeenCalledTimes(1);

    releaseReload();
    await waitFor(() =>
      expect(
        screen.getAllByRole("button", { name: "Marcar como pagado" })[0],
      ).toBeEnabled(),
    );
    expect(mocks.paymentService.updatePayment).toHaveBeenCalledTimes(1);
  });

  it("pide el medio de pago antes de marcar si la factura no lo tiene", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2027, 0, 15, 10, 30, 0));
    const user = userEvent.setup();
    mocks.paymentService.getPayments.mockResolvedValue({
      data: [
        {
          id: "c",
          billName: "Luz",
          amount: 150000,
          totalPaid: 0,
          paymentDeadline: "2099-01-09",
        },
      ],
      totalItems: 1,
    });
    mocks.swal.fire.mockResolvedValueOnce({
      isConfirmed: true,
      value: "Efectivo",
    });
    renderWithLanguage(<PaymentContainer />);
    await screen.findByText(money(332000));

    const [markButton] = screen.getAllByRole("button", {
      name: "Marcar como pagado",
    });
    await user.click(markButton);

    expect(mocks.swal.fire).toHaveBeenCalledWith(
      expect.objectContaining({
        input: "select",
        showCancelButton: true,
        inputOptions: expect.objectContaining({
          Efectivo: "Efectivo",
          Transferencia: "Transferencia",
          Crédito: "Tarjeta de Crédito",
        }),
      }),
    );
    await waitFor(() =>
      expect(mocks.paymentService.updatePayment).toHaveBeenCalledWith(
        expect.objectContaining({
          id: "c",
          paymentMethod: "Efectivo",
          totalPaid: 150000,
          paymentDate: "2027-01-15T10:30:00",
        }),
      ),
    );
    expect(mocks.toast.success).toHaveBeenCalledWith(
      "Factura marcada como pagada",
    );
    vi.useRealTimers();
  });

  it("no marca como pagado si se cancela la elección del medio", async () => {
    const user = userEvent.setup();
    mocks.paymentService.getPayments.mockResolvedValue({
      data: [
        {
          id: "c",
          billName: "Luz",
          amount: 150000,
          totalPaid: 0,
          paymentDeadline: "2099-01-09",
        },
      ],
      totalItems: 1,
    });
    mocks.swal.fire.mockResolvedValueOnce({ isConfirmed: false });
    renderWithLanguage(<PaymentContainer />);
    await screen.findByText(money(332000));
    const callsBefore = mocks.paymentService.getPayments.mock.calls.length;

    const [markButton] = screen.getAllByRole("button", {
      name: "Marcar como pagado",
    });
    await user.click(markButton);

    await waitFor(() => expect(mocks.swal.fire).toHaveBeenCalled());
    expect(mocks.paymentService.updatePayment).not.toHaveBeenCalled();
    expect(mocks.toast.success).not.toHaveBeenCalled();
    expect(mocks.paymentService.getPayments).toHaveBeenCalledTimes(callsBefore);
  });

  it("evita doble clic mientras marca como pagado", async () => {
    const user = userEvent.setup();
    let resolveUpdate;
    mocks.paymentService.updatePayment.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveUpdate = resolve;
        }),
    );
    renderWithLanguage(<PaymentContainer />);
    await screen.findByText(money(332000));

    const [markButton] = screen.getAllByRole("button", {
      name: "Marcar como pagado",
    });
    await user.click(markButton);

    expect(markButton).toBeDisabled();
    await user.click(markButton);
    expect(mocks.paymentService.updatePayment).toHaveBeenCalledTimes(1);

    resolveUpdate({ status: 204 });
    await waitFor(() =>
      expect(mocks.toast.success).toHaveBeenCalledWith(
        "Factura marcada como pagada",
      ),
    );
    expect(mocks.toast.success).toHaveBeenCalledTimes(1);
  });

  it("recarga con los filtros vigentes al terminar de marcar como pagado", async () => {
    const user = userEvent.setup();
    let resolveUpdate;
    mocks.paymentService.updatePayment.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveUpdate = resolve;
        }),
    );
    renderWithLanguage(<PaymentContainer />);
    await screen.findByText(money(332000));

    const [markButton] = screen.getAllByRole("button", {
      name: "Marcar como pagado",
    });
    await user.click(markButton);

    const bento = screen.getByRole("region", { name: "Resumen del período" });
    await user.click(within(bento).getByText("Vencidas").closest("button"));
    await waitFor(() =>
      expect(mocks.paymentService.getPayments).toHaveBeenLastCalledWith(
        expect.objectContaining({ status: "overdue" }),
        1,
        10,
      ),
    );

    const callsAfterFilter = mocks.paymentService.getPayments.mock.calls.length;
    resolveUpdate({ status: 204 });
    await waitFor(() =>
      expect(mocks.paymentService.getPayments.mock.calls.length).toBeGreaterThan(
        callsAfterFilter,
      ),
    );
    const lastCall = mocks.paymentService.getPayments.mock.calls.at(-1);
    expect(lastCall[0]).toMatchObject({ status: "overdue" });
  });

  it("mantiene la recarga pendiente antes de cerrar el bloqueo de pagado", async () => {
    const user = userEvent.setup();
    renderWithLanguage(<PaymentContainer />);
    await screen.findByText(money(332000));
    let resolveReload;
    mocks.paymentService.getPayments.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveReload = resolve;
        }),
    );

    const [markButton] = screen.getAllByRole("button", {
      name: "Marcar como pagado",
    });
    await user.click(markButton);
    await waitFor(() =>
      expect(mocks.toast.success).toHaveBeenCalledWith(
        "Factura marcada como pagada",
      ),
    );
    expect(screen.getByRole("status")).toHaveTextContent("Cargando pagos…");

    resolveReload({ data: payments, totalItems: payments.length });
    expect(
      await screen.findAllByRole("button", { name: "Marcar como pagado" }),
    ).not.toHaveLength(0);
  });

  it("avisa si marcar como pagado falla sin recargar", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const user = userEvent.setup();
    mocks.paymentService.updatePayment.mockRejectedValueOnce(
      new Error("Failed to fetch"),
    );
    renderWithLanguage(<PaymentContainer />);
    await screen.findByText(money(332000));
    const callsBefore = mocks.paymentService.getPayments.mock.calls.length;

    const [markButton] = screen.getAllByRole("button", {
      name: "Marcar como pagado",
    });
    await user.click(markButton);

    await waitFor(() =>
      expect(mocks.toast.error).toHaveBeenCalledWith(
        "Error al actualizar el registro",
      ),
    );
    expect(mocks.toast.success).not.toHaveBeenCalled();
    expect(mocks.paymentService.getPayments).toHaveBeenCalledTimes(callsBefore);
  });

  it("oculta los botones de mes en Todos los períodos y los muestra al elegir un mes", async () => {
    const user = userEvent.setup();
    renderWithLanguage(<PaymentContainer />);
    await screen.findByText(money(332000));
    expect(
      screen.getAllByRole("button", { name: "Mes siguiente" }).length,
    ).toBeGreaterThan(0);

    await user.click(
      screen.getAllByRole("button", { name: /^Elegir período:/ })[0],
    );
    await user.click(
      screen.getByRole("button", { name: "Todos los períodos" }),
    );
    await waitFor(() =>
      expect(mocks.paymentService.getPayments).toHaveBeenCalledWith(
        { deadlineSince: "", deadlineUntil: "", billName: "" },
        1,
        10,
      ),
    );
    expect(screen.queryAllByRole("button", { name: "Mes anterior" })).toEqual(
      [],
    );
    expect(screen.queryAllByRole("button", { name: "Mes siguiente" })).toEqual(
      [],
    );
    expect(screen.getAllByText("Todos los períodos").length).toBeGreaterThan(0);

    await user.click(
      screen.getAllByRole("button", { name: /^Elegir período:/ })[0],
    );
    const now = new Date();
    const monthName = now
      .toLocaleDateString("es-CO", { month: "long" })
      .replace(/^./, (letter) => letter.toUpperCase());
    await user.click(
      screen.getByRole("button", {
        name: `${monthName} ${now.getFullYear()}`,
      }),
    );
    expect(
      await screen.findAllByRole("button", { name: "Mes siguiente" }),
    ).toHaveLength(2);
  });

  it("no muestra chips ni botón de filtros rápidos", async () => {
    renderWithLanguage(<PaymentContainer />);
    await screen.findByText(money(332000));

    expect(screen.queryByRole("button", { name: "Filtros" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Hoy" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Próximos 30 días" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Todas" })).toBeNull();
  });

  it("filtra por estado con las cards Pagado, Pendientes y Vencidas", async () => {
    const user = userEvent.setup();
    renderWithLanguage(<PaymentContainer />);
    await screen.findByText(money(332000));
    const bento = screen.getByRole("region", { name: "Resumen del período" });
    const paidCard = within(bento).getByText("Pagado").closest("button");
    const pendingCard = within(bento).getByText("Pendientes").closest("button");
    const overdueCard = within(bento).getByText("Vencidas").closest("button");
    expect(within(bento).getAllByRole("button")).toHaveLength(3);
    for (const card of [paidCard, pendingCard, overdueCard]) {
      expect(card).toHaveAttribute("aria-pressed", "false");
      expect(card.className).toContain("bg-card");
    }

    await user.click(pendingCard);
    await waitFor(() =>
      expect(mocks.paymentService.getPayments).toHaveBeenLastCalledWith(
        expect.objectContaining({
          deadlineSince: expect.any(String),
          status: "pending",
        }),
        1,
        10,
      ),
    );
    expect(pendingCard).toHaveAttribute("aria-pressed", "true");
    expect(pendingCard.className).toContain("bg-pending");
    expect(pendingCard.className).toContain("border-pending");
    expect(pendingCard.className).toContain("text-status-ink");
    expect(paidCard.className).toContain("bg-card");

    await user.click(overdueCard);
    await waitFor(() =>
      expect(mocks.paymentService.getPayments).toHaveBeenLastCalledWith(
        expect.objectContaining({ status: "overdue" }),
        1,
        10,
      ),
    );
    expect(overdueCard).toHaveAttribute("aria-pressed", "true");
    expect(overdueCard.className).toContain("bg-overdue");
    expect(within(overdueCard).getByText("Vencidas").className).toContain(
      "bg-status-ink",
    );
    expect(within(overdueCard).getByText("Vencidas").className).toContain(
      "text-overdue",
    );
    expect(pendingCard).toHaveAttribute("aria-pressed", "false");
    expect(within(pendingCard).getByText("Pendientes").className).toContain(
      "bg-pending",
    );

    await user.click(paidCard);
    await waitFor(() =>
      expect(mocks.paymentService.getPayments).toHaveBeenLastCalledWith(
        expect.objectContaining({ status: "paid" }),
        1,
        10,
      ),
    );
    expect(paidCard.className).toContain("bg-paid");
    expect(paidCard.className).toContain("border-paid");
    expect(within(paidCard).getByText("Pagado").className).toContain(
      "bg-status-ink",
    );
    const paidBar = within(paidCard).getByRole("img");
    expect(paidBar.className).toContain("bg-status-ink/20");
    expect(paidBar.firstElementChild.className).toContain("bg-status-ink");

    await user.click(paidCard);
    await waitFor(() => {
      const lastCall = mocks.paymentService.getPayments.mock.calls.at(-1);
      expect(lastCall[0].status).toBeUndefined();
    });
    expect(paidCard).toHaveAttribute("aria-pressed", "false");
    expect(paidCard.className).toContain("bg-card");
  });

  it("combina el filtro de estado con el período elegido y pagina de a 10", async () => {
    const user = userEvent.setup();
    renderWithLanguage(<PaymentContainer />);
    await screen.findByText(money(332000));
    const bento = screen.getByRole("region", { name: "Resumen del período" });
    const overdueCard = within(bento).getByText("Vencidas").closest("button");

    await user.click(overdueCard);
    const firstCall = mocks.paymentService.getPayments.mock.calls.at(-1);
    expect(firstCall[0]).toEqual(expect.objectContaining({ status: "overdue" }));
    expect(firstCall[1]).toBe(1);
    expect(firstCall[2]).toBe(10);

    const [next] = screen.getAllByRole("button", { name: "Mes siguiente" });
    await user.click(next);
    await waitFor(() => {
      const lastCall = mocks.paymentService.getPayments.mock.calls.at(-1);
      expect(lastCall[0]).toEqual(
        expect.objectContaining({ status: "overdue" }),
      );
      expect(lastCall[0].deadlineSince).not.toBe(firstCall[0].deadlineSince);
      expect(lastCall[2]).toBe(10);
    });
  });

  it("limpia el filtro de estado con Ver todos cuando no hay resultados", async () => {
    const user = userEvent.setup();
    renderWithLanguage(<PaymentContainer />);
    await screen.findByText(money(332000));
    mocks.paymentService.getPayments.mockResolvedValueOnce({
      data: [],
      totalItems: 0,
    });
    const bento = screen.getByRole("region", { name: "Resumen del período" });
    const pendingCard = within(bento).getByText("Pendientes").closest("button");

    await user.click(pendingCard);
    expect(
      await screen.findByText("Ningún pago coincide con el filtro"),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Ver todos" }));

    await waitFor(() => {
      const lastCall = mocks.paymentService.getPayments.mock.calls.at(-1);
      expect(lastCall[0]).toEqual({
        ...monthRange(currentMonthKey()),
        billName: "",
      });
    });
    expect(pendingCard).toHaveAttribute("aria-pressed", "false");
    expect(pendingCard.className).toContain("bg-card");
  });

  it("genera pagos recurrentes al abrir el panel y avisa con toast", async () => {
    mocks.generateRecurringPayments.mockResolvedValueOnce({
      period: "2027-02",
      created: 2,
    });
    renderWithLanguage(<PaymentContainer />);

    expect(await screen.findByText(money(332000))).toBeInTheDocument();
    await waitFor(() =>
      expect(mocks.toast.success).toHaveBeenCalledWith(
        "Pagos recurrentes generados: 2",
      ),
    );
  });

  it("carga el panel aunque falle la generación de pagos recurrentes", async () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    mocks.generateRecurringPayments.mockRejectedValueOnce(
      new Error("Failed to fetch"),
    );
    renderWithLanguage(<PaymentContainer />);

    expect(await screen.findByText(money(332000))).toBeInTheDocument();
    await waitFor(() =>
      expect(errorSpy).toHaveBeenCalledWith(
        "Error generating recurring payments:",
        expect.any(Error),
      ),
    );
  });

  it("separa el contenedor de pagos del bloque de cards del resumen", async () => {
    renderWithLanguage(<PaymentContainer />);
    await screen.findByText(money(332000));

    const table = screen.getByRole("table");
    const wrapper = table.closest("div.mt-4");
    expect(wrapper).not.toBeNull();
    expect(wrapper.className).toContain("md:mt-5");
  });

  it("muestra el esqueleto mientras carga", () => {
    mocks.paymentService.getPayments.mockReturnValue(new Promise(() => {}));
    mocks.paymentService.getPaymentsSummary.mockReturnValue(new Promise(() => {}));
    mocks.paymentService.getUpcomingBills.mockReturnValue(new Promise(() => {}));
    renderWithLanguage(<PaymentContainer />);

    expect(screen.getByRole("status")).toHaveTextContent("Cargando pagos…");
  });

  it("muestra el error de carga y reintenta", async () => {
    const user = userEvent.setup();
    vi.spyOn(console, "error").mockImplementation(() => {});
    mocks.paymentService.getPayments.mockRejectedValueOnce(new Error("Caído"));
    renderWithLanguage(<PaymentContainer />);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "No se pudieron cargar los pagos",
    );
    expect(mocks.toast.error).toHaveBeenCalled();

    const calls = mocks.paymentService.getPayments.mock.calls.length;
    await user.click(screen.getByRole("button", { name: "Reintentar" }));
    await waitFor(() =>
      expect(mocks.paymentService.getPayments.mock.calls.length).toBeGreaterThan(
        calls,
      ),
    );
    expect(await screen.findByText(money(332000))).toBeInTheDocument();
  });

  it("muestra el vacío inicial y abre el formulario desde su botón", async () => {
    const user = userEvent.setup();
    mocks.paymentService.getPayments.mockResolvedValue({ data: [], totalItems: 0 });
    mocks.paymentService.getPaymentsSummary.mockResolvedValue({
      ...summary,
      totalPaid: 0,
      remaining: 0,
      count: 0,
      pendingCount: 0,
      overdueCount: 0,
      methods: {},
    });
    renderWithLanguage(<PaymentContainer />);

    expect(await screen.findByText("Todavía no hay pagos")).toBeInTheDocument();
    const [emptyAction] = screen.getAllByRole("button", { name: "Agregar pago" });
    await user.click(emptyAction);

    expect(
      screen.getAllByRole("heading", { name: "Nuevo pago" }).length,
    ).toBeGreaterThan(0);
    expect(screen.getByRole("button", { name: "Guardar" })).toBeInTheDocument();
  });

  it("crea un pago desde el formulario y recarga la lista", async () => {
    const user = userEvent.setup();
    renderWithLanguage(<PaymentContainer />);
    await screen.findByText(money(332000));

    await user.click(screen.getByRole("button", { name: "Agregar pago" }));
    await user.click(screen.getByRole("button", { name: /Factura/ }));
    await user.click(screen.getByRole("option", { name: "Luz" }));
    await user.type(screen.getByLabelText("Monto"), "150000");
    await user.type(screen.getByLabelText("Vencimiento"), "2027-01-28");
    await user.click(screen.getByRole("button", { name: "Guardar" }));

    await waitFor(() =>
      expect(mocks.paymentService.createPayment).toHaveBeenCalledTimes(1),
    );
    expect(mocks.paymentService.createPayment.mock.calls[0][0]).toMatchObject({
      billName: "Luz",
      amount: "150000",
      paymentDeadline: "2027-01-28",
    });
    expect(mocks.toast.success).toHaveBeenCalledWith("Registro creado");
    const paymentsCalls = mocks.paymentService.getPayments.mock.calls.length;
    expect(paymentsCalls).toBeGreaterThan(1);
  });

  it("pide confirmación al crear una factura repetida en el mes y cambia a editar la existente", async () => {
    const user = userEvent.setup();
    mocks.paymentService.findDuplicatePayment.mockResolvedValueOnce({
      id: "dup",
      billName: "Luz",
      amount: 100000,
      paymentDeadline: "2027-01-09",
      period: "2027-01",
    });
    mocks.swal.fire.mockResolvedValueOnce({ isConfirmed: true });
    renderWithLanguage(<PaymentContainer />);
    await screen.findByText(money(332000));

    await user.click(screen.getByRole("button", { name: "Agregar pago" }));
    await user.click(screen.getByRole("button", { name: /Factura/ }));
    await user.click(screen.getByRole("option", { name: "Luz" }));
    await user.type(screen.getByLabelText("Monto"), "150000");
    await user.type(screen.getByLabelText("Vencimiento"), "2027-01-28");
    await user.click(screen.getByRole("button", { name: "Guardar" }));

    await waitFor(() =>
      expect(mocks.swal.fire).toHaveBeenCalledWith(
        expect.objectContaining({
          title: "Factura duplicada en el mes",
        }),
      ),
    );
    expect(mocks.paymentService.createPayment).not.toHaveBeenCalled();

    // Al confirmar, el formulario queda en modo edición con la factura existente.
    await user.click(screen.getByRole("button", { name: "Guardar cambios" }));
    await waitFor(() =>
      expect(mocks.paymentService.updatePayment).toHaveBeenCalledWith(
        expect.objectContaining({ id: "dup", billName: "Luz" }),
      ),
    );
    expect(mocks.paymentService.createPayment).not.toHaveBeenCalled();
  });

  it("no crea la factura si el usuario cancela el aviso de duplicado", async () => {
    const user = userEvent.setup();
    mocks.paymentService.findDuplicatePayment.mockResolvedValueOnce({
      id: "dup",
      billName: "Luz",
      paymentDeadline: "2027-01-09",
      period: "2027-01",
    });
    renderWithLanguage(<PaymentContainer />);
    await screen.findByText(money(332000));

    await user.click(screen.getByRole("button", { name: "Agregar pago" }));
    await user.click(screen.getByRole("button", { name: /Factura/ }));
    await user.click(screen.getByRole("option", { name: "Luz" }));
    await user.type(screen.getByLabelText("Monto"), "150000");
    await user.type(screen.getByLabelText("Vencimiento"), "2027-01-28");
    await user.click(screen.getByRole("button", { name: "Guardar" }));

    await waitFor(() =>
      expect(mocks.swal.fire).toHaveBeenCalledWith(
        expect.objectContaining({
          cancelButtonText: "Volver al formulario",
        }),
      ),
    );
    expect(mocks.paymentService.createPayment).not.toHaveBeenCalled();
    expect(mocks.toast.success).not.toHaveBeenCalled();
  });

  it("bloquea la edición que generaría un duplicado en el mismo mes", async () => {
    const user = userEvent.setup();
    renderWithLanguage(<PaymentContainer />);
    await screen.findByText(money(332000));
    mocks.paymentService.findDuplicatePayment.mockResolvedValueOnce({
      id: "a",
      billName: "Agua",
      paymentDeadline: "2099-01-09",
      period: "2099-01",
    });

    // Edita la primera tarjeta vía su menú y guarda sin cambiar nada.
    await user.click(screen.getAllByRole("button", { name: "Acciones" })[0]);
    await user.click(screen.getByRole("menuitem", { name: "Editar pago" }));
    await user.click(screen.getByRole("button", { name: "Guardar cambios" }));

    expect(mocks.paymentService.updatePayment).not.toHaveBeenCalled();
    expect(mocks.toast.error).toHaveBeenCalledWith(
      "Ya existe una factura con ese nombre en el mismo mes",
    );
  });

  it("muestra el error traducido si crear falla por red y no recarga", async () => {
    const user = userEvent.setup();
    mocks.paymentService.createPayment.mockRejectedValueOnce(
      new Error("Failed to fetch"),
    );
    renderWithLanguage(<PaymentContainer />);
    await screen.findByText(money(332000));
    const callsBefore = mocks.paymentService.getPayments.mock.calls.length;

    await user.click(screen.getByRole("button", { name: "Agregar pago" }));
    await user.click(screen.getByRole("button", { name: /Factura/ }));
    await user.click(screen.getByRole("option", { name: "Luz" }));
    await user.type(screen.getByLabelText("Monto"), "150000");
    await user.type(screen.getByLabelText("Vencimiento"), "2027-01-28");
    await user.click(screen.getByRole("button", { name: "Guardar" }));

    expect(
      await screen.findByText("No se pudo crear el registro"),
    ).toBeInTheDocument();
    expect(mocks.toast.success).not.toHaveBeenCalled();
    expect(mocks.paymentService.getPayments).toHaveBeenCalledTimes(callsBefore);
  });

  it("avisa con toast si eliminar falla en vez de dejar la promesa rechazada", async () => {
    const user = userEvent.setup();
    mocks.swal.fire.mockResolvedValueOnce({ isConfirmed: true });
    mocks.paymentService.deletePayment.mockRejectedValueOnce(
      new Error("Failed to fetch"),
    );
    renderWithLanguage(<PaymentContainer />);
    await screen.findByText(money(332000));
    const callsBefore = mocks.paymentService.getPayments.mock.calls.length;

    const [deleteButton] = await screen.findAllByRole("button", {
      name: "Eliminar pago",
    });
    await user.click(deleteButton);

    await waitFor(() =>
      expect(mocks.toast.error).toHaveBeenCalledWith(
        "Error al eliminar el registro",
      ),
    );
    expect(mocks.toast.success).not.toHaveBeenCalled();
    expect(mocks.paymentService.getPayments).toHaveBeenCalledTimes(callsBefore);
  });
});
