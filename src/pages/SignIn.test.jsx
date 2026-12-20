import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import SignIn from "./SignIn";
import { LanguageProvider } from "../context/LanguageContext";

const mocks = vi.hoisted(() => ({
  signIn: vi.fn(),
  resetPassword: vi.fn(),
  toast: { error: vi.fn(), success: vi.fn(), info: vi.fn() },
}));

vi.mock("../hooks/useAuth", () => ({
  useAuth: () => ({
    signIn: mocks.signIn,
    resetPassword: mocks.resetPassword,
  }),
}));
vi.mock("react-toastify", () => ({ toast: mocks.toast }));

const renderSignIn = () => {
  localStorage.setItem("lang", "es");
  return render(
    <MemoryRouter>
      <LanguageProvider>
        <SignIn />
      </LanguageProvider>
    </MemoryRouter>,
  );
};

beforeEach(() => {
  vi.clearAllMocks();
  mocks.resetPassword.mockResolvedValue({ success: true });
});

describe("SignIn · contraseña olvidada", () => {
  it("envía el enlace de recuperación al correo ingresado", async () => {
    const user = userEvent.setup();
    renderSignIn();

    await user.type(
      screen.getByLabelText("Correo"),
      "prueba@prueba.com",
    );
    await user.click(
      screen.getByRole("button", { name: "¿Olvidaste tu contraseña?" }),
    );

    expect(mocks.resetPassword).toHaveBeenCalledWith("prueba@prueba.com");
    expect(mocks.toast.success).toHaveBeenCalledWith(
      "Revisá tu correo para restablecer tu contraseña",
    );
  });

  it("pide un correo válido antes de enviar el enlace", async () => {
    const user = userEvent.setup();
    renderSignIn();

    await user.click(
      screen.getByRole("button", { name: "¿Olvidaste tu contraseña?" }),
    );

    expect(mocks.resetPassword).not.toHaveBeenCalled();
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Formato de correo inválido",
    );
  });
});
