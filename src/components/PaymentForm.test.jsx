import { describe, expect, it, vi } from "vitest";
import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import PaymentForm from "./PaymentForm";
import { CatalogContext } from "../context/CatalogContext";
import { renderWithLanguage } from "../test/render";

const renderForm = (props = {}) =>
  renderWithLanguage(
    <PaymentForm onSubmit={() => {}} onCancel={() => {}} {...props} />,
  );

const pickBill = async (user, label = "Luz") => {
  await user.click(screen.getByRole("button", { name: /Factura/ }));
  await user.click(screen.getByRole("option", { name: label }));
};

const fillRequired = async (user, { amount = "150000" } = {}) => {
  await pickBill(user, "Luz");
  await user.type(screen.getByLabelText("Monto"), amount);
  await user.type(screen.getByLabelText("Vencimiento"), "2027-01-28");
};

describe("PaymentForm", () => {
  it("muestra los campos del pago con su ayuda", () => {
    renderForm();

    expect(screen.getByRole("button", { name: /Factura/ })).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Medio de pago/ }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Monto")).toBeInTheDocument();
    expect(screen.getByLabelText("Vencimiento")).toBeInTheDocument();
    expect(screen.getByLabelText("Fecha de pago")).toBeInTheDocument();
    expect(screen.getByLabelText(/Total pagado/)).toBeInTheDocument();
    expect(
      screen.getByText("Si lo dejás vacío, se usa el monto completo."),
    ).toBeInTheDocument();
  });

  it("abre la lista de facturas con el estilo del menú y marca la elegida", async () => {
    const user = userEvent.setup();
    renderForm();

    const trigger = screen.getByRole("button", { name: /Factura/ });
    await user.click(trigger);

    const listbox = screen.getByRole("listbox", { name: "Factura" });
    for (const cls of ["rounded-xl", "bg-card", "border", "shadow-lg"]) {
      expect(listbox.className).toContain(cls);
    }
    expect(within(listbox).getAllByRole("option").length).toBeGreaterThan(1);
    expect(trigger).toHaveAttribute("aria-expanded", "true");

    await user.click(within(listbox).getByRole("option", { name: "Gas" }));

    expect(screen.queryByRole("listbox")).toBeNull();
    expect(trigger).toHaveTextContent("Gas");
    expect(trigger).toHaveFocus();

    await user.click(trigger);
    const selectedOption = screen.getByRole("option", { name: "Gas" });
    expect(selectedOption).toHaveAttribute("aria-selected", "true");
    expect(selectedOption.querySelector("svg.text-paid")).not.toBeNull();
  });

  it("cierra la lista con Escape y al tocar afuera", async () => {
    const user = userEvent.setup();
    renderForm();

    const trigger = screen.getByRole("button", { name: /Factura/ });
    await user.click(trigger);
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("listbox")).toBeNull();
    expect(trigger).toHaveFocus();

    await user.click(trigger);
    await user.click(screen.getByRole("heading", { name: "Nuevo pago" }));
    expect(screen.queryByRole("listbox")).toBeNull();
  });

  it("pide el nombre de la factura solo cuando se elige Otro", async () => {
    const user = userEvent.setup();
    renderForm();

    expect(screen.queryByLabelText("Nombre de la factura")).toBeNull();

    await pickBill(user, "Otro");
    const nameInput = screen.getByLabelText("Nombre de la factura");
    expect(nameInput).toBeRequired();
  });

  it("guarda el nombre real en billName cuando se crea un pago con Otro", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    renderForm({ onSubmit });

    await pickBill(user, "Otro");
    await user.type(screen.getByLabelText("Nombre de la factura"), "Gas 2027");
    await user.type(screen.getByLabelText("Monto"), "150000");
    await user.type(screen.getByLabelText("Vencimiento"), "2027-01-28");
    await user.click(screen.getByRole("button", { name: "Guardar" }));

    expect(onSubmit).toHaveBeenCalledTimes(1);
    const submitted = onSubmit.mock.calls[0][0];
    expect(submitted.billName).toBe("Gas 2027");
    expect(submitted.description).toBe("Gas 2027");
  });

  it("mantiene todos los campos y botones del mismo tamaño", () => {
    renderForm();

    const triggerBill = screen.getByRole("button", { name: /Factura/ });
    const triggerMethod = screen.getByRole("button", { name: /Medio de pago/ });
    for (const control of [
      triggerBill,
      triggerMethod,
      screen.getByLabelText("Monto"),
      screen.getByLabelText("Vencimiento"),
      screen.getByLabelText("Fecha de pago"),
      screen.getByLabelText(/Total pagado/),
    ]) {
      expect(control.className).toContain("h-12");
      expect(control.className).toContain("text-[15px]");
      expect(control.className).not.toContain("h-[60px]");
      expect(control.className).not.toContain("text-[26px]");
    }

    const cancel = screen.getByRole("button", { name: "Cancelar" });
    const submit = screen.getByRole("button", { name: "Guardar" });
    for (const button of [cancel, submit]) {
      expect(button.className).toContain("h-[52px]");
      expect(button.className).toContain("rounded-2xl");
    }
    expect(cancel.parentElement).toBe(submit.parentElement);
    expect(cancel.parentElement.className).toContain("grid-cols-2");
  });

  it("abre el combo de medio de pago y elige una opción", async () => {
    const user = userEvent.setup();
    renderForm();

    const method = screen.getByRole("button", { name: /Medio de pago/ });
    await user.click(method);
    const list = screen.getByRole("listbox", { name: "Medio de pago" });
    await user.click(within(list).getByRole("option", { name: "Transferencia" }));

    expect(screen.queryByRole("listbox")).toBeNull();
    expect(method).toHaveTextContent("Transferencia");
    expect(method).toHaveFocus();
  });

  it("exige elegir una factura antes de guardar", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    renderForm({ onSubmit });

    await user.type(screen.getByLabelText("Monto"), "150000");
    await user.type(screen.getByLabelText("Vencimiento"), "2027-01-28");
    await user.click(screen.getByRole("button", { name: "Guardar" }));

    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Seleccioná una factura",
    );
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

  it("usa las listas dinámicas del catálogo", async () => {
    const user = userEvent.setup();
    renderWithLanguage(
      <CatalogContext.Provider
        value={{
          billNames: [{ value: "Hipoteca", name: "Hipoteca" }],
          paymentMethods: [{ value: "Cripto", name: "Cripto" }],
          refreshCatalogs: () => {},
        }}
      >
        <PaymentForm onSubmit={() => {}} onCancel={() => {}} />
      </CatalogContext.Provider>,
    );

    await user.click(screen.getByRole("button", { name: /Factura/ }));
    expect(
      screen.getByRole("option", { name: "Hipoteca" }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("option", { name: "Luz" })).toBeNull();
    await user.click(screen.getByRole("option", { name: "Hipoteca" }));

    await user.click(screen.getByRole("button", { name: /Medio de pago/ }));
    expect(screen.getByRole("option", { name: "Cripto" })).toBeInTheDocument();
    expect(
      screen.queryByRole("option", { name: "Efectivo" }),
    ).toBeNull();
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
        paymentMethod: "Efectivo",
      },
    });

    expect(
      screen.getByRole("heading", { name: "Editar pago" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Guardar cambios" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Factura/ })).toHaveTextContent(
      "Agua",
    );
    expect(
      screen.getByRole("button", { name: /Medio de pago/ }),
    ).toHaveTextContent("Efectivo");
  });
});
