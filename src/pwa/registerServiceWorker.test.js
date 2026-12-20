import { afterEach, describe, expect, it, vi } from "vitest";
import { registerServiceWorker } from "./registerServiceWorker";

const originalServiceWorker = Object.getOwnPropertyDescriptor(
  navigator,
  "serviceWorker",
);

function setServiceWorker(value) {
  Object.defineProperty(navigator, "serviceWorker", {
    configurable: true,
    value,
  });
}

describe("registerServiceWorker", () => {
  afterEach(() => {
    if (originalServiceWorker) {
      Object.defineProperty(navigator, "serviceWorker", originalServiceWorker);
    } else {
      delete navigator.serviceWorker;
    }
    vi.restoreAllMocks();
  });

  it("registers sw.js scoped to the app base after the window loads", async () => {
    const register = vi.fn().mockResolvedValue({});
    setServiceWorker({ register });
    vi.spyOn(document, "readyState", "get").mockReturnValue("loading");

    registerServiceWorker();

    expect(register).not.toHaveBeenCalled();

    window.dispatchEvent(new Event("load"));
    expect(register).toHaveBeenCalledWith("/Bills/sw.js", {
      scope: "/Bills/",
    });
  });

  it("does nothing when service workers are unsupported", () => {
    setServiceWorker(undefined);

    expect(() => registerServiceWorker()).not.toThrow();
  });
});
