import { describe, expect, it } from "vitest";
import { screen, within } from "@testing-library/react";
import DueReminders from "./DueReminders";
import { renderWithLanguage } from "../test/render";

describe("DueReminders", () => {
  it("muestra las etiquetas de cada bucket y los nombres de factura", () => {
    renderWithLanguage(
      <DueReminders
        buckets={[
          {
            id: "today",
            bills: [{ id: "1", billName: "Luz" }],
          },
          {
            id: "tomorrow",
            bills: [{ id: "2", billName: "TcNu" }],
          },
          {
            id: "inTwoDays",
            bills: [
              { id: "3", billName: "Otro", description: "Internet" },
            ],
          },
        ]}
      />,
    );

    const region = screen.getByRole("region", {
      name: "Próximos vencimientos",
    });
    expect(
      within(region).getByRole("heading", { name: "Próximos vencimientos" }),
    ).toBeInTheDocument();
    expect(within(region).getByText("Vence hoy")).toBeInTheDocument();
    expect(within(region).getByText("Vence mañana")).toBeInTheDocument();
    expect(within(region).getByText("Vence en 2 días")).toBeInTheDocument();
    expect(within(region).getByText("Luz")).toBeInTheDocument();
    expect(within(region).getByText("Tarjeta Crédito NU")).toBeInTheDocument();
    expect(within(region).getByText("Internet")).toBeInTheDocument();
  });

  it("oculta los buckets sin facturas", () => {
    renderWithLanguage(
      <DueReminders
        buckets={[
          { id: "today", bills: [] },
          {
            id: "tomorrow",
            bills: [{ id: "2", billName: "Agua" }],
          },
          { id: "inTwoDays", bills: [] },
        ]}
      />,
    );

    const region = screen.getByRole("region", {
      name: "Próximos vencimientos",
    });
    expect(within(region).getByText("Vence mañana")).toBeInTheDocument();
    expect(within(region).queryByText("Vence hoy")).toBeNull();
    expect(within(region).queryByText("Vence en 2 días")).toBeNull();
    expect(within(region).getByText("Agua")).toBeInTheDocument();
  });

  it("no renderiza nada cuando todos los buckets están vacíos", () => {
    const { container } = renderWithLanguage(
      <DueReminders
        buckets={[
          { id: "today", bills: [] },
          { id: "tomorrow", bills: [] },
          { id: "inTwoDays", bills: [] },
        ]}
      />,
    );

    expect(container).toBeEmptyDOMElement();
    expect(
      screen.queryByRole("region", { name: "Próximos vencimientos" }),
    ).toBeNull();
  });
});
