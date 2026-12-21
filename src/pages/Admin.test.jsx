import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import Admin from "./Admin";
import { LanguageProvider } from "../context/LanguageContext";
import { CatalogContext } from "../context/CatalogContext";

const mocks = vi.hoisted(() => ({
  adminService: {
    getTemplates: vi.fn(),
    createTemplate: vi.fn(),
    updateTemplate: vi.fn(),
    deleteTemplate: vi.fn(),
    getCatalogs: vi.fn(),
    createCatalogItem: vi.fn(),
    updateCatalogItem: vi.fn(),
    deleteCatalogItem: vi.fn(),
  },
  toast: { success: vi.fn(), error: vi.fn() },
  swal: { fire: vi.fn(() => Promise.resolve({ isConfirmed: false })) },
  signOut: vi.fn(),
}));

vi.mock("../api/AdminService", () => ({ default: mocks.adminService }));
vi.mock("react-toastify", () => ({ toast: mocks.toast }));
vi.mock("sweetalert2", () => ({ default: mocks.swal }));
vi.mock("../hooks/useAuth", () => ({
  useAuth: () => ({
    session: { user: { email: "admin@prueba.com" } },
    signOut: mocks.signOut,
  }),
}));

const catalogRows = [
  { id: "b1", kind: "billName", value: "Agua", name: "Agua" },
  { id: "b2", kind: "billName", value: "Admon", name: "Administración" },
  { id: "b3", kind: "billName", value: "Otro", name: "Otro" },
  { id: "m1", kind: "paymentMethod", value: "Efectivo", name: "Efectivo" },
  {
    id: "m2",
    kind: "paymentMethod",
    value: "Transferencia",
    name: "Transferencia",
  },
];

const templates = [
  {
    id: "t1",
    billName: "Admon",
    description: null,
    amount: 150000,
    dueDay: 10,
    paymentMethod: "Transferencia",
    isActive: true,
  },
  {
    id: "t2",
    billName: "Otro",
    description: "Internet",
    amount: 50000,
    dueDay: 5,
    paymentMethod: "Efectivo",
    isActive: false,
  },
];

const renderAdmin = ({ refreshCatalogs = vi.fn() } = {}) => {
  localStorage.setItem("lang", "es");
  return render(
    <MemoryRouter>
      <LanguageProvider>
        <CatalogContext.Provider
          value={{
            billNames: [
              { value: "Agua", name: "Agua" },
              { value: "Admon", name: "Administración" },
              { value: "Otro", name: "Otro" },
            ],
            paymentMethods: [
              { value: "Efectivo", name: "Efectivo" },
              { value: "Transferencia", name: "Transferencia" },
            ],
            refreshCatalogs,
          }}
        >
          <Admin />
        </CatalogContext.Provider>
      </LanguageProvider>
    </MemoryRouter>,
  );
};

const findTemplatesRegion = () =>
  screen.findByRole("region", { name: "Plantillas recurrentes" });

const findBillsRegion = () =>
  screen.findByRole("region", { name: "Facturas" });

beforeEach(() => {
  vi.clearAllMocks();
  mocks.adminService.getTemplates.mockResolvedValue(templates);
  mocks.adminService.getCatalogs.mockResolvedValue(catalogRows);
  mocks.adminService.createTemplate.mockResolvedValue({ status: 201 });
  mocks.adminService.updateTemplate.mockResolvedValue({ status: 204 });
  mocks.adminService.deleteTemplate.mockResolvedValue({ status: 204 });
  mocks.adminService.createCatalogItem.mockResolvedValue({ status: 201 });
  mocks.adminService.updateCatalogItem.mockResolvedValue({ status: 204 });
  mocks.adminService.deleteCatalogItem.mockResolvedValue({ status: 204 });
  mocks.swal.fire.mockResolvedValue({ isConfirmed: false });
});

