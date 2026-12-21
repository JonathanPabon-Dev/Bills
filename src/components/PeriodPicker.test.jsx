import { describe, expect, it, vi } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import PeriodPicker from "./PeriodPicker";
import { renderWithLanguage } from "../test/render";

const renderPicker = (props = {}) =>
  renderWithLanguage(
    <PeriodPicker
      label="Diciembre 2026"
      monthKey="2026-12"
      onSelectMonth={() => {}}
      onSelectAll={() => {}}
      {...props}
    />,
  );

describe("PeriodPicker", () => {
  it("abre un diálogo con los meses del año mostrado y el botón de todos los períodos", async () => {
    const user = userEvent.setup();
    renderPicker();

    const trigger = screen.getByRole("button", {
      name: "Elegir período: Diciembre 2026",
    });
    expect(trigger).toHaveTextContent("Diciembre 2026");
    expect(trigger.className).toContain("rounded-full");
    expect(trigger).toHaveAttribute("aria-expanded", "false");

    await user.click(trigger);
    const dialog = screen.getByRole("dialog", { name: "Elegir período" });
    expect(within(dialog).getByText("2026")).toBeInTheDocument();
    expect(
      within(dialog).getAllByRole("button", { name: / 2026$/ }),
    ).toHaveLength(12);
    expect(
      within(dialog).getByRole("button", { name: "Diciembre 2026" }),
    ).toHaveAttribute("aria-pressed", "true");
    expect(
      within(dialog).getByRole("button", { name: "Todos los períodos" }),
    ).toBeInTheDocument();
  });

  it("cambia de año y devuelve el mes elegido", async () => {
    const user = userEvent.setup();
    const onSelectMonth = vi.fn();
    renderPicker({ onSelectMonth });

    await user.click(
      screen.getByRole("button", { name: "Elegir período: Diciembre 2026" }),
    );
    await user.click(screen.getByRole("button", { name: "Año siguiente" }));
    expect(screen.getByText("2027")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Marzo 2027" }));
    expect(onSelectMonth).toHaveBeenCalledWith("2027-03");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(
      screen.getByRole("button", { name: "Elegir período: Diciembre 2026" }),
    ).toHaveFocus();

    await user.click(
      screen.getByRole("button", { name: "Elegir período: Diciembre 2026" }),
    );
    await user.click(screen.getByRole("button", { name: "Año anterior" }));
    expect(screen.getByText("2025")).toBeInTheDocument();
  });

  it("elige todos los períodos y cierra con Escape devolviendo el foco", async () => {
    const user = userEvent.setup();
    const onSelectAll = vi.fn();
    renderPicker({ onSelectAll });

    const trigger = screen.getByRole("button", {
      name: "Elegir período: Diciembre 2026",
    });
    await user.click(trigger);
    await user.click(
      screen.getByRole("button", { name: "Todos los períodos" }),
    );
    expect(onSelectAll).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("dialog")).toBeNull();
    await waitFor(() => expect(trigger).toHaveFocus());

    await user.click(trigger);
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(trigger).toHaveFocus();
  });
});
