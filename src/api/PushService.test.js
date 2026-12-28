import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../supabase/supabaseClient", () => ({
  supabase: { from: vi.fn() },
  validateConnection: vi.fn(async () => true),
}));

const { default: PushService } = await import("./PushService");
const { supabase } = await import("../supabase/supabaseClient");

describe("PushService", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("saveSubscription guarda o actualiza por endpoint único", async () => {
    const upsert = vi.fn().mockResolvedValue({ error: null });
    supabase.from.mockReturnValue({ upsert });

    const subscription = {
      endpoint: "https://push.example/ep-1",
      p256dh: "key-p256dh",
      auth: "key-auth",
      timezone: "America/Bogota",
      lang: "es",
      userAgent: "test-agent",
    };

    await PushService.saveSubscription(subscription);

    expect(upsert).toHaveBeenCalledWith(subscription, {
      onConflict: "endpoint",
    });
    expect(supabase.from).toHaveBeenCalledWith("push_subscriptions");
  });

  it("saveSubscription propaga el error de Supabase", async () => {
    const dbError = new Error("row violates row-level security policy");
    supabase.from.mockReturnValue({
      upsert: vi.fn().mockResolvedValue({ error: dbError }),
    });

    await expect(PushService.saveSubscription({ endpoint: "e" })).rejects.toBe(
      dbError,
    );
  });

  it("saveSubscription corta cuando validateConnection devuelve false", async () => {
    const { validateConnection } = await import("../supabase/supabaseClient");
    validateConnection.mockResolvedValueOnce(false);
    supabase.from.mockClear();

    await expect(
      PushService.saveSubscription({ endpoint: "e" }),
    ).rejects.toThrow("Connection error!");
    expect(supabase.from).not.toHaveBeenCalled();
  });

  it("deleteSubscription borra por endpoint", async () => {
    const eq = vi.fn().mockResolvedValue({ status: 204, error: null });
    supabase.from.mockReturnValue({ delete: vi.fn().mockReturnValue({ eq }) });

    await PushService.deleteSubscription("https://push.example/ep-1");

    expect(supabase.from).toHaveBeenCalledWith("push_subscriptions");
    expect(eq).toHaveBeenCalledWith("endpoint", "https://push.example/ep-1");
  });
});