describe("Admin · listado", () => {
  it("muestra las plantillas con nombres del catálogo y las listas administrables", async () => {
    renderAdmin();
    const templatesRegion = await findTemplatesRegion();

    expect(
      await within(templatesRegion).findByText("Administración"),
    ).toBeInTheDocument();
    expect(within(templatesRegion).getByText("$150.000")).toBeInTheDocument();
    expect(within(templatesRegion).getByText("Día 10")).toBeInTheDocument();
    expect(
      within(templatesRegion).getByText("Transferencia"),
    ).toBeInTheDocument();
    expect(within(templatesRegion).getByText("Activa")).toBeInTheDocument();
    expect(within(templatesRegion).getByText("Internet")).toBeInTheDocument();
    expect(within(templatesRegion).getByText("Día 5")).toBeInTheDocument();
    expect(within(templatesRegion).getByText("Pausada")).toBeInTheDocument();

    const billsRegion = await findBillsRegion();
    expect(await within(billsRegion).findByText("Admon")).toBeInTheDocument();
    expect(
      within(billsRegion).getByText("Administración"),
    ).toBeInTheDocument();
    const methodsRegion = screen.getByRole("region", {
      name: "Métodos de pago",
    });
    expect(
      await within(methodsRegion).findByText("Efectivo", {
        selector: "span",
      }),
    ).toBeInTheDocument();
    expect(
      within(methodsRegion).getByText("Transferencia", { selector: "span" }),
    ).toBeInTheDocument();
  });

  it("muestra la info a la izquierda y los botones de editar/eliminar como iconos a la derecha", async () => {
    renderAdmin();
    const billsRegion = await findBillsRegion();
    const admonRow = (await within(billsRegion).findByText("Admon")).closest("li");
    expect(admonRow.className).not.toContain("flex-col");

    const info = admonRow.firstElementChild;
    const actions = admonRow.lastElementChild;
    expect(info).toHaveTextContent("Administración");
    expect(actions.className).toContain("shrink-0");

    const editButton = within(actions).getByRole("button", { name: "Editar" });
    const deleteButton = within(actions).getByRole("button", {
      name: "Eliminar",
    });
    expect(editButton.querySelector("svg")).not.toBeNull();
    expect(deleteButton.querySelector("svg")).not.toBeNull();
    expect(editButton.className).toContain("md:w-auto");
    expect(deleteButton.className).toContain("md:w-auto");
  });

  it("muestra estados vacíos cuando no hay plantillas ni elementos", async () => {
    mocks.adminService.getTemplates.mockResolvedValueOnce([]);
    mocks.adminService.getCatalogs.mockResolvedValueOnce([]);
    renderAdmin();

    const templatesRegion = await findTemplatesRegion();
    expect(
      await within(templatesRegion).findByText(
        "Todavía no hay plantillas recurrentes.",
      ),
    ).toBeInTheDocument();

    const billsRegion = await findBillsRegion();
    expect(
      await within(billsRegion).findByText("No hay elementos."),
    ).toBeInTheDocument();
    expect(
      within(
        screen.getByRole("region", { name: "Métodos de pago" }),
      ).getByText("No hay elementos."),
    ).toBeInTheDocument();
  });

  it("muestra el error de carga de plantillas y permite reintentar", async () => {
    const user = userEvent.setup();
    vi.spyOn(console, "error").mockImplementation(() => {});
    mocks.adminService.getTemplates.mockRejectedValueOnce(new Error("offline"));
    renderAdmin();

    const templatesRegion = await findTemplatesRegion();
    expect(await within(templatesRegion).findByRole("alert")).toHaveTextContent(
      "No se pudieron cargar las plantillas",
    );

    await user.click(
      within(templatesRegion).getByRole("button", { name: "Reintentar" }),
    );
    await waitFor(() =>
      expect(mocks.adminService.getTemplates).toHaveBeenCalledTimes(2),
    );
    expect(
      await within(templatesRegion).findByText("Día 10"),
    ).toBeInTheDocument();
  });
});

