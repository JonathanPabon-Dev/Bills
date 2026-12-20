import { describe, expect, it, vi } from "vitest";
import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import PaymentList from "./PaymentList";
import { renderWithLanguage } from "../test/render";

const payments = [
  {
    id: "a",
    billName: "Agua",
    amount: 240000,
    totalPaid: 240000,
    paymentDeadline: "2099-01-09",
    paymentDate: "2026-12-30T09:15:00",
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

const renderList = (props = {}) =>
  renderWithLanguage(
    <PaymentList
      payments={payments}
      onEdit={() => {}}
      onDelete={() => {}}
      onPageChange={() => {}}
      pagination={{ page: 1, totalPaid: 0, totalPages: 1, totalItems: 2 }}
      pageSize={10}
      {...props}
    />,
  );

describe("PaymentList", () => {
  it("muestra una card por pago en móvil y una fila por pago en la tabla", () => {
    renderList();

    expect(screen.getAllByRole("article")).toHaveLength(2);
    const table = screen.getByRole("table");
    expect(within(table).getAllByRole("row")).toHaveLength(4); // 1 encabezado + 2 filas + pie
  });

  it("incluye la columna Estado en la tabla de escritorio", () => {
    renderList();

    const headers = within(screen.getByRole("table")).getAllByRole("columnheader");
    expect(headers).toHaveLength(8);
    expect(headers[6]).toHaveTextContent("Estado");
    expect(screen.getByRole("columnheader", { name: "Acciones" })).toBeInTheDocument();
  });

  it("etiqueta el estado de cada fila", () => {
    renderList();

    const rows = within(screen.getByRole("table")).getAllByRole("row");
    expect(within(rows[1]).getByText("Pagado")).toBeInTheDocument();
    expect(within(rows[2]).getByText("Vencido")).toBeInTheDocument();
  });

  it("suma los totales de la página en el pie de la tabla", () => {
    renderList();

    const rows = within(screen.getByRole("table")).getAllByRole("row");
    const foot = rows[rows.length - 1];
    expect(within(foot).getByText("$793.000")).toBeInTheDocument();
    expect(within(foot).getByText("$461.000")).toBeInTheDocument();
  });

  it("oculta la paginación con una sola página y la muestra con varias", () => {
    const { unmount } = renderList();
    expect(screen.queryByRole("button", { name: "Página siguiente" })).toBeNull();
    unmount();

    renderList({
      pagination: { page: 2, totalPages: 3, totalItems: 25 },
    });

    expect(screen.getByText("Página 2 de 3")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Página siguiente" }),
    ).toBeEnabled();
  });

  it("avisa al cambiar de página y respeta los bordes", async () => {
    const user = userEvent.setup();
    const onPageChange = vi.fn();
    renderList({ onPageChange, pagination: { page: 1, totalPages: 2, totalItems: 12 } });

    expect(screen.getByRole("button", { name: "Primera página" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Página anterior" })).toBeDisabled();

    await user.click(screen.getByRole("button", { name: "Página siguiente" }));
    expect(onPageChange).toHaveBeenCalledWith(2);
  });

  it("muestra el mensaje de sin resultados en la tabla vacía", () => {
    renderList({ payments: [], pagination: { page: 1, totalPages: 1, totalItems: 0 } });

    expect(screen.getByText("Sin resultados.")).toBeInTheDocument();
    expect(screen.queryAllByRole("article")).toHaveLength(0);
  });
});
