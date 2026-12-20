import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "../context/AuthContext";
import { useAuth } from "../hooks/useAuth";
import SignIn from "./SignIn";
import ResetPassword from "./ResetPassword";
import { LanguageProvider } from "../context/LanguageContext";
import { readFileSync } from "node:fs";

const mocks = vi.hoisted(() => ({
  resetPasswordForEmail: vi.fn(),
  updateUser: vi.fn(),
  getSession: vi.fn(),
  onAuthStateChange: vi.fn(),
  signInWithPassword: vi.fn(),
  signOut: vi.fn(),
  signUp: vi.fn(),
  toast: { error: vi.fn(), success: vi.fn() },
}));

vi.mock("../supabase/supabaseClient", () => ({
  supabase: {
    auth: {
      resetPasswordForEmail: mocks.resetPasswordForEmail,
      updateUser: mocks.updateUser,
      getSession: mocks.getSession,
      onAuthStateChange: mocks.onAuthStateChange,
      signInWithPassword: mocks.signInWithPassword,
      signOut: mocks.signOut,
      signUp: mocks.signUp,
    },
  },
}));
vi.mock("react-toastify", () => ({ toast: mocks.toast }));

beforeEach(() => {
  vi.clearAllMocks();
  authApi = null;
  localStorage.setItem("lang", "es");
  mocks.getSession.mockResolvedValue({ data: { session: null } });
  mocks.onAuthStateChange.mockReturnValue({
    data: { subscription: { unsubscribe: vi.fn() } },
  });
  mocks.resetPasswordForEmail.mockResolvedValue({ error: null });
  mocks.updateUser.mockResolvedValue({ error: null });
});

let authApi = null;
const AuthProbe = () => {
  authApi = useAuth();
  return null;
};

describe("AuthContext · recuperación", () => {
  it("envía redirectTo con la base /Bills/reset-password", async () => {
    render(
      <AuthProvider>
        <AuthProbe />
      </AuthProvider>,
    );
    const api = authApi;
    expect(await api.resetPassword("user@example.com")).toEqual({
      success: true,
    });
    const [email, opts] = mocks.resetPasswordForEmail.mock.calls[0];
    expect(email).toBe("user@example.com");
    expect(opts.redirectTo).toBe(
      `${window.location.origin}/Bills/reset-password`,
    );
  });

  it("propaga error de resetPassword", async () => {
    mocks.resetPasswordForEmail.mockResolvedValue({
      error: { message: "rate limited" },
    });
    render(
      <AuthProvider>
        <AuthProbe />
      </AuthProvider>,
    );
    const api = authApi;
    const res = await api.resetPassword("user@example.com");
    expect(res.success).toBe(false);
    expect(res.error.message).toBe("rate limited");
  });

  it("updatePassword llama updateUser({password}) y propaga error", async () => {
    render(
      <AuthProvider>
        <AuthProbe />
      </AuthProvider>,
    );
    const api = authApi;
    expect(await api.updatePassword("nueva123")).toEqual({ success: true });
    expect(mocks.updateUser).toHaveBeenCalledWith({ password: "nueva123" });
    mocks.updateUser.mockResolvedValue({
      error: { message: "Auth session missing!" },
    });
    const res = await api.updatePassword("x");
    expect(res.success).toBe(false);
    expect(res.error.message).toBe("Auth session missing!");
  });
});

describe("SignIn · errores de recuperación", () => {
  it("muestra error y toast de error si falla el envío", async () => {
    mocks.resetPasswordForEmail.mockResolvedValue({
      error: { message: "boom" },
    });
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <LanguageProvider>
          <AuthProvider>
            <SignIn />
          </AuthProvider>
        </LanguageProvider>
      </MemoryRouter>,
    );
    await user.type(screen.getByLabelText("Correo"), "user@example.com");
    await user.click(
      screen.getByRole("button", { name: "¿Olvidaste tu contraseña?" }),
    );
    await waitFor(() => expect(mocks.toast.error).toHaveBeenCalledWith("boom"));
    expect(screen.getByText("boom")).toBeInTheDocument();
    expect(mocks.toast.success).not.toHaveBeenCalled();
  });

  it("rechaza correo malformed sin llamar a Supabase", async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <LanguageProvider>
          <AuthProvider>
            <SignIn />
          </AuthProvider>
        </LanguageProvider>
      </MemoryRouter>,
    );
    await user.type(screen.getByLabelText("Correo"), "not-an-email");
    await user.click(
      screen.getByRole("button", { name: "¿Olvidaste tu contraseña?" }),
    );
    expect(mocks.resetPasswordForEmail).not.toHaveBeenCalled();
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Formato de correo inválido",
    );
  });
});

describe("ResetPassword · flujo y errores", () => {
  it("muestra error de updateUser sin toast de éxito", async () => {
    mocks.updateUser.mockResolvedValue({
      error: { message: "Auth session missing!" },
    });
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={["/reset-password"]}>
        <LanguageProvider>
          <AuthProvider>
            <ResetPassword />
          </AuthProvider>
        </LanguageProvider>
      </MemoryRouter>,
    );
    await user.type(screen.getByLabelText("Nueva contraseña"), "secreta123");
    await user.type(
      screen.getByLabelText("Confirmar contraseña"),
      "secreta123",
    );
    await user.click(
      screen.getByRole("button", { name: "Guardar contraseña" }),
    );
    await waitFor(() =>
      expect(screen.getByText("Auth session missing!")).toBeInTheDocument(),
    );
    expect(mocks.toast.success).not.toHaveBeenCalled();
  });

  it("al guardar navega a /signin", async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={["/reset-password"]}>
        <LanguageProvider>
          <AuthProvider>
            <Routes>
              <Route path="/reset-password" element={<ResetPassword />} />
              <Route path="/signin" element={<div>SIGNIN_ROUTE</div>} />
            </Routes>
          </AuthProvider>
        </LanguageProvider>
      </MemoryRouter>,
    );
    await user.type(screen.getByLabelText("Nueva contraseña"), "secreta123");
    await user.type(
      screen.getByLabelText("Confirmar contraseña"),
      "secreta123",
    );
    await user.click(
      screen.getByRole("button", { name: "Guardar contraseña" }),
    );
    await waitFor(() =>
      expect(screen.getByText("SIGNIN_ROUTE")).toBeInTheDocument(),
    );
    expect(mocks.toast.success).toHaveBeenCalledWith("Contraseña actualizada");
  });

  it("public/404.html preserva el hash de recuperación al redirigir", () => {
    const html = readFileSync("public/404.html", "utf8");
    expect(html).toContain("var pathSegmentsToKeep = 1;");
    expect(html).toContain("l.hash,");
  });
});
