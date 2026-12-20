import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  notificationsEnabled,
  notificationsSupported,
  requestNotificationPermission,
  setNotificationsPreference,
  showDueReminderNotifications,
} from "./notifications";

const t = (key, vars) => {
  const dict = {
    "reminders.today": "Due today",
    "reminders.tomorrow": "Due tomorrow",
    "reminders.inTwoDays": "Due in 2 days",
  };
  if (key === "reminders.notificationBody") {
    return `${vars.bill} is due on ${vars.date}`;
  }
  return dict[key] ?? key;
};

const originalNotification = Object.getOwnPropertyDescriptor(
  window,
  "Notification",
);
const originalServiceWorker = Object.getOwnPropertyDescriptor(
  navigator,
  "serviceWorker",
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

const setServiceWorker = (value) => {
  if (value === undefined) {
    delete navigator.serviceWorker;
    return;
  }
  Object.defineProperty(navigator, "serviceWorker", {
    configurable: true,
    writable: true,
    value,
  });
};

const makeNotification = (permission = "granted") => {
  const FakeNotification = vi.fn(function Notification(title, options) {
    return { title, options };
  });
  FakeNotification.permission = permission;
  FakeNotification.requestPermission = vi.fn().mockResolvedValue(permission);
  return FakeNotification;
};

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  if (originalNotification) {
    Object.defineProperty(window, "Notification", originalNotification);
  } else {
    delete window.Notification;
  }
  if (originalServiceWorker) {
    Object.defineProperty(
      navigator,
      "serviceWorker",
      originalServiceWorker,
    );
  } else {
    delete navigator.serviceWorker;
  }
  localStorage.clear();
});

