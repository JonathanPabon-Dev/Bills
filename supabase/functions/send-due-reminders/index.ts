// Stage 6: daily due-reminder Web Push with the app closed.
//
// Called once a day by the pg_cron schedule (migration 006) with the service
// role key, or manually with any authenticated request. For every push
// subscription it looks up unpaid bills whose deadline falls within
// [today .. today+2] in the subscriber's timezone (the same buckets the
// in-app reminders use), skips bills already notified for that day
// (notification_log), sends one consolidated push via web-push, prunes
// subscriptions that answer 404/410 and logs what was sent.
//
// Secrets (supabase secrets set):
//   VAPID_PUBLIC_KEY   base64url public key from `web-push generate-vapid-keys`
//   VAPID_PRIVATE_KEY  matching private key
//   VAPID_SUBJECT      mailto: contact URI
// SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are provided by the runtime.

import { createClient } from "jsr:@supabase/supabase-js@2";
import webpush from "npm:web-push@3.6.7";

const TEXTS = {
  es: {
    title: "Recordatorio de vencimientos",
    today: "hoy",
    tomorrow: "mañana",
    inTwoDays: "en 2 días",
  },
  en: {
    title: "Upcoming bills reminder",
    today: "today",
    tomorrow: "tomorrow",
    inTwoDays: "in 2 days",
  },
};

const BUCKET_IDS = ["today", "tomorrow", "inTwoDays"];

// YYYY-MM-DD for `tz`, shifted by `offsetDays`, anchored at noon UTC so the
// calendar date survives timezone arithmetic.
const dateInTz = (tz, offsetDays = 0) => {
  let local = "1970-01-01";
  try {
    local = new Intl.DateTimeFormat("en-CA", {
      timeZone: tz || "UTC",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date());
  } catch {
    local = new Date().toISOString().slice(0, 10);
  }
  const date = new Date(`${local}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + offsetDays);
  return date.toISOString().slice(0, 10);
};

const isPaid = (bill) =>
  Number(bill.amount ?? 0) > 0 &&
  Number(bill.totalPaid ?? 0) >= Number(bill.amount);

const displayName = (bill) =>
  bill.billName === "Otro"
    ? bill.description || bill.billName
    : bill.billName;

const buildPayload = (lang, bills, days) => {
  const texts = TEXTS[lang] ?? TEXTS.es;
  const dayLabels = {
    [days[0]]: texts.today,
    [days[1]]: texts.tomorrow,
    [days[2]]: texts.inTwoDays,
  };
  const lines = bills.map(
    (bill) => `${displayName(bill)} — ${dayLabels[bill.paymentDeadline] ?? bill.paymentDeadline}`,
  );
  return {
    title: texts.title,
    body: lines.join("\n"),
    url: "dashboard/",
  };
};

Deno.serve(async (req) => {
  // Only the daily cron carries the service role key; verify_jwt accepts any
  // user JWT, so without this check one user could trigger mass pushes.
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  if (!serviceRoleKey || req.headers.get("Authorization") !== `Bearer ${serviceRoleKey}`) {
    return new Response(JSON.stringify({ error: "unauthorized" }), { status: 401, headers: { "Content-Type": "application/json" } });
  }

  const vapidPublic = Deno.env.get("VAPID_PUBLIC_KEY");
  const vapidPrivate = Deno.env.get("VAPID_PRIVATE_KEY");
  const vapidSubject = Deno.env.get("VAPID_SUBJECT") ?? "mailto:bills@example.com";
  if (!vapidPublic || !vapidPrivate) {
    return new Response(
      JSON.stringify({ error: "VAPID secrets missing (VAPID_PUBLIC_KEY / VAPID_PRIVATE_KEY)" }),
      { status: 500, headers: { "Content-Type": "application/json" } },
    );
  }
  webpush.setVapidDetails(vapidSubject, vapidPublic, vapidPrivate);

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL"),
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY"),
  );

  const { data: subscriptions, error } = await supabase
    .from("push_subscriptions")
    .select("*");
  if (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }

  const results = { sent: 0, failed: 0, pruned: 0, skipped: 0, users: 0 };

  for (const subscription of subscriptions ?? []) {
    const tz = subscription.timezone || "UTC";
    const days = [0, 1, 2].map((offset) => dateInTz(tz, offset));
    const lang = subscription.lang === "en" ? "en" : "es";
    results.users++;

    const { data: bills, error: billsError } = await supabase
      .from("bills")
      .select("id, billName, description, amount, totalPaid, paymentDeadline")
      .eq("user_id", subscription.userId)
      .gte("paymentDeadline", days[0])
      .lte("paymentDeadline", days[2]);
    if (billsError) {
      results.failed++;
      continue;
    }

    const unpaid = (bills ?? []).filter(
      (bill) => !isPaid(bill) && bill.paymentDeadline,
    );
    if (unpaid.length === 0) {
      results.skipped++;
      continue;
    }

    const { data: logged, error: logError } = await supabase
      .from("notification_log")
      .select("billId")
      .eq("userId", subscription.userId)
      .eq("day", days[0])
      .eq("channel", "web-push");
    if (logError) {
      results.failed++;
      continue;
    }
    const notified = new Set((logged ?? []).map((row) => String(row.billId)));
    const pending = unpaid.filter((bill) => !notified.has(String(bill.id)));
    if (pending.length === 0) {
      results.skipped++;
      continue;
    }

    const payload = JSON.stringify(buildPayload(lang, pending, days));
    try {
      await webpush.sendNotification(
        {
          endpoint: subscription.endpoint,
          keys: { p256dh: subscription.p256dh, auth: subscription.auth },
        },
        payload,
      );
      results.sent++;
      await supabase.from("notification_log").insert(
        pending.map((bill) => ({
          userId: subscription.userId,
          billId: bill.id,
          day: days[0],
          channel: "web-push",
          status: "sent",
        })),
      );
    } catch (error) {
      if (error?.statusCode === 404 || error?.statusCode === 410) {
        // The subscription is gone (browser uninstalled, keys rotated):
        // prune it so the daily job stops hitting a dead endpoint.
        await supabase
          .from("push_subscriptions")
          .delete()
          .eq("id", subscription.id);
        results.pruned++;
      } else {
        console.error("Push send failed:", error?.message ?? error);
        results.failed++;
      }
    }
  }

  return new Response(JSON.stringify(results), {
    headers: { "Content-Type": "application/json" },
  });
});
