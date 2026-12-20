import { describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import PaymentForm from "./PaymentForm";
import { renderWithLanguage } from "../test/render";

const renderForm = (props = {}) =>
  renderWithLanguage(
    <PaymentForm onSubmit={() => {}} onCancel={() => {}} {...props} />,
  );

const fillRequired = async (user, { amount = "150000" } = {}) => {
  await user.selectOptions(screen.getByLabelText("Factura"), "Luz");
  await user.type(screen.getByLabelText("Monto"), amount);
  await user.type(screen.getByLabelText("Vencimiento"), "2027-01-28");
};

describe("PaymentForm", () => {
  it("muestra los campos del pago con su ayuda", () => {
    renderForm();

    expect(screen.getByLabelText("Factura")).toBeInTheDocument();
    expect(screen.getByLabelText("Monto")).toBeInTheDocument();
    expect(screen.getByLabelText("Vencimiento")).toBeInTheDocument();
    expect(screen.getByLabelText("Medio de pago")).toBeInTheDocument();
    expect(screen.getByLabelText("Fecha de pago")).toBeInTheDocument();
    expect(screen.getByLabelText(/Total pagado/)).toBeInTheDocument();
    expect(
      screen.getByText("Si lo dejás vacío, se usa el monto completo."),
    ).toBeInTheDocument();
  });

  it("pide el nombre de la factura solo cuando se elige Otro", async () => {
    const user = userEvent.setup();
    renderForm();

    expect(screen.queryByLabelText("Nombre de la factura")).toBeNull();

    await user.selectOptions(screen.getByLabelText("Factura"), "Otro");
    const nameInput = screen.getByLabelText("Nombre de la factura");
    expect(nameInput).toBeRequired();
  });

  it("envía el pago con monto y vencimiento", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    renderForm({ onSubmit });

    await fillRequired(user);
    await user.click(screen.getByRole("button", { name: "Guardar" }));

    expect(onSubmit).toHaveBeenCalledTimes(1);
    const payload = onSubmit.mock.calls[0][0];
    expect(payload.billName).toBe("Luz");
    expect(payload.amount).toBe("150000");
    expect(payload.paymentDeadline).toBe("2027-01-28");
    expect(payload.totalPaid).toBeNull();
  });

  it("completa totalPaid con el monto cuando hay fecha de pago", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    renderForm({ onSubmit });

    await fillRequired(user);
    await user.type(
      screen.getByLabelText("Fecha de pago"),
      "2027-01-10T09:00",
    );
    await user.click(screen.getByRole("button", { name: "Guardar" }));

    expect(onSubmit.mock.calls[0][0].totalPaid).toBe("150000");
  });

  it("avisa al cancelar", async () => {
    const user = userEvent.setup();
    const onCancel = vi.fn();
    renderForm({ onCancel });

    await user.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(onCancel).toHaveBeenCalled();
  });

  it("muestra el error del guardado y bloquea el envío mientras guarda", () => {
    renderForm({ error: "No se pudo guardar el registro", submitting: true });

    expect(screen.getByRole("alert")).toHaveTextContent(
      "No se pudo guardar el registro",
    );
    expect(screen.getByRole("button", { name: "Guardando…" })).toBeDisabled();
  });

  it("titula el formulario como edición cuando hay pago cargado", () => {
    renderForm({
      paymentData: {
        id: "x",
        billName: "Agua",
        amount: 1000,
        paymentDeadline: "2027-01-28",
        description: "",
        totalPaid: null,
        paymentDate: null,
        paymentMethod: null,
      },
    });

    expect(
      screen.getByRole("heading", { name: "Editar pago" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Guardar cambios" })).toBeInTheDocument();
  });
});
