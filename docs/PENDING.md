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

### 1. Funcional — Etapa 6: Web Push con la app cerrada (anotada a pedido)
Objetivo: notificación de vencimientos aunque la app no esté abierta. Diseño profesional recomendado:
- Tablas `push_subscriptions` (`userId`, `endpoint`, `p256dh`, `auth`, `createdAt`, `userAgent`, unique endpoint, RLS por `auth.uid()`) y `notification_log` (`userId`, `billId`, día, canal, estado) con migración nueva.
- Supabase Edge Function + `pg_cron`: selección de facturas impagas que vencen hoy/mañana/en 2 días (misma regla que `reminderBuckets`), envío consolidado diario con `web-push` y secretos VAPID (`VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`), dedupe en servidor por (userId, billId, día, canal), poda de suscripciones 404/410, logs/observabilidad.
- Service worker (`public/sw.js`): listeners `push` y `notificationclick`; frontend: campana conectada a `pushManager.subscribe`/`unsubscribe`, estados soportado/bloqueado, mantener fallback local actual. Zona horaria por usuario para “hoy/mañana” y hora del cron.
- iOS requiere PWA instalada (16.4+); evaluar canal email de respaldo (Resend/Supabase) para usuarios sin push.

### 2. Calidad / hallazgos informativos de revisiones (no bloqueantes)
- **RPC `get_bills_page`:** dejar un contrato único de respuesta (eliminar la normalización array/objeto en `PaymentService`), compartir la regla canónica de estado cliente/servidor (`pending` incluye parciales) y agregar una prueba ejecutable del SQL/RPC (hoy solo se mockea).
- **Marcar como pagado (seguimiento):** resuelto en `3ea455e` (rama `feat/mark-paid-quality`): las refs `latestLoadDataRef`/`currentPageRef` se asignan en un `useEffect` tras el commit (R2-001) y hay un test que prueba que el lock se mantiene durante la recarga en vuelo y se libera al terminar (R3-001).
- **Tests de Admin:** el test de navegación de `/admin` renderiza sin `CatalogContext.Provider` (funciona por el default del contexto); envolverlo explícitamente.
- **Tests de navegación de meses:** congelar/inyectar reloj para evitar dependencia de `new Date()` en el test.
- **Semántica de período:** `monthKeyFromFilters` equipara “primer día de mes sin tope” con un mes calendario cerrado y la navegación reescribe ese rango abierto; unificar semántica si se busca coherencia fina.
- **Accesibilidad:** la barra de progreso con `tabIndex=0` dentro del botón de la card «Pagado» es contenido focusable anidado; evaluar mover el foco/estructura.
- **Errores de UI:** `handleSubmit` muestra un mensaje genérico traducido; opcional distinguir causa DB/RLS vs red manteniendo el log en consola.
- **CI:** sigue la anotación no bloqueante de Node 20 deprecado en `actions/checkout@v4`, `setup-node@v4`, `configure-pages@v4`, `upload-pages-artifact@v3`, `deploy-pages@v4` (se ejecutan forzadas en Node 24). Si se actualizan, verificar tags/commits publicados con `git ls-remote` y considerar que el refuter del proveedor puede marcar versiones nuevas como no publicadas.
- **Etapa 6 / extras opcionales:** descartado explícitamente por el usuario: la PWA no puede ser offline, la app requiere siempre acceso a internet (el SW mantiene solo el cache de assets con hash).

## Referencias rápidas
- Código clave: `src/components/{PaymentContainer,Header,PaymentList,PaymentCard,DueReminders,PeriodPicker}.jsx`, `src/api/{PaymentService,AdminService}.js`, `src/context/CatalogContext.jsx`, `src/pages/Admin.jsx`, `src/templates/recurringPayments.js`, `src/pwa/notifications.js`, `src/utils/utils.js`.
- Datos: `supabase/migrations/001_admin_lists_and_templates.sql`, `002_template_generation.sql`, `003_bills_status_filter.sql`.
- Comandos: `npm test`, `npm run lint`, `npm run build` (Node >= 22).
- Memoria Engram: resumen de sesión `id: 5`; tema `bills/improvement-stages` (`id: 4`).
