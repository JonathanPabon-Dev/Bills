import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import ResetPassword from "./ResetPassword";
import { LanguageProvider } from "../context/LanguageContext";

const mocks = vi.hoisted(() => ({
  updatePassword: vi.fn(),
  toast: { error: vi.fn(), success: vi.fn() },
}));

vi.mock("../hooks/useAuth", () => ({
  useAuth: () => ({ updatePassword: mocks.updatePassword }),
}));
vi.mock("react-toastify", () => ({ toast: mocks.toast }));

const renderPage = () => {
  localStorage.setItem("lang", "es");
  return render(
    <MemoryRouter>
      <LanguageProvider>
        <ResetPassword />
      </LanguageProvider>
    </MemoryRouter>,
  );
};

beforeEach(() => {
  vi.clearAllMocks();
  mocks.updatePassword.mockResolvedValue({ success: true });
});

describe("ResetPassword", () => {
  it("guarda la nueva contraseña cuando ambas coinciden", async () => {
    const user = userEvent.setup();
    renderPage();

    await user.type(screen.getByLabelText("Nueva contraseña"), "secreta123");
    await user.type(
      screen.getByLabelText("Confirmar contraseña"),
      "secreta123",
    );
    await user.click(
      screen.getByRole("button", { name: "Guardar contraseña" }),
    );

    expect(mocks.updatePassword).toHaveBeenCalledWith("secreta123");
    expect(mocks.toast.success).toHaveBeenCalledWith(
      "Contraseña actualizada",
    );
  });

  it("no envía nada si las contraseñas no coinciden", async () => {
    const user = userEvent.setup();
    renderPage();

    await user.type(screen.getByLabelText("Nueva contraseña"), "secreta123");
    await user.type(
      screen.getByLabelText("Confirmar contraseña"),
      "otra123",
    );

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Las contraseñas no coinciden",
    );
    expect(
      screen.getByRole("button", { name: "Guardar contraseña" }),
    ).toBeDisabled();
  });
});
