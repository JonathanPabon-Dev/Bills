# Bills · Etapa 6 — Web Push con la app cerrada

Notificaciones push reales server-side: un job diario (Supabase Edge Function + pg_cron) revisa vencimientos y envía push a los suscriptores, con dedupe y poda de suscripciones muertas. La notificación local actual se conserva como fallback.

## Specs

- **S1** — «web push con app cerrada funciona» → el usuario probó la notificación local con la app cerrada; se le explicó que solo funciona mientras el SW vive y **aprobó implementar la Etapa 6** (push real server-side).
- **S2** — Diseño acordado en `docs/PENDING.md`: tablas `push_subscriptions` + `notification_log` con RLS; Edge Function + `pg_cron` con la regla de vencimientos de `reminderBuckets` (hoy/mañana/en 2 días, impagas); envío diario consolidado con `web-push` y VAPID; dedupe en servidor por (usuario, factura, día, canal); poda de suscripciones 404/410; zona horaria por usuario; iOS requiere PWA instalada (16.4+); email de respaldo opcional (no comprometido).
- **S3** — Restricciones vigentes: la campana actual del header mantiene su comportamiento local (opt-in, dedupe diario, fallback); el push se agrega al activar, no reemplaza lo existente. Sin datos de prueba en Supabase. Migraciones las aplica el usuario. PPRM solo a pedido. Los textos de UI en español; código en inglés.
- **S4** — El job no depende de que la app esté abierta: si el SW está muerto, el push del servidor lo despierta y muestra la notificación; `notificationclick` abre/enfoca la app en `/dashboard`.

## Tasks

- T1 · S2 · SQL · migración `005_push_subscriptions.sql` (tablas `push_subscriptions` y `notification_log`, RLS por usuario, índice único de dedupe) + `006_push_cron.sql` (extensiones pg_cron/pg_net + schedule diario con vault) — para el usuario
- T2 · S2, S4 · Edge Function · `supabase/functions/send-due-reminders/index.ts` (Deno, `npm:web-push`, VAPID desde secretos, vencimientos por zona horaria, dedupe por `notification_log`, poda 404/410, textos es/en server-side)
- T3 · S4 · SW · `public/sw.js`: handlers `push` y `notificationclick` + tests vm
- T4 · S2 · frontend · `src/api/PushService.js` (guardar/borrar suscripción) + `src/pwa/push.js` (`pushSupported`, subscribe/unsubscribe con VAPID `VITE_VAPID_PUBLIC_KEY`, base64url→Uint8Array) + tests
- T5 · S3 · frontend · campana del `Header`: activar → permiso + suscripción push (si soportado); desactivar → unsubscribe + borrado + tests
- T6 · S2 · infra/docs · claves VAPID generadas + instrucciones de secretos y deploy de la función; `docs/PENDING.md`/README; verificación completa (tests/lint/build) y en vivo — commit: ab36442

## Log

- **L1** — «web push con app cerrada funciona» (usuario constató la notificación local; tras explicación local-vs-server aprobó: «Implementar la Etapa 6»).
- **E1** (implementación + revisión nativa, commit ab36442) — T1-T5 completos: migraciones 005/006, Edge Function, sw.js, PushService/pwa-push, campana. Suite 22 archivos / 227 pruebas en verde, lint y build limpios. Revisión nativa tier high (lineage review-9fa21bc9c3ad00f6, 3 lentes + refuter + validador): refuter detectó 2 CRITICAL reales (la función sin verificación de autorización y cron.unschedule abortando en instalación fresca) corregidos en el propio commit y validados. Hallazgos informativos no bloqueantes anotados en docs/PENDING.md para seguimiento.
- **E2** (pendiente del usuario) — aplicar migraciones, configurar las credenciales VAPID donde corresponde, deploy de la función y prueba real de push. Detalle en docs/PENDING.md.
