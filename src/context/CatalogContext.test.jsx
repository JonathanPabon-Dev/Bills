import { useContext } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { CatalogContext, CatalogProvider } from "./CatalogContext";
import { billNameList, methodsList } from "../utils/utils";

const mocks = vi.hoisted(() => ({
  adminService: { getCatalogs: vi.fn(), seedDefaultCatalogs: vi.fn() },
  session: { user: { id: "user-1" } },
}));

vi.mock("../api/AdminService", () => ({ default: mocks.adminService }));
vi.mock("../hooks/useAuth", () => ({
  useAuth: () => ({ session: mocks.session }),
}));

const CatalogProbe = () => {
  const { billNames, paymentMethods, refreshCatalogs } =
    useContext(CatalogContext);
  return (
    <div>
      <ul aria-label="billNames">
        {billNames.map((item) => (
          <li key={item.value}>{`${item.value}:${item.name}`}</li>
        ))}
      </ul>
      <ul aria-label="paymentMethods">
        {paymentMethods.map((item) => (
          <li key={item.value}>{`${item.value}:${item.name}`}</li>
        ))}
      </ul>
      <output>{`${billNames.length}/${paymentMethods.length}`}</output>
      <button type="button" onClick={() => refreshCatalogs()}>
        refresh
      </button>
    </div>
  );
};

beforeEach(() => {
  vi.clearAllMocks();
  mocks.session = { user: { id: "user-1" } };
  mocks.adminService.seedDefaultCatalogs.mockResolvedValue({
    status: 201,
    error: null,
  });
});

describe("CatalogContext", () => {
  it("carga los catálogos al montar y los separa por tipo", async () => {
    mocks.adminService.getCatalogs.mockResolvedValue([
      { id: "1", kind: "billName", value: "Agua", name: "Agua" },
      { id: "2", kind: "billName", value: "Admon", name: "Administración" },
      { id: "3", kind: "paymentMethod", value: "Efectivo", name: "Efectivo" },
    ]);

    render(
      <CatalogProvider>
        <CatalogProbe />
      </CatalogProvider>,
    );

    expect(await screen.findByText("Admon:Administración")).toBeInTheDocument();
    expect(
      screen.getByRole("list", { name: "paymentMethods" }),
    ).toHaveTextContent("Efectivo:Efectivo");
    expect(mocks.adminService.getCatalogs).toHaveBeenCalledTimes(1);
  });

  it("mantiene las listas por defecto si falla la carga", async () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    mocks.adminService.getCatalogs.mockRejectedValue(new Error("offline"));

    render(
      <CatalogProvider>
        <CatalogProbe />
      </CatalogProvider>,
    );

    await waitFor(() => expect(errorSpy).toHaveBeenCalled());
    expect(screen.getByText("Agua:Agua")).toBeInTheDocument();
    expect(screen.getByText("Crédito:Tarjeta de Crédito")).toBeInTheDocument();
    expect(
      screen.getByText(`${billNameList.length}/${methodsList.length}`),
    ).toBeInTheDocument();
  });

  it("respeta las listas vacías devueltas por el servidor", async () => {
    mocks.adminService.getCatalogs.mockResolvedValue([
      { id: "1", kind: "billName", value: "Hipoteca", name: "Hipoteca" },
    ]);

    render(
      <CatalogProvider>
        <CatalogProbe />
      </CatalogProvider>,
    );

    expect(await screen.findByText("Hipoteca:Hipoteca")).toBeInTheDocument();
    expect(
      screen.getByRole("list", { name: "paymentMethods" }),
    ).toBeEmptyDOMElement();
    expect(screen.queryByText("Agua:Agua")).toBeNull();
  });

  it("no consulta catálogos hasta que hay sesión", () => {
    mocks.session = null;

    render(
      <CatalogProvider>
        <CatalogProbe />
      </CatalogProvider>,
    );

    expect(mocks.adminService.getCatalogs).not.toHaveBeenCalled();
    expect(screen.getByText("Agua:Agua")).toBeInTheDocument();
    expect(screen.getByText("Crédito:Tarjeta de Crédito")).toBeInTheDocument();
  });

  it("siembra las listas iniciales en la cuenta cuando todavía no tiene catálogos", async () => {
    mocks.adminService.getCatalogs
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([
        { id: "1", kind: "billName", value: "Agua", name: "Agua" },
        { id: "2", kind: "paymentMethod", value: "Efectivo", name: "Efectivo" },
      ]);

    render(
      <CatalogProvider>
        <CatalogProbe />
      </CatalogProvider>,
    );

    expect(await screen.findByText("Agua:Agua")).toBeInTheDocument();
    expect(
      screen.getByRole("list", { name: "paymentMethods" }),
    ).toHaveTextContent("Efectivo:Efectivo");
    expect(mocks.adminService.seedDefaultCatalogs).toHaveBeenCalledTimes(1);
    const seeded = mocks.adminService.seedDefaultCatalogs.mock.calls[0][0];
    expect(seeded).toHaveLength(billNameList.length + methodsList.length);
    expect(seeded).toEqual(
      expect.arrayContaining([
        { kind: "billName", value: "Agua", name: "Agua" },
        { kind: "paymentMethod", value: "Crédito", name: "Tarjeta de Crédito" },
      ]),
    );
    expect(mocks.adminService.getCatalogs).toHaveBeenCalledTimes(2);
  });

  it("actualiza las listas al llamar refreshCatalogs", async () => {
    const user = userEvent.setup();
    mocks.adminService.getCatalogs
      .mockResolvedValueOnce([
        { id: "1", kind: "billName", value: "Agua", name: "Agua" },
        { id: "2", kind: "paymentMethod", value: "Efectivo", name: "Efectivo" },
      ])
      .mockResolvedValueOnce([
        { id: "3", kind: "billName", value: "Luz", name: "Luz" },
        { id: "4", kind: "paymentMethod", value: "Cripto", name: "Cripto" },
      ]);

    render(
      <CatalogProvider>
        <CatalogProbe />
      </CatalogProvider>,
    );

    expect(await screen.findByText("Agua:Agua")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "refresh" }));

    expect(await screen.findByText("Luz:Luz")).toBeInTheDocument();
    expect(screen.queryByText("Agua:Agua")).toBeNull();
    expect(screen.getByText("Cripto:Cripto")).toBeInTheDocument();
    expect(mocks.adminService.getCatalogs).toHaveBeenCalledTimes(2);
  });
});
