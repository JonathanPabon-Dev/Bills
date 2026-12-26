import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../supabase/supabaseClient", () => ({
  supabase: { from: vi.fn(), rpc: vi.fn() },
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

describe("PaymentService · unicidad de facturas por mes", () => {
  it("createPayment deriva el período del vencimiento si el registro no lo trae", async () => {
    const insert = vi.fn().mockResolvedValue({ status: 201, error: null });
    supabase.from.mockReturnValue({ insert });

    await PaymentService.createPayment({
      billName: "Luz",
      amount: 100,
      paymentDeadline: "2026-12-09",
    });

    expect(insert).toHaveBeenCalledWith(
      expect.objectContaining({ period: "2026-12" }),
    );
  });

  it("createPayment respeta el período explícito del registro", async () => {
    const insert = vi.fn().mockResolvedValue({ status: 201, error: null });
    supabase.from.mockReturnValue({ insert });

    await PaymentService.createPayment({
      billName: "Luz",
      paymentDeadline: "2026-12-09",
      period: "2026-11",
    });

    expect(insert).toHaveBeenCalledWith(
      expect.objectContaining({ period: "2026-11" }),
    );
  });

  it("findDuplicatePayment compara el nombre sin distinguir mayúsculas dentro del período", async () => {
    const eq = vi.fn().mockResolvedValue({
      data: [
        { id: "1", billName: "Agua", paymentDeadline: "2026-12-09" },
        { id: "2", billName: "ARRIENDO", paymentDeadline: "2026-12-20" },
      ],
      error: null,
    });
    supabase.from.mockReturnValue({
      select: vi.fn().mockReturnValue({ eq }),
    });

    const duplicate = await PaymentService.findDuplicatePayment({
      billName: "arriendo",
      paymentDeadline: "2026-12-05",
    });
    expect(duplicate?.id).toBe("2");
    expect(eq).toHaveBeenCalledWith("period", "2026-12");
  });

  it("findDuplicatePayment devuelve null cuando no hay coincidencia en el período", async () => {
    const eq = vi.fn().mockResolvedValue({
      data: [{ id: "1", billName: "Agua", paymentDeadline: "2026-12-09" }],
      error: null,
    });
    supabase.from.mockReturnValue({
      select: vi.fn().mockReturnValue({ eq }),
    });

    await expect(
      PaymentService.findDuplicatePayment({
        billName: "Luz",
        paymentDeadline: "2026-12-05",
      }),
    ).resolves.toBeNull();
  });

  it("findDuplicatePayment compara los Otro viejos por su descripción (nombre efectivo)", async () => {
    const eq = vi.fn().mockResolvedValue({
      data: [
        {
          id: "3",
          billName: "Otro",
          description: "Gas 2026",
          paymentDeadline: "2026-12-09",
        },
      ],
      error: null,
    });
    supabase.from.mockReturnValue({
      select: vi.fn().mockReturnValue({ eq }),
    });

    const duplicate = await PaymentService.findDuplicatePayment({
      billName: "gas 2026",
      paymentDeadline: "2026-12-20",
    });
    expect(duplicate?.id).toBe("3");
    expect(duplicate?.effectiveName).toBe("Gas 2026");

    // Un Otro sin descripción utilizable solo coincide con otro Otro.
    eq.mockResolvedValueOnce({
      data: [{ id: "4", billName: "Otro", paymentDeadline: "2026-12-09" }],
      error: null,
    });
    await expect(
      PaymentService.findDuplicatePayment({
        billName: "Gas 2026",
        paymentDeadline: "2026-12-20",
      }),
    ).resolves.toBeNull();
    eq.mockResolvedValueOnce({
      data: [{ id: "4", billName: "Otro", paymentDeadline: "2026-12-09" }],
      error: null,
    });
    await expect(
      PaymentService.findDuplicatePayment({
        billName: "otro",
        paymentDeadline: "2026-12-20",
      }),
    ).resolves.toMatchObject({ id: "4" });
  });

  it("findDuplicatePayment ignora el propio registro al editar", async () => {
    const eq = vi.fn().mockResolvedValue({
      data: [{ id: "2", billName: "Agua", paymentDeadline: "2026-12-09" }],
      error: null,
    });
    supabase.from.mockReturnValue({
      select: vi.fn().mockReturnValue({ eq }),
    });

    await expect(
      PaymentService.findDuplicatePayment({
        id: "2",
        billName: "AGUA",
        paymentDeadline: "2026-12-09",
      }),
    ).resolves.toBeNull();
  });

  it("findDuplicatePayment no consulta si falta el nombre o el período", async () => {
    supabase.from.mockClear();

    await expect(
      PaymentService.findDuplicatePayment({ billName: "Agua" }),
    ).resolves.toBeNull();
    await expect(
      PaymentService.findDuplicatePayment({ paymentDeadline: "2026-12-09" }),
    ).resolves.toBeNull();
    expect(supabase.from).not.toHaveBeenCalled();
  });

  it("createGeneratedPayments inserta ignorando duplicados del índice único", async () => {
    const upsert = vi.fn().mockResolvedValue({ status: 201, error: null });
    supabase.from.mockReturnValue({ upsert });
    const payments = [{ billName: "Agua", period: "2026-12" }];

    await PaymentService.createGeneratedPayments(payments);

    expect(upsert).toHaveBeenCalledWith(payments, {
      ignoreDuplicates: true,
      onConflict: "user_id,period,billName",
    });
  });
});

