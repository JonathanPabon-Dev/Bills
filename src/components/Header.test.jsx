import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import Header from "./Header";
import { LanguageProvider } from "../context/LanguageContext";

const mocks = vi.hoisted(() => ({
  signOut: vi.fn(),
  toast: { error: vi.fn(), success: vi.fn() },
  subscribeToPush: vi.fn().mockResolvedValue("subscribed"),
  unsubscribeFromPush: vi.fn().mockResolvedValue("unsubscribed"),
}));

vi.mock("../hooks/useAuth", () => ({
  useAuth: () => ({
    session: { user: { email: "prueba@prueba.com" } },
    signOut: mocks.signOut,
  }),
}));
vi.mock("react-toastify", () => ({ toast: mocks.toast }));
vi.mock("../pwa/push", () => ({
  subscribeToPush: mocks.subscribeToPush,
  unsubscribeFromPush: mocks.unsubscribeFromPush,
}));

const originalNotification = Object.getOwnPropertyDescriptor(
  window,
  "Notification",
);

const setNotification = (value) => {
  if (value === undefined) {
    delete window.Notification;
    return;
  }
  Object.defineProperty(window, "Notification", {
    configurable: true,
    writable: true,
    value,
  });
};

const renderHeader = () => {
  localStorage.setItem("lang", "es");
  return render(
    <MemoryRouter>
      <LanguageProvider>
        <Header />
      </LanguageProvider>
    </MemoryRouter>,
  );
};

beforeEach(() => {
  vi.clearAllMocks();
  mocks.signOut.mockResolvedValue({ success: true });
});

afterEach(() => {
  if (originalNotification) {
    Object.defineProperty(window, "Notification", originalNotification);
  } else {
    delete window.Notification;
  }
  localStorage.clear();
});

describe("Header", () => {
  it("muestra solo el correo con la flecha en escritorio y el menú arranca cerrado", () => {
    renderHeader();

    const trigger = screen.getByRole("button", { name: "Cuenta y preferencias" });
    expect(trigger).toHaveTextContent("prueba@prueba.com");
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(trigger.querySelector("svg")).not.toBeNull();
    expect(trigger.className).toContain("md:inline-flex");
    expect(screen.getByRole("button", { name: "Acciones" }).className).toContain(
      "md:hidden",
    );
    expect(screen.queryByRole("menu")).toBeNull();
  });

  it("abre el menú con tema, idioma y cerrar sesión, y cambia el tema", async () => {
    const user = userEvent.setup();
    renderHeader();

    await user.click(screen.getByRole("button", { name: "Cuenta y preferencias" }));
    const menu = screen.getByRole("menu");
    expect(within(menu).getAllByRole("menuitem")).toHaveLength(2);
    expect(
      within(menu).getByRole("menuitem", { name: "Administración" }),
    ).toBeInTheDocument();
    expect(
      within(menu).getByRole("menuitem", { name: "Cerrar sesión" }),
    ).toBeInTheDocument();
    const themeSwitch = within(menu).getByRole("switch", {
      name: "Tema oscuro",
    });
    const langSwitch = within(menu).getByRole("switch", { name: "Idioma" });
    expect(themeSwitch).toHaveAttribute("aria-checked", "false");
    expect(langSwitch).toHaveAttribute("aria-checked", "false");

    await user.click(themeSwitch);
    expect(document.documentElement).toHaveClass("dark");
    expect(themeSwitch).toHaveAttribute("aria-checked", "true");
    expect(screen.getByRole("menu")).toBeInTheDocument();
  });

  it("cambia el idioma desde el menú sin cerrarlo", async () => {
    const user = userEvent.setup();
    renderHeader();

    await user.click(screen.getByRole("button", { name: "Cuenta y preferencias" }));
    const langSwitch = screen.getByRole("switch", { name: "Idioma" });
    await user.click(langSwitch);

    expect(document.documentElement.lang).toBe("en");
    expect(langSwitch).toHaveAttribute("aria-checked", "true");
    expect(screen.getByRole("menu")).toBeInTheDocument();
    expect(
      screen.getByRole("switch", { name: "Language" }),
    ).toHaveAttribute("aria-checked", "true");
  });

  it("solo alterna cuando el clic es sobre el switch y no sobre la fila del menú", async () => {
    const user = userEvent.setup();
    renderHeader();

    await user.click(screen.getByRole("button", { name: "Cuenta y preferencias" }));
    const themeSwitch = screen.getByRole("switch", { name: "Tema oscuro" });
    const langSwitch = screen.getByRole("switch", { name: "Idioma" });

    await user.click(themeSwitch.parentElement);
    await user.click(langSwitch.parentElement);
    expect(document.documentElement).not.toHaveClass("dark");
    expect(document.documentElement.lang).toBe("es");
    expect(themeSwitch).toHaveAttribute("aria-checked", "false");
    expect(langSwitch).toHaveAttribute("aria-checked", "false");
    expect(screen.getByRole("menu")).toBeInTheDocument();

    await user.click(themeSwitch);
    expect(document.documentElement).toHaveClass("dark");
    expect(screen.getByRole("menu")).toBeInTheDocument();
  });

  it("cierra el menú con Escape y al tocar afuera", async () => {
    const user = userEvent.setup();
    renderHeader();

    const trigger = screen.getByRole("button", { name: "Cuenta y preferencias" });
    await user.click(trigger);
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("menu")).toBeNull();
    expect(trigger).toHaveFocus();

    await user.click(trigger);
    await user.click(screen.getByText("Bills"));
    expect(screen.queryByRole("menu")).toBeNull();
  });

  it("cierra sesión desde el menú", async () => {
    const user = userEvent.setup();
    renderHeader();

    await user.click(screen.getByRole("button", { name: "Cuenta y preferencias" }));
    expect(
      screen.getByRole("menuitem", { name: "Cerrar sesión" }).className,
    ).toContain("text-danger");
    await user.click(screen.getByRole("menuitem", { name: "Cerrar sesión" }));

    expect(mocks.signOut).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("menu")).toBeNull();
  });

  it("en móvil el disparador es el botón de acciones y el menú muestra el correo", async () => {
    const user = userEvent.setup();
    renderHeader();

    await user.click(screen.getByRole("button", { name: "Acciones" }));
    const menu = screen.getByRole("menu");
    expect(menu).toHaveTextContent("prueba@prueba.com");
    expect(within(menu).getAllByRole("menuitem")).toHaveLength(2);
    expect(within(menu).getAllByRole("switch")).toHaveLength(2);
  });

  it("navega a administración desde el menú y lo cierra", async () => {
    const user = userEvent.setup();
    localStorage.setItem("lang", "es");
    render(
      <MemoryRouter initialEntries={["/dashboard"]}>
        <LanguageProvider>
          <Routes>
            <Route path="/dashboard" element={<Header />} />
            <Route path="/admin" element={<p>Pantalla admin</p>} />
          </Routes>
        </LanguageProvider>
      </MemoryRouter>,
    );

    await user.click(
      screen.getByRole("button", { name: "Cuenta y preferencias" }),
    );
    await user.click(
      screen.getByRole("menuitem", { name: "Administración" }),
    );

    expect(screen.getByText("Pantalla admin")).toBeInTheDocument();
    expect(screen.queryByRole("menu")).toBeNull();
  });
});