describe("Admin · plantillas recurrentes", () => {
  it("crea una plantilla válida y recarga el listado", async () => {
    const user = userEvent.setup();
    renderAdmin();
    const templatesRegion = await findTemplatesRegion();
    await within(templatesRegion).findByText("Día 10");

    await user.click(
      screen.getByRole("button", { name: "Agregar plantilla" }),
    );
    await user.click(screen.getByRole("button", { name: /Factura/ }));
    await user.click(screen.getByRole("option", { name: "Agua" }));
    await user.type(screen.getByLabelText("Monto"), "150000");
    await user.type(screen.getByLabelText("Día de vencimiento"), "15");
    await user.click(screen.getByRole("button", { name: /Medio de pago/ }));
    await user.click(screen.getByRole("option", { name: "Efectivo" }));
    await user.click(
      screen.getByRole("button", { name: "Guardar plantilla" }),
    );

    await waitFor(() =>
      expect(mocks.adminService.createTemplate).toHaveBeenCalledWith({
        billName: "Agua",
        description: null,
        amount: 150000,
        dueDay: 15,
        paymentMethod: "Efectivo",
        isActive: true,
      }),
    );
    expect(mocks.toast.success).toHaveBeenCalledWith("Registro creado");
    await waitFor(() =>
      expect(mocks.adminService.getTemplates.mock.calls.length).toBeGreaterThanOrEqual(
        2,
      ),
    );
  });

  it("valida factura, monto y día de vencimiento antes de guardar", async () => {
    const user = userEvent.setup();
    renderAdmin();
    const templatesRegion = await findTemplatesRegion();
    await within(templatesRegion).findByText("Día 10");

    await user.click(
      screen.getByRole("button", { name: "Agregar plantilla" }),
    );
    await user.click(
      screen.getByRole("button", { name: "Guardar plantilla" }),
    );
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Seleccioná una factura",
    );

    await user.click(screen.getByRole("button", { name: /Factura/ }));
    await user.click(screen.getByRole("option", { name: "Agua" }));
    await user.type(screen.getByLabelText("Monto"), "-5");
    await user.type(screen.getByLabelText("Día de vencimiento"), "0");
    await user.click(
      screen.getByRole("button", { name: "Guardar plantilla" }),
    );
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Ingresá un monto válido mayor o igual a 0",
    );

    await user.clear(screen.getByLabelText("Monto"));
    await user.type(screen.getByLabelText("Monto"), "1000");
    await user.clear(screen.getByLabelText("Día de vencimiento"));
    await user.type(screen.getByLabelText("Día de vencimiento"), "32");
    await user.click(
      screen.getByRole("button", { name: "Guardar plantilla" }),
    );
    expect(screen.getByRole("alert")).toHaveTextContent(
      "El día de vencimiento debe estar entre 1 y 31",
    );
    expect(mocks.adminService.createTemplate).not.toHaveBeenCalled();
  });

  it("edita una plantilla existente y guarda los cambios", async () => {
    const user = userEvent.setup();
    renderAdmin();
    const templatesRegion = await findTemplatesRegion();
    await within(templatesRegion).findByText("Día 10");

    const activeRow = within(templatesRegion)
      .getAllByRole("listitem")
      .find((row) => within(row).queryByText("Activa"));
    await user.click(within(activeRow).getByRole("button", { name: "Editar" }));

    expect(
      screen.getByRole("heading", { name: "Editar plantilla" }),
    ).toBeInTheDocument();
    const amount = screen.getByLabelText("Monto");
    expect(amount).toHaveValue(150000);
    await user.clear(amount);
    await user.type(amount, "200000");
    await user.click(screen.getByRole("button", { name: "Guardar cambios" }));

    await waitFor(() =>
      expect(mocks.adminService.updateTemplate).toHaveBeenCalledWith(
        "t1",
        expect.objectContaining({
          billName: "Admon",
          amount: 200000,
          dueDay: 10,
          paymentMethod: "Transferencia",
          isActive: true,
        }),
      ),
    );
    expect(mocks.adminService.createTemplate).not.toHaveBeenCalled();
    expect(mocks.toast.success).toHaveBeenCalledWith("Registro actualizado");
  });

  it("pausa una plantilla activa y activa una pausada", async () => {
    const user = userEvent.setup();
    renderAdmin();
    const templatesRegion = await findTemplatesRegion();
    await within(templatesRegion).findByText("Día 10");
    const rows = within(templatesRegion).getAllByRole("listitem");

    const activeRow = rows.find((row) => within(row).queryByText("Activa"));
    await user.click(
      within(activeRow).getByRole("button", { name: "Pausar" }),
    );
    await waitFor(() =>
      expect(mocks.adminService.updateTemplate).toHaveBeenCalledWith("t1", {
        isActive: false,
      }),
    );
    expect(mocks.toast.success).toHaveBeenCalledWith("Registro actualizado");

    const pausedRow = rows.find((row) => within(row).queryByText("Pausada"));
    await user.click(
      within(pausedRow).getByRole("button", { name: "Activar" }),
    );
    await waitFor(() =>
      expect(mocks.adminService.updateTemplate).toHaveBeenCalledWith("t2", {
        isActive: true,
      }),
    );
  });

  it("elimina una plantilla después de confirmar", async () => {
    const user = userEvent.setup();
    mocks.swal.fire.mockResolvedValueOnce({ isConfirmed: true });
    renderAdmin();
    const templatesRegion = await findTemplatesRegion();
    await within(templatesRegion).findByText("Día 10");

    const rows = within(templatesRegion).getAllByRole("listitem");
    await user.click(
      within(rows[0]).getByRole("button", { name: "Eliminar" }),
    );

    await waitFor(() => expect(mocks.swal.fire).toHaveBeenCalled());
    await waitFor(() =>
      expect(mocks.adminService.deleteTemplate).toHaveBeenCalledWith("t1"),
    );
    expect(mocks.toast.success).toHaveBeenCalledWith("Registro eliminado");
    await waitFor(() =>
      expect(mocks.adminService.getTemplates.mock.calls.length).toBeGreaterThanOrEqual(
        2,
      ),
    );
  });

  it("muestra un toast de error si falla crear una plantilla sin romper la pantalla", async () => {
    const user = userEvent.setup();
    vi.spyOn(console, "error").mockImplementation(() => {});
    mocks.adminService.createTemplate.mockRejectedValueOnce(
      new Error("Failed to fetch"),
    );
    renderAdmin();
    const templatesRegion = await findTemplatesRegion();
    await within(templatesRegion).findByText("Día 10");

    await user.click(
      screen.getByRole("button", { name: "Agregar plantilla" }),
    );
    await user.click(screen.getByRole("button", { name: /Factura/ }));
    await user.click(screen.getByRole("option", { name: "Agua" }));
    await user.type(screen.getByLabelText("Monto"), "150000");
    await user.type(screen.getByLabelText("Día de vencimiento"), "15");
    await user.click(
      screen.getByRole("button", { name: "Guardar plantilla" }),
    );

    await waitFor(() =>
      expect(mocks.toast.error).toHaveBeenCalledWith(
        "No se pudo crear el registro",
      ),
    );
    expect(screen.getByRole("alert")).toHaveTextContent(
      "No se pudo crear el registro",
    );
    expect(
      screen.getByRole("region", { name: "Plantillas recurrentes" }),
    ).toBeInTheDocument();
  });
});