describe("PaymentService · getPayments con filtro de estado", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    validateConnection.mockResolvedValue(true);
    supabase.from.mockReset();
    supabase.rpc.mockReset();
  });

  it("consulta la RPC paginada con el estado y los filtros del período", async () => {
    const rows = [{ id: "a", billName: "Luz", amount: 100, totalPaid: 0 }];
    supabase.rpc.mockResolvedValue({
      data: { data: rows, count: 12 },
      error: null,
    });

    await expect(
      PaymentService.getPayments(
        {
          status: "overdue",
          billName: "Luz",
          deadlineSince: "2027-01-01",
          deadlineUntil: "2027-01-31",
        },
        2,
        10,
      ),
    ).resolves.toEqual({
      data: rows,
      page: 2,
      pageSize: 10,
      totalItems: 12,
      totalPages: 2,
    });
    expect(supabase.rpc).toHaveBeenCalledWith("get_bills_page", {
      p_status: "overdue",
      p_bill_name: "Luz",
      p_deadline_since: "2027-01-01",
      p_deadline_until: "2027-01-31",
      p_today: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/),
      p_page: 2,
      p_page_size: 10,
    });
    expect(supabase.from).not.toHaveBeenCalled();
  });

  it("acepta respuestas con el payload envuelto en arreglo y lista vacía", async () => {
    supabase.rpc.mockResolvedValue({
      data: [{ data: null, count: 0 }],
      error: null,
    });

    await expect(
      PaymentService.getPayments({ status: "paid" }, 1, 10),
    ).resolves.toEqual({
      data: [],
      page: 1,
      pageSize: 10,
      totalItems: 0,
      totalPages: 0,
    });
  });

  it("propaga el error de la RPC", async () => {
    const dbError = new Error("boom");
    supabase.rpc.mockResolvedValue({ data: null, error: dbError });
    const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    await expect(
      PaymentService.getPayments({ status: "pending" }, 1, 10),
    ).rejects.toBe(dbError);
    expect(consoleSpy).toHaveBeenCalled();
  });

  it("corta cuando validateConnection devuelve false sin llamar a la RPC", async () => {
    validateConnection.mockResolvedValueOnce(false);
    const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    await expect(
      PaymentService.getPayments({ status: "overdue" }, 1, 10),
    ).rejects.toThrow("Connection error!");
    expect(supabase.rpc).not.toHaveBeenCalled();
    expect(consoleSpy).toHaveBeenCalled();
  });

  it("sin estado mantiene la consulta paginada existente con count y range", async () => {
    const rows = [{ id: "a" }];
    const countChain = {
      eq: vi.fn().mockReturnThis(),
      gte: vi.fn().mockReturnThis(),
      lte: vi.fn().mockReturnThis(),
      then: (resolve) => resolve({ count: 1 }),
    };
    const dataChain = {
      order: vi.fn().mockReturnThis(),
      range: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      gte: vi.fn().mockReturnThis(),
      lte: vi.fn().mockReturnThis(),
      then: (resolve) => resolve({ data: rows, error: null }),
    };
    let call = 0;
    supabase.from.mockImplementation(() => {
      call += 1;
      if (call === 1) {
        return { select: vi.fn().mockReturnValue(countChain) };
      }
      return { select: vi.fn().mockReturnValue(dataChain) };
    });

    await expect(
      PaymentService.getPayments(
        {
          billName: "Luz",
          deadlineSince: "2027-01-01",
          deadlineUntil: "2027-01-31",
        },
        2,
        10,
      ),
    ).resolves.toEqual({
      data: rows,
      page: 2,
      pageSize: 10,
      totalItems: 1,
      totalPages: 1,
    });
    expect(dataChain.range).toHaveBeenCalledWith(10, 19);
    expect(supabase.rpc).not.toHaveBeenCalled();
  });
});