describe("Header · recordatorios", () => {
  it("oculta la campana cuando Notification no está soportado", () => {
    setNotification(undefined);
    renderHeader();

    expect(
      screen.queryByRole("button", {
        name: "Activar recordatorios de vencimiento",
      }),
    ).toBeNull();
  });

  it("activa y desactiva recordatorios desde la campana", async () => {
    const user = userEvent.setup();
    const FakeNotification = vi.fn();
    FakeNotification.permission = "default";
    FakeNotification.requestPermission = vi
      .fn()
      .mockResolvedValue("granted");
    setNotification(FakeNotification);
    renderHeader();

    const bell = screen.getByRole("button", {
      name: "Activar recordatorios de vencimiento",
    });
    const trigger = screen.getByRole("button", {
      name: "Cuenta y preferencias",
    });
    expect(
      bell.compareDocumentPosition(trigger) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(bell).toHaveAttribute("aria-pressed", "false");

    await user.click(bell);
    await waitFor(() =>
      expect(bell).toHaveAttribute("aria-pressed", "true"),
    );
    expect(bell).toHaveAccessibleName("Desactivar recordatorios de vencimiento");
    expect(localStorage.getItem("bills-notifications")).toBe("on");

    await user.click(bell);
    expect(bell).toHaveAttribute("aria-pressed", "false");
    expect(bell).toHaveAccessibleName("Activar recordatorios de vencimiento");
    expect(localStorage.getItem("bills-notifications")).toBe("off");
  });

  it("suscribe y desuscribe el push del servidor junto con la campana", async () => {
    const user = userEvent.setup();
    const FakeNotification = vi.fn();
    FakeNotification.permission = "default";
    FakeNotification.requestPermission = vi
      .fn()
      .mockResolvedValue("granted");
    setNotification(FakeNotification);
    renderHeader();

    const bell = screen.getByRole("button", {
      name: "Activar recordatorios de vencimiento",
    });
    await user.click(bell);

    await waitFor(() =>
      expect(mocks.subscribeToPush).toHaveBeenCalledWith({ lang: "es" }),
    );

    await user.click(bell);
    expect(mocks.unsubscribeFromPush).toHaveBeenCalledTimes(1);
  });

  it("deja los recordatorios apagados si el permiso se deniega", async () => {
    const user = userEvent.setup();
    const FakeNotification = vi.fn();
    FakeNotification.permission = "default";
    FakeNotification.requestPermission = vi
      .fn()
      .mockResolvedValue("denied");
    setNotification(FakeNotification);
    renderHeader();

    const bell = screen.getByRole("button", {
      name: "Activar recordatorios de vencimiento",
    });
    await user.click(bell);

    await waitFor(() =>
      expect(FakeNotification.requestPermission).toHaveBeenCalledTimes(1),
    );
    expect(bell).toHaveAttribute("aria-pressed", "false");
    expect(localStorage.getItem("bills-notifications")).not.toBe("on");
  });
});
