import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../supabase/supabaseClient", () => ({
  supabase: { from: vi.fn() },
  validateConnection: vi.fn(async () => true),
}));

const { default: AdminService } = await import("./AdminService");
const { supabase, validateConnection } = await import(
  "../supabase/supabaseClient"
);

beforeEach(() => {
  vi.clearAllMocks();
  validateConnection.mockResolvedValue(true);
  supabase.from.mockReset();
});

describe("AdminService · plantillas recurrentes", () => {
  it("consulta las plantillas ordenadas por día de vencimiento", async () => {
    const rows = [{ id: "t1", billName: "Luz", dueDay: 5 }];
    const order = vi.fn().mockResolvedValue({ data: rows, error: null });
    const select = vi.fn().mockReturnValue({ order });
    supabase.from.mockReturnValue({ select });

    await expect(AdminService.getTemplates()).resolves.toEqual(rows);
    expect(supabase.from).toHaveBeenCalledWith("bill_templates");
    expect(select).toHaveBeenCalledWith("*");
    expect(order).toHaveBeenCalledWith("dueDay", { ascending: true });
  });

  it("devuelve una lista vacía si no hay plantillas", async () => {
    const order = vi.fn().mockResolvedValue({ data: null, error: null });
    supabase.from.mockReturnValue({
      select: vi.fn().mockReturnValue({ order }),
    });

    await expect(AdminService.getTemplates()).resolves.toEqual([]);
  });

  it("crea una plantilla con los campos esperados y devuelve la respuesta", async () => {
    const response = { status: 201, error: null };
    const insert = vi.fn().mockResolvedValue(response);
    supabase.from.mockReturnValue({ insert });
    const template = {
      billName: "Luz",
      description: null,
      amount: 150000,
      dueDay: 15,
      paymentMethod: "Efectivo",
      isActive: true,
    };

    await expect(AdminService.createTemplate(template)).resolves.toBe(response);
    expect(supabase.from).toHaveBeenCalledWith("bill_templates");
    expect(insert).toHaveBeenCalledWith(template);
  });

  it("actualiza una plantilla filtrando por id", async () => {
    const response = { status: 204, error: null };
    const eq = vi.fn().mockResolvedValue(response);
    const update = vi.fn().mockReturnValue({ eq });
    supabase.from.mockReturnValue({ update });

    await expect(
      AdminService.updateTemplate("t1", { isActive: false }),
    ).resolves.toBe(response);
    expect(update).toHaveBeenCalledWith({ isActive: false });
    expect(eq).toHaveBeenCalledWith("id", "t1");
  });

  it("elimina una plantilla filtrando por id", async () => {
    const response = { status: 204, error: null };
    const eq = vi.fn().mockResolvedValue(response);
    const del = vi.fn().mockReturnValue({ eq });
    supabase.from.mockReturnValue({ delete: del });

    await expect(AdminService.deleteTemplate("t1")).resolves.toBe(response);
    expect(del).toHaveBeenCalled();
    expect(eq).toHaveBeenCalledWith("id", "t1");
  });

  it("propaga el error de Supabase al leer plantillas", async () => {
    const dbError = new Error("boom");
    const order = vi.fn().mockResolvedValue({ data: null, error: dbError });
    supabase.from.mockReturnValue({
      select: vi.fn().mockReturnValue({ order }),
    });
    const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    await expect(AdminService.getTemplates()).rejects.toBe(dbError);
    expect(consoleSpy).toHaveBeenCalledWith(
      "Error fetching templates:",
      dbError,
    );
  });

  it("propaga el error de respuesta al crear una plantilla", async () => {
    const dbError = new Error("new row violates row-level security policy");
    supabase.from.mockReturnValue({
      insert: vi.fn().mockResolvedValue({ status: 403, error: dbError }),
    });
    const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    await expect(
      AdminService.createTemplate({ billName: "Luz", amount: 1, dueDay: 1 }),
    ).rejects.toBe(dbError);
    expect(consoleSpy).toHaveBeenCalled();
  });

  it("corta las lecturas cuando validateConnection devuelve false", async () => {
    validateConnection.mockResolvedValueOnce(false);
    supabase.from.mockClear();
    const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    await expect(AdminService.getTemplates()).rejects.toThrow(
      "Connection error!",
    );
    expect(supabase.from).not.toHaveBeenCalled();
    expect(consoleSpy).toHaveBeenCalled();
  });

  it("propaga rechazos de red al escribir", async () => {
    const networkError = new Error("Failed to fetch");
    supabase.from.mockReturnValue({
      delete: vi.fn().mockReturnValue({
        eq: vi.fn().mockRejectedValue(networkError),
      }),
    });
    const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    await expect(AdminService.deleteTemplate("t1")).rejects.toBe(networkError);
    expect(consoleSpy).toHaveBeenCalled();
  });
});

