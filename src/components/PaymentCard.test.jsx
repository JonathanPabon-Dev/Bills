import { describe, expect, it, vi } from "vitest";
import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import PaymentCard from "./PaymentCard";
import { renderWithLanguage } from "../test/render";

const noop = () => {};

const future = "2099-01-10";
const past = "2000-01-10";

const renderCard = (payment, props = {}) =>
  renderWithLanguage(
    <PaymentCard
      payment={payment}
      expanded={false}
      onToggle={noop}
      onEdit={noop}
      onDelete={noop}
      onMarkPaid={noop}
      {...props}
    />,
  );

describe("PaymentCard", () => {
  it("muestra el nombre de la factura y el monto", () => {
    renderCard({ id: "1", billName: "Agua", amount: 240000, paymentDeadline: future });

    expect(screen.getByText("Agua")).toBeInTheDocument();
    expect(screen.getByText("$240.000")).toBeInTheDocument();
  });

  it("usa la descripción como nombre cuando la factura es Otro", () => {
    renderCard({
      id: "2",
      billName: "Otro",
      description: "Cerrajería",
      amount: 1000,
      paymentDeadline: future,
    });

    expect(screen.getByText("Cerrajería")).toBeInTheDocument();
  });

  it("etiqueta Pagado y muestra la fecha de pago", () => {
    renderCard({
      id: "3",
      billName: "Luz",
      amount: 100,
      totalPaid: 100,
      paymentDeadline: future,
      paymentDate: "2026-12-30T09:15:00",
    });

    expect(screen.getByText("Pagado", { selector: "span.rounded-full" })).toBeInTheDocument();
    expect(screen.getByText("30/12/2026")).toBeInTheDocument();
  });

  it("etiqueta Vencido cuando la fecha pasó y no está pagado", () => {
    renderCard({ id: "4", billName: "Gas", amount: 100, totalPaid: 0, paymentDeadline: past });

    expect(screen.getByText("Vencido")).toBeInTheDocument();
  });

  it("etiqueta Parcial con barra de progreso accesible", () => {
    renderCard({
      id: "5",
      billName: "Arriendo",
      amount: 500,
      totalPaid: 250,
      paymentDeadline: future,
    });

    expect(screen.getByText("Parcial")).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "50% pagado" })).toBeInTheDocument();
    const summary = screen.getByRole("button", { name: /Arriendo/ });
    expect(within(summary).getByText("$250")).toBeInTheDocument();
  });

  it("etiqueta Pendiente sin pagos y sin vencer", () => {
    renderCard({ id: "6", billName: "Gas", amount: 100, totalPaid: 0, paymentDeadline: future });

    expect(screen.getByText("Pendiente")).toBeInTheDocument();
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
  });

  it("muestra el chip de estado a la izquierda del botón de acciones", () => {
    renderCard({ id: "11", billName: "Gas", amount: 100, paymentDeadline: future });

    const chip = screen.getByText("Pendiente");
    const dots = screen.getByRole("button", { name: "Acciones" });
    expect(chip.parentElement).toBe(dots.parentElement);
    expect(chip.parentElement).toHaveAttribute("data-card-menu");
    expect(screen.getByText("Gas").className).toContain("pr-28");
    expect(
      chip.compareDocumentPosition(dots) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("abre el menú de acciones y delega editar y eliminar", async () => {
    const user = userEvent.setup();
    const onEdit = vi.fn();
    const onDelete = vi.fn();
    const payment = { id: "7", billName: "Gas", amount: 100, paymentDeadline: future };
    renderCard(payment, { onEdit, onDelete });

    await user.click(screen.getByRole("button", { name: "Acciones" }));
    const menu = screen.getByRole("menu");
    await user.click(within(menu).getByRole("menuitem", { name: "Editar pago" }));
    expect(onEdit).toHaveBeenCalledWith(payment);

    await user.click(screen.getByRole("button", { name: "Acciones" }));
    await user.click(
      within(screen.getByRole("menu")).getByRole("menuitem", {
        name: "Eliminar pago",
      }),
    );
    expect(onDelete).toHaveBeenCalledWith("7");
  });

  it("ofrece marcar como pagado solo si el pago no esta pagado", async () => {
    const user = userEvent.setup();
    const onMarkPaid = vi.fn();
    const pendingPayment = {
      id: "9",
      billName: "Gas",
      amount: 100,
      totalPaid: 40,
      paymentDeadline: future,
    };
    renderCard(pendingPayment, { onMarkPaid });

    await user.click(screen.getByRole("button", { name: "Acciones" }));
    await user.click(
      within(screen.getByRole("menu")).getByRole("menuitem", {
        name: "Marcar como pagado",
      }),
    );
    expect(onMarkPaid).toHaveBeenCalledWith(pendingPayment);
  });

  it("oculta marcar como pagado cuando el pago esta pagado", async () => {
    const user = userEvent.setup();
    renderCard({
      id: "10",
      billName: "Gas",
      amount: 100,
      totalPaid: 100,
      paymentDeadline: future,
    });

    await user.click(screen.getByRole("button", { name: "Acciones" }));
    expect(
      within(screen.getByRole("menu")).queryByRole("menuitem", {
        name: "Marcar como pagado",
      }),
    ).toBeNull();
  });

  it("deshabilita marcar como pagado mientras está en curso", async () => {
    const user = userEvent.setup();
    renderCard(
      {
        id: "11",
        billName: "Gas",
        amount: 100,
        paymentDeadline: future,
      },
      { isMarking: true },
    );

    await user.click(screen.getByRole("button", { name: "Acciones" }));
    expect(
      within(screen.getByRole("menu")).getByRole("menuitem", {
        name: "Marcar como pagado",
      }),
    ).toBeDisabled();
  });

  it("cierra el menú con Escape", async () => {
    const user = userEvent.setup();
    renderCard({ id: "8", billName: "Gas", amount: 100, paymentDeadline: future });

    await user.click(screen.getByRole("button", { name: "Acciones" }));
    expect(screen.getByRole("menu")).toBeInTheDocument();

    await user.keyboard("{Escape}");
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
  });

  it("mantiene el acordeón cerrado e inerte hasta expandirlo", async () => {
    const user = userEvent.setup();
    const onToggle = vi.fn();
    renderCard(
      {
        id: "9",
        billName: "Arriendo",
        amount: 500,
        totalPaid: 250,
        paymentDeadline: future,
        paymentMethod: "Transferencia",
      },
      { onToggle },
    );

    const summary = screen.getByRole("button", { name: /Arriendo/ });
    expect(summary).toHaveAttribute("aria-expanded", "false");
    const panel = document.getElementById(summary.getAttribute("aria-controls"));
    expect(panel).toHaveAttribute("aria-hidden", "true");
    expect(panel).toHaveAttribute("inert");

    await user.click(summary);
    expect(onToggle).toHaveBeenCalledWith("9");
  });

  it("muestra el detalle al estar expandido", () => {
    renderCard(
      {
        id: "10",
        billName: "Arriendo",
        amount: 500,
        totalPaid: 250,
        paymentDeadline: future,
        paymentDate: "2026-12-30T09:15:00",
        paymentMethod: "Transferencia",
      },
      { expanded: true },
    );

    const summary = screen.getByRole("button", { name: /Arriendo/ });
    expect(summary).toHaveAttribute("aria-expanded", "true");
    const panel = document.getElementById(summary.getAttribute("aria-controls"));
    expect(panel).not.toHaveAttribute("inert");
    expect(panel).toHaveTextContent("Valor pagado");
    expect(panel).toHaveTextContent("Transferencia");
    expect(panel).toHaveTextContent("30/12/2026 09:15");
  });
});
