import { describe, expect, it, vi } from "vitest";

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