describe("AdminService · catálogos", () => {
  it("consulta los catálogos ordenados por tipo y nombre", async () => {
    const rows = [
      { id: "1", kind: "billName", value: "Agua", name: "Agua" },
      { id: "2", kind: "paymentMethod", value: "Efectivo", name: "Efectivo" },
    ];
    const secondOrder = vi.fn().mockResolvedValue({ data: rows, error: null });
    const firstOrder = vi.fn().mockReturnValue({ order: secondOrder });
    const select = vi.fn().mockReturnValue({ order: firstOrder });
    supabase.from.mockReturnValue({ select });

    await expect(AdminService.getCatalogs()).resolves.toEqual(rows);
    expect(supabase.from).toHaveBeenCalledWith("catalogs");
    expect(select).toHaveBeenCalledWith("id, kind, value, name");
    expect(firstOrder).toHaveBeenCalledWith("kind", { ascending: true });
    expect(secondOrder).toHaveBeenCalledWith("name", { ascending: true });
  });

  it("crea un elemento de catálogo", async () => {
    const response = { status: 201, error: null };
    const insert = vi.fn().mockResolvedValue(response);
    supabase.from.mockReturnValue({ insert });

    await expect(
      AdminService.createCatalogItem({
        kind: "billName",
        value: "Hipoteca",
        name: "Hipoteca",
      }),
    ).resolves.toBe(response);
    expect(insert).toHaveBeenCalledWith({
      kind: "billName",
      value: "Hipoteca",
      name: "Hipoteca",
    });
  });

  it("actualiza el nombre visible de un catálogo", async () => {
    const response = { status: 204, error: null };
    const eq = vi.fn().mockResolvedValue(response);
    const update = vi.fn().mockReturnValue({ eq });
    supabase.from.mockReturnValue({ update });

    await expect(
      AdminService.updateCatalogItem("c1", { name: "Administración" }),
    ).resolves.toBe(response);
    expect(update).toHaveBeenCalledWith({ name: "Administración" });
    expect(eq).toHaveBeenCalledWith("id", "c1");
  });

  it("elimina un elemento de catálogo", async () => {
    const response = { status: 204, error: null };
    const eq = vi.fn().mockResolvedValue(response);
    const del = vi.fn().mockReturnValue({ eq });
    supabase.from.mockReturnValue({ delete: del });

    await expect(AdminService.deleteCatalogItem("c1")).resolves.toBe(response);
    expect(del).toHaveBeenCalled();
    expect(eq).toHaveBeenCalledWith("id", "c1");
  });

  it("propaga el error de respuesta al crear un catálogo", async () => {
    const dbError = Object.assign(
      new Error("duplicate key value violates unique constraint"),
      { code: "23505" },
    );
    supabase.from.mockReturnValue({
      insert: vi.fn().mockResolvedValue({ status: 409, error: dbError }),
    });
    const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    await expect(
      AdminService.createCatalogItem({
        kind: "billName",
        value: "Agua",
        name: "Agua",
      }),
    ).rejects.toBe(dbError);
    expect(consoleSpy).toHaveBeenCalled();
  });

  it("propaga rechazos de red al crear un catálogo", async () => {
    const networkError = new Error("Failed to fetch");
    supabase.from.mockReturnValue({
      insert: vi.fn().mockRejectedValue(networkError),
    });
    const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    await expect(
      AdminService.createCatalogItem({
        kind: "billName",
        value: "Agua",
        name: "Agua",
      }),
    ).rejects.toBe(networkError);
    expect(consoleSpy).toHaveBeenCalled();
  });

  it("propaga el error de lectura de catálogos", async () => {
    const dbError = new Error("boom");
    const secondOrder = vi
      .fn()
      .mockResolvedValue({ data: null, error: dbError });
    const firstOrder = vi.fn().mockReturnValue({ order: secondOrder });
    supabase.from.mockReturnValue({
      select: vi.fn().mockReturnValue({ order: firstOrder }),
    });
    const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    await expect(AdminService.getCatalogs()).rejects.toBe(dbError);
    expect(consoleSpy).toHaveBeenCalledWith(
      "Error fetching catalogs:",
      dbError,
    );
  });

  it("corta la lectura de catálogos si no hay conexión", async () => {
    validateConnection.mockResolvedValueOnce(false);
    supabase.from.mockClear();
    const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    await expect(AdminService.getCatalogs()).rejects.toThrow(
      "Connection error!",
    );
    expect(supabase.from).not.toHaveBeenCalled();
    expect(consoleSpy).toHaveBeenCalled();
  });
});

describe("AdminService · catálogos por usuario", () => {
  it("siembra las listas iniciales con un solo insert y devuelve la respuesta", async () => {
    const response = { status: 201, error: null };
    const insert = vi.fn().mockResolvedValue(response);
    supabase.from.mockReturnValue({ insert });
    const rows = [
      { kind: "billName", value: "Agua", name: "Agua" },
      { kind: "paymentMethod", value: "Efectivo", name: "Efectivo" },
    ];

    await expect(AdminService.seedDefaultCatalogs(rows)).resolves.toBe(
      response,
    );
    expect(supabase.from).toHaveBeenCalledWith("catalogs");
    expect(insert).toHaveBeenCalledWith(rows);
  });

  it("propaga el error si la siembra falla", async () => {
    const dbError = new Error("duplicate key");
    supabase.from.mockReturnValue({
      insert: vi.fn().mockResolvedValue({ status: 409, error: dbError }),
    });
    const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    await expect(AdminService.seedDefaultCatalogs([])).rejects.toBe(dbError);
    expect(consoleSpy).toHaveBeenCalled();
  });
});