describe("notifications", () => {
  it("es seguro cuando Notification no existe", async () => {
    setNotification(undefined);
    setServiceWorker(undefined);

    expect(notificationsSupported()).toBe(false);
    expect(notificationsEnabled()).toBe(false);
    await expect(requestNotificationPermission()).resolves.toBe(
      "unsupported",
    );
    await expect(
      showDueReminderNotifications(
        [
          {
            id: "today",
            bills: [{ id: "1", billName: "Luz", paymentDeadline: "2027-01-15" }],
          },
        ],
        t,
        "2027-01-15",
      ),
    ).resolves.toEqual([]);
  });

  it("muestra una vez por día y vuelve a notificar al día siguiente", async () => {
    setNotification(makeNotification("granted"));
    setServiceWorker(undefined);
    setNotificationsPreference(true);
    const showNotification = vi.fn().mockResolvedValue(undefined);
    setServiceWorker({ ready: Promise.resolve({ showNotification }) });
    const buckets = [
      {
        id: "today",
        bills: [
          {
            id: "1",
            billName: "Otro",
            description: "Internet",
            paymentDeadline: "2027-01-15",
          },
        ],
      },
    ];

    await expect(
      showDueReminderNotifications(buckets, t, "2027-01-15"),
    ).resolves.toEqual(["today:1"]);
    expect(showNotification).toHaveBeenCalledWith("Due today", {
      body: "Internet is due on 2027-01-15",
    });

    await expect(
      showDueReminderNotifications(buckets, t, "2027-01-15"),
    ).resolves.toEqual([]);
    expect(showNotification).toHaveBeenCalledTimes(1);
    expect(
      JSON.parse(localStorage.getItem("bills-reminders-sent-2027-01-15")),
    ).toEqual(["today:1"]);

    await expect(
      showDueReminderNotifications(buckets, t, "2027-01-16"),
    ).resolves.toEqual(["today:1"]);
    expect(showNotification).toHaveBeenCalledTimes(2);
  });

  it("usa window.Notification cuando no hay service worker", async () => {
    const FakeNotification = makeNotification("granted");
    setNotification(FakeNotification);
    setServiceWorker(undefined);
    setNotificationsPreference(true);
    const buckets = [
      {
        id: "tomorrow",
        bills: [
          { id: "2", billName: "Luz", paymentDeadline: "2027-01-16" },
        ],
      },
    ];

    await expect(
      showDueReminderNotifications(buckets, t, "2027-01-15"),
    ).resolves.toEqual(["tomorrow:2"]);
    expect(FakeNotification).toHaveBeenCalledWith("Due tomorrow", {
      body: "Luz is due on 2027-01-16",
    });
  });

  it("no muestra nada con pref apagada o permiso denegado", async () => {
    setNotification(makeNotification("granted"));
    const showNotification = vi.fn().mockResolvedValue(undefined);
    setServiceWorker({ ready: Promise.resolve({ showNotification }) });
    const buckets = [
      {
        id: "today",
        bills: [{ id: "1", billName: "Luz", paymentDeadline: "2027-01-15" }],
      },
    ];

    setNotificationsPreference(false);
    await expect(
      showDueReminderNotifications(buckets, t, "2027-01-15"),
    ).resolves.toEqual([]);
    expect(showNotification).not.toHaveBeenCalled();

    setNotification(makeNotification("denied"));
    setNotificationsPreference(true);
    await expect(
      showDueReminderNotifications(buckets, t, "2027-01-15"),
    ).resolves.toEqual([]);
    expect(showNotification).not.toHaveBeenCalled();
    expect(
      localStorage.getItem("bills-reminders-sent-2027-01-15"),
    ).toBeNull();
  });

  it("no queda colgado si el service worker nunca está listo", async () => {
    vi.useFakeTimers();
    try {
      const FakeNotification = makeNotification("granted");
      setNotification(FakeNotification);
      setServiceWorker({ ready: new Promise(() => {}) });
      setNotificationsPreference(true);
      const buckets = [
        {
          id: "today",
          bills: [{ id: "3", billName: "Agua", paymentDeadline: "2027-01-15" }],
        },
      ];

      const promise = showDueReminderNotifications(buckets, t, "2027-01-15");
      await vi.advanceTimersByTimeAsync(1000);
      await expect(promise).resolves.toEqual(["today:3"]);
      expect(FakeNotification).toHaveBeenCalledTimes(1);
    } finally {
      vi.useRealTimers();
    }
  });

  it("sigue con las demás facturas si una notificación falla", async () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const FakeNotification = vi.fn(function Notification(title, options) {
      if (options?.body?.startsWith("Luz")) throw new Error("blocked");
    });
    FakeNotification.permission = "granted";
    FakeNotification.requestPermission = vi.fn();
    setNotification(FakeNotification);
    setServiceWorker(undefined);
    setNotificationsPreference(true);
    const buckets = [
      {
        id: "today",
        bills: [
          { id: "1", billName: "Luz", paymentDeadline: "2027-01-15" },
          { id: "2", billName: "Agua", paymentDeadline: "2027-01-15" },
        ],
      },
    ];

    await expect(
      showDueReminderNotifications(buckets, t, "2027-01-15"),
    ).resolves.toEqual(["today:2"]);
    expect(FakeNotification).toHaveBeenCalledTimes(2);
    expect(errorSpy).toHaveBeenCalledWith(
      "Error showing reminder notification:",
      expect.any(Error),
    );
    expect(
      JSON.parse(localStorage.getItem("bills-reminders-sent-2027-01-15")),
    ).toEqual(["today:2"]);
  });

  it("requestNotificationPermission guarda on solo cuando se concede", async () => {
    const granted = makeNotification("default");
    granted.requestPermission.mockResolvedValue("granted");
    setNotification(granted);

    await expect(requestNotificationPermission()).resolves.toBe("granted");
    expect(localStorage.getItem("bills-notifications")).toBe("on");

    localStorage.removeItem("bills-notifications");
    const denied = makeNotification("default");
    denied.requestPermission.mockResolvedValue("denied");
    setNotification(denied);

    await expect(requestNotificationPermission()).resolves.toBe("denied");
    expect(localStorage.getItem("bills-notifications")).toBeNull();
  });
});
