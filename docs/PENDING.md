# Bills · Estado y pendientes para la próxima sesión

Actualizado: 2026-12-21. Base: `main` en `e9dd28d` (PR #20 mergeado; deploy en GitHub Pages en verde).

## Estado actual

- **Etapas 1–5b completas y mergeadas:** fiabilidad de escritura/errores, navegación de meses con selector de período, «Marcar como pagado» en un clic (pide medio de pago si falta), recordatorios de vencimiento + notificaciones locales opt-in, administración `/admin` por usuario (plantillas recurrentes y catálogos dinámicos de facturas/métodos), generación automática de pagos recurrentes (últimos 5 días del mes → mes siguiente; catch-up al mes en curso; idempotencia por `templateId + period`).
- **Ajustes posteriores mergeados:** fixes de revisión de recordatorios; migración de catálogos/plantillas a datos por usuario; picker de período; cards de estado clicables con paginación de a 10 y RPC `get_bills_page`; botón «Volver al panel» en `/admin`; eliminación de chips/popover de filtros rápidos; separación del contenedor de pagos; reemplazo global `rounded-3xl → rounded-2xl`; switches de tema e idioma dentro del menú de la cuenta (mantienen el menú abierto y solo el switch recibe el clic); Node 22 mínimo; campana con `aria-label` dinámico; «Marcar como pagado» espera la recarga con filtros/página vigentes; estilos activos de cards centralizados en `statusCardClasses`.
- **Base de datos:** migraciones `001_admin_lists_and_templates.sql`, `002_template_generation.sql` y `003_bills_status_filter.sql` aplicadas por el usuario en Supabase. `catalogs` y `bill_templates` tienen `userId` + RLS por usuario; `bills` suma `templateId` y `period` con índice único parcial; existe la función RPC `get_bills_page` (estado derivado y paginación en servidor).
- **Unicidad por mes (rama `feat/bill-month-uniqueness`, pendiente de PPRM):** las facturas no pueden repetir nombre dentro del mismo mes. Tres capas: (1) migración `004_bill_name_period_unique.sql` — backfill de `period` para registros manuales e índice único `("userId", "period", "billName")`; **el usuario debe aplicarla en Supabase antes del deploy** (y antes limpiar duplicados existentes, la consulta para encontrarlos está en la propia migración); (2) el formulario pide confirmación al crear una factura con el mismo nombre en el período (case-insensitive) y ofrece editar la existente; la edición que generaría duplicado se bloquea con error; (3) las plantillas insertan con `ignoreDuplicates` sobre ese índice (gana la factura manual preexistente). La regla aplica al **nombre efectivo**: los registros «Otro» guardan el nombre real en `billName` (la descripción queda como detalle; la migración 004 normaliza los viejos con backfill, con fallback `Otro-<id>` si falta), así que dos gastos únicos con nombres distintos conviven en el mismo mes y `findDuplicatePayment` compara el nombre efectivo también para los Otro viejos. La migración incluye además `DROP INDEX IF EXISTS` (reintentos limpios) y una consulta de detección de duplicados por mes de vencimiento que funciona antes del backfill de `period` (corrige el hallazgo informativo de la revisión nativa). Nota: el índice de DB es exacto ("Agua" vs "agua" pasa la DB), el aviso del formulario sí compara sin mayúsculas.
- **Calidad:** `npm test` = 20 archivos / 197 pruebas en verde; `npm run lint` y `npm run build` limpios. Node mínimo `>=22` (`package.json` engines, README, workflow). El workflow mantiene las actions base (`checkout@v4`, `setup-node@v4`, `configure-pages@v4`, `upload-pages-artifact@v3`, `deploy-pages@v4`) y solo cambia `node-version: 22`.
- **Diseño:** `design/system.md` y `design/system.html` actualizados; artboards nuevos en `design/header-switches/`; `design/bills-ui/` conserva el rediseño pastel original.

## Reglas de trabajo acordadas

- Cada etapa/cambio va en su rama desde `main` actualizado, con commit(s) claros. **PPRM** significa: push + crear PR + merge a `main`; solo se ejecuta cuando el usuario lo pide explícitamente. El deploy de GitHub Pages lo dispara el merge; vigilarlo con `gh run watch`.
- RDD / revisión nativa activa: tras commitear un candidato, `gentle_review` inspect/start/capture según corresponda; el flujo puede pedir forecast y acknowledgement. En cambios de workflow, el tier puede ser alto y disparar refuter/validador. La primera lineage de `feat/node-and-quality-adjustments` escaló porque refuter/validador afirmaron que ciertas versiones de actions no estaban publicadas (verificado con `git ls-remote` que sí existían) y rechazaron el pin por SHA; se resolvió volviendo a las actions base y una nueva lineage aprobó.
- Los textos de UI y documentos del proyecto están en español (README, `odd/tasks`, `design/`); el código/identificadores en inglés.
- No implementar calendario/`.ics` (descartado explícitamente). PWA actual es solo instalable + cache de assets con hash; sin promesa offline.

## Pendientes

### 1. Funcional — Etapa 6: Web Push con la app cerrada (implementada en `feat/web-push`, pendiente de PPRM y de activación)
Estado del código (rama `feat/web-push`):
- Migración `005_push_subscriptions.sql` — tablas `push_subscriptions` (`userId` camelCase, endpoint único, timezone, lang, RLS por usuario) y `notification_log` (dedupe único por `userId`+`billId`+`day`+`channel`; escrituras solo del service role, lectura propia del usuario).
- Migración `006_push_cron.sql` — extensiones `pg_cron`/`pg_net` y schedule diario 13:00 UTC (08:00 UTC-3) que llama a la Edge Function; se salta solo si faltan los secrets de vault (`project_url`, `service_role_key`).
- Edge Function `supabase/functions/send-due-reminders/` — Deno + `npm:web-push`: impagas con vencimiento en `[hoy..hoy+2]` en la zona horaria del suscriptor (misma regla que `reminderBuckets`, excluye pagadas), dedupe por `notification_log`, un push consolidado con textos es/en server-side, poda de suscripciones 404/410, secrets `VAPID_PUBLIC_KEY`/`VAPID_PRIVATE_KEY`/`VAPID_SUBJECT`.
- `public/sw.js` — handlers `push` (notificación con título/cuerpo del payload, tag `bills-due-reminders`) y `notificationclick` (enfoca la ventana abierta o abre `<scope>dashboard`, deep link vía 404.html).
- `src/api/PushService.js` + `src/pwa/push.js` — upsert por endpoint único y borrado; `subscribeToPush`/`unsubscribeFromPush` con clave VAPID de `VITE_VAPID_PUBLIC_KEY` (base64url→Uint8Array), estados `subscribed/denied/unsupported/error`.
- Campana del header — al activar: permiso + suscripción push (si soportado, fire-and-forget); al desactivar: `unsubscribe` + borrado. El fallback local queda intacto.
- `deploy.yml` — inyecta `VITE_VAPID_PUBLIC_KEY` desde secrets del repo al build.

**Pasos de activación que faltan (usuario):**
1. Claves VAPID ya generadas — ver mensaje de entrega; la pública va en: local `.env.local` (`VITE_VAPID_PUBLIC_KEY`), secret del repo `VITE_VAPID_PUBLIC_KEY`, y secret de Supabase.
2. `supabase secrets set VAPID_PUBLIC_KEY=... VAPID_PRIVATE_KEY=... VAPID_SUBJECT=mailto:...`
3. Deploy de la función: `supabase functions deploy send-due-reminders`
4. Aplicar migración `005` y luego `006` (tras crear los secrets de vault `project_url` y `service_role_key` que indica el propio script).
5. Probar: activar la campana → verificar fila en `push_subscriptions`; `curl` a la función con el service key → notificación y filas en `notification_log`.
- iOS requiere PWA instalada (16.4+); canal email de respaldo opcional (no comprometido).

### 2. Calidad / hallazgos informativos de revisiones (no bloqueantes)
- **RPC `get_bills_page`:** dejar un contrato único de respuesta (eliminar la normalización array/objeto en `PaymentService`), compartir la regla canónica de estado cliente/servidor (`pending` incluye parciales) y agregar una prueba ejecutable del SQL/RPC (hoy solo se mockea).
- **Marcar como pagado (seguimiento):** resuelto en `3ea455e` (rama `feat/mark-paid-quality`): las refs `latestLoadDataRef`/`currentPageRef` se asignan en un `useEffect` tras el commit (R2-001) y hay un test que prueba que el lock se mantiene durante la recarga en vuelo y se libera al terminar (R3-001).
- **Tests de Admin:** el test de navegación de `/admin` renderiza sin `CatalogContext.Provider` (funciona por el default del contexto); envolverlo explícitamente.
- **Tests de navegación de meses:** congelar/inyectar reloj para evitar dependencia de `new Date()` en el test.
- **Semántica de período:** resuelto (bug reportado por el usuario: facturas de enero 2027 aparecían en la vista de diciembre 2026). `initialFilters` es ahora una función que devuelve el **mes calendario cerrado** (`monthRange(currentMonthKey())`): el estado inicial y «Ver todos»/limpiar filtros usan rango cerrado (`deadlineSince` = día 1, `deadlineUntil` = último día), así que el filtro respeta el mes seleccionado y las facturas de meses futuros no se filtran a la vista actual. Se eliminó `defaultDate` (sin usos). «Todos los períodos» sigue disponible para ver todo.
- **Accesibilidad:** la barra de progreso con `tabIndex=0` dentro del botón de la card «Pagado» es contenido focusable anidado; evaluar mover el foco/estructura.
- **Errores de UI:** `handleSubmit` muestra un mensaje genérico traducido; opcional distinguir causa DB/RLS vs red manteniendo el log en consola.
- **CI:** sigue la anotación no bloqueante de Node 20 deprecado en `actions/checkout@v4`, `setup-node@v4`, `configure-pages@v4`, `upload-pages-artifact@v3`, `deploy-pages@v4` (se ejecutan forzadas en Node 24). Si se actualizan, verificar tags/commits publicados con `git ls-remote` y considerar que el refuter del proveedor puede marcar versiones nuevas como no publicadas.
- **Etapa 6 / extras opcionales:** descartado explícitamente por el usuario: la PWA no puede ser offline, la app requiere siempre acceso a internet (el SW mantiene solo el cache de assets con hash).

## Referencias rápidas
- Código clave: `src/components/{PaymentContainer,Header,PaymentList,PaymentCard,DueReminders,PeriodPicker}.jsx`, `src/api/{PaymentService,AdminService}.js`, `src/context/CatalogContext.jsx`, `src/pages/Admin.jsx`, `src/templates/recurringPayments.js`, `src/pwa/notifications.js`, `src/utils/utils.js`.
- Datos: `supabase/migrations/001_admin_lists_and_templates.sql`, `002_template_generation.sql`, `003_bills_status_filter.sql`.
- Comandos: `npm test`, `npm run lint`, `npm run build` (Node >= 22).
- Memoria Engram: resumen de sesión `id: 5`; tema `bills/improvement-stages` (`id: 4`).
- **Seguimiento de la revisión nativa de Etapa 6 (informativos, no bloqueantes):** (1) dedupe por usuario sin distinguir suscripción — con varios dispositivos solo uno recibe el recordatorio del día (R3-001/R4-001, refutados como CRITICAL); (2) el insert en `notification_log` no inspecciona errores — fallos ocultos y posible reenvío el mismo día (R3-002/R4-004); (3) `web-push` sin opción TTL — TTL 0 por defecto descarta el mensaje si el dispositivo está offline al cron (R4-003); (4) el handler `push` del SW no cubre payload JSON `null` (R3-003); (5) la campana suscribe fire-and-forget sin avisar al usuario si el push falló (R4-005); (6) si `unsubscribe()` falla, la suscripción queda viva en el servidor (R4-006).