describe("Admin · listas de la app", () => {
  it("agrega un elemento a la lista de facturas y refresca el catálogo", async () => {
    const user = userEvent.setup();
    const refreshCatalogs = vi.fn().mockResolvedValue();
    renderAdmin({ refreshCatalogs });
    const billsRegion = await findBillsRegion();
    await within(billsRegion).findByText("Admon");

    await user.type(
      within(billsRegion).getByLabelText("Valor (clave)"),
      "Hipoteca",
    );
    await user.type(
      within(billsRegion).getByLabelText("Nombre visible"),
      "Hipoteca",
    );
    await user.click(
      within(billsRegion).getByRole("button", { name: "Agregar" }),
    );

    await waitFor(() =>
      expect(mocks.adminService.createCatalogItem).toHaveBeenCalledWith({
        kind: "billName",
        value: "Hipoteca",
        name: "Hipoteca",
      }),
    );
    expect(mocks.toast.success).toHaveBeenCalledWith("Registro creado");
    expect(refreshCatalogs).toHaveBeenCalled();
    await waitFor(() =>
      expect(mocks.adminService.getCatalogs.mock.calls.length).toBeGreaterThanOrEqual(
        2,
      ),
    );
  });

  it("muestra un error traducido si la clave del catálogo está duplicada", async () => {
    const user = userEvent.setup();
    const refreshCatalogs = vi.fn().mockResolvedValue();
    vi.spyOn(console, "error").mockImplementation(() => {});
    mocks.adminService.createCatalogItem.mockRejectedValueOnce(
      Object.assign(
        new Error("duplicate key value violates unique constraint"),
        { code: "23505" },
      ),
    );
    renderAdmin({ refreshCatalogs });
    const billsRegion = await findBillsRegion();
    await within(billsRegion).findByText("Admon");

    await user.type(
      within(billsRegion).getByLabelText("Valor (clave)"),
      "Agua",
    );
    await user.type(
      within(billsRegion).getByLabelText("Nombre visible"),
      "Agua",
    );
    await user.click(
      within(billsRegion).getByRole("button", { name: "Agregar" }),
    );

    await waitFor(() =>
      expect(mocks.toast.error).toHaveBeenCalledWith(
        "Ya existe un elemento con ese valor",
      ),
    );
    expect(within(billsRegion).getByRole("alert")).toHaveTextContent(
      "Ya existe un elemento con ese valor",
    );
    expect(refreshCatalogs).not.toHaveBeenCalled();
  });

  it("valida que valor y nombre visible sean obligatorios", async () => {
    const user = userEvent.setup();
    renderAdmin();
    const billsRegion = await findBillsRegion();
    await within(billsRegion).findByText("Admon");

    await user.click(
      within(billsRegion).getByRole("button", { name: "Agregar" }),
    );
    expect(within(billsRegion).getByRole("alert")).toHaveTextContent(
      "El valor y el nombre visible son obligatorios",
    );
    expect(mocks.adminService.createCatalogItem).not.toHaveBeenCalled();
  });

  it("edita el nombre visible de un elemento del catálogo", async () => {
    const user = userEvent.setup();
    const refreshCatalogs = vi.fn().mockResolvedValue();
    renderAdmin({ refreshCatalogs });
    const billsRegion = await findBillsRegion();
    const admonRow = (await within(billsRegion).findByText("Admon")).closest(
      "li",
    );

    await user.click(within(admonRow).getByRole("button", { name: "Editar" }));
    const input = within(admonRow).getByLabelText("Nombre visible");
    expect(input).toHaveValue("Administración");
    await user.clear(input);
    await user.type(input, "Admin");
    await user.click(within(admonRow).getByRole("button", { name: "Guardar" }));

    await waitFor(() =>
      expect(mocks.adminService.updateCatalogItem).toHaveBeenCalledWith("b2", {
        name: "Admin",
      }),
    );
    expect(mocks.toast.success).toHaveBeenCalledWith("Registro actualizado");
    expect(refreshCatalogs).toHaveBeenCalled();
  });

  it("elimina un elemento del catálogo después de confirmar", async () => {
    const user = userEvent.setup();
    const refreshCatalogs = vi.fn().mockResolvedValue();
    mocks.swal.fire.mockResolvedValueOnce({ isConfirmed: true });
    renderAdmin({ refreshCatalogs });
    const billsRegion = await findBillsRegion();
    const admonRow = (await within(billsRegion).findByText("Admon")).closest(
      "li",
    );

    await user.click(within(admonRow).getByRole("button", { name: "Eliminar" }));

    expect(mocks.swal.fire).toHaveBeenCalledWith(
      expect.objectContaining({
        text: expect.stringContaining("Admon"),
      }),
    );
    await waitFor(() =>
      expect(mocks.adminService.deleteCatalogItem).toHaveBeenCalledWith("b2"),
    );
    expect(mocks.toast.success).toHaveBeenCalledWith("Registro eliminado");
    expect(refreshCatalogs).toHaveBeenCalled();
  });
});

describe("Admin · navegación", () => {
  it("muestra un botón visible para volver al panel principal", async () => {
    const user = userEvent.setup();
    localStorage.setItem("lang", "es");
    render(
      <MemoryRouter initialEntries={["/admin"]}>
        <LanguageProvider>
          <Routes>
            <Route path="/admin" element={<Admin />} />
            <Route path="/dashboard" element={<div>Panel principal</div>} />
          </Routes>
        </LanguageProvider>
      </MemoryRouter>,
    );

    const back = await screen.findByRole("button", {
      name: "Volver al panel",
    });
    await user.click(back);
    expect(screen.getByText("Panel principal")).toBeInTheDocument();
  });
});
