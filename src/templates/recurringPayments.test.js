import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  adminService: { getTemplates: vi.fn() },
  paymentService: {
    getGeneratedTemplateIds: vi.fn(),
    createGeneratedPayments: vi.fn(),
  },
}));

vi.mock("../api/AdminService", () => ({ default: mocks.adminService }));
vi.mock("../api/PaymentService", () => ({ default: mocks.paymentService }));

const { generateRecurringPayments } = await import("./recurringPayments");

beforeEach(() => {
  vi.clearAllMocks();
  mocks.adminService.getTemplates.mockResolvedValue([]);
  mocks.paymentService.getGeneratedTemplateIds.mockResolvedValue([]);
  mocks.paymentService.createGeneratedPayments.mockResolvedValue({
    status: 201,
    error: null,
  });
});

describe("generateRecurringPayments", () => {
  it("no consulta generados si no hay plantillas activas", async () => {
    mocks.adminService.getTemplates.mockResolvedValue([
      { id: "t1", billName: "Luz", isActive: false },
    ]);

    await expect(generateRecurringPayments("2027-01-27")).resolves.toEqual({
      period: "2027-02",
      created: 0,
    });
    expect(mocks.paymentService.getGeneratedTemplateIds).not.toHaveBeenCalled();
    expect(mocks.paymentService.createGeneratedPayments).not.toHaveBeenCalled();
  });

  it("crea solo las ocurrencias faltantes del período destino", async () => {
    mocks.adminService.getTemplates.mockResolvedValue([
      {
        id: "t1",
        billName: "Luz",
        amount: 150000,
        dueDay: 31,
        paymentMethod: "Efectivo",
        isActive: true,
      },
      {
        id: "t2",
        billName: "Agua",
        amount: 90000,
        dueDay: 5,
        paymentMethod: "Transferencia",
        isActive: true,
      },
    ]);
    mocks.paymentService.getGeneratedTemplateIds.mockResolvedValue(["t2"]);

    await expect(generateRecurringPayments("2027-01-27")).resolves.toEqual({
      period: "2027-02",
      created: 1,
    });
    expect(mocks.paymentService.getGeneratedTemplateIds).toHaveBeenCalledWith(
      "2027-02",
    );
    expect(mocks.paymentService.createGeneratedPayments).toHaveBeenCalledWith([
      expect.objectContaining({
        billName: "Luz",
        amount: 150000,
        paymentDeadline: "2027-02-28",
        templateId: "t1",
        period: "2027-02",
      }),
    ]);
  });

  it("no inserta si todas las plantillas ya tienen su registro del período", async () => {
    mocks.adminService.getTemplates.mockResolvedValue([
      {
        id: "t1",
        billName: "Luz",
        amount: 150000,
        dueDay: 10,
        isActive: true,
      },
    ]);
    mocks.paymentService.getGeneratedTemplateIds.mockResolvedValue(["t1"]);

    await expect(generateRecurringPayments("2027-01-10")).resolves.toEqual({
      period: "2027-01",
      created: 0,
    });
    expect(mocks.paymentService.createGeneratedPayments).not.toHaveBeenCalled();
  });

  it("propaga el error de inserción para que el llamador lo maneje", async () => {
    mocks.adminService.getTemplates.mockResolvedValue([
      { id: "t1", billName: "Luz", amount: 1, dueDay: 1, isActive: true },
    ]);
    const error = new Error("Failed to fetch");
    mocks.paymentService.createGeneratedPayments.mockRejectedValue(error);

    await expect(generateRecurringPayments("2027-01-10")).rejects.toBe(error);
  });
});
