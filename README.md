# Bills

Gestor personal de facturas y pagos. Registrás cada factura con su vencimiento, cargás lo que vas pagando y ves el estado del mes en un solo lugar.

**App:** https://jonathanpabon-dev.github.io/Bills/

![Reporte de pagos](docs/screenshots/landing.webp)

## Funcionalidades

- **Panel del período:** total del mes, monto pagado con barra de avance y porcentaje, pendientes, vencidas y torta de métodos de pago. Las cards de pagado, pendientes (incluye parciales) y vencidas filtran el listado por estado; al seleccionarlas toman el color de su estado y se pueden deseleccionar.
- **Navegación por mes:** el período mostrado es un botón tipo chip que abre un selector de mes y año (con opción «Todos los períodos»), flanqueado por botones para ir al mes anterior o siguiente.
- **Marcar como pagado:** acción de un clic en la tabla y en el menú de la tarjeta móvil para saldar un pago pendiente o parcial; se oculta en los pagados y, si la factura no tiene medio de pago, lo solicita antes de confirmar.
- **Estados derivados:** pagado, parcial, vencido y pendiente, calculados a partir del vencimiento y lo pagado.
- **Recordatorios de vencimiento:** avisos en el panel para facturas que vencen hoy, mañana o en 2 días (excluye pagadas), y campana opcional para notificaciones del navegador mientras la app está abierta, con deduplicación diaria.
- **Listado:** tabla con paginación en escritorio y tarjetas expandibles en móvil, con edición y eliminación por registro.
- **Formulario de pago:** factura (con opción «Otro»), monto, vencimiento, medio de pago, fecha de pago y total pagado parcial.
- **Pagos recurrentes automáticos:** al abrir el panel se generan los registros del período que corresponda desde las plantillas activas: en los últimos 5 días del mes se crea el mes siguiente y, si la app no se abrió en la ventana, se completa el mes en curso (catch-up). El día de vencimiento se acota al último día del mes destino, el monto de la plantilla queda como valor por defecto editable y nunca se duplica un registro por plantilla y período (restricción única `templateId + period`).
- **Administración (`/admin`):** pantalla protegida accesible desde el menú de la cuenta (con botón para volver al panel) para administrar plantillas recurrentes (alta, edición, pausa/activación y borrado) y las listas de la app (facturas y métodos de pago: agregar, renombrar y eliminar). Cada usuario tiene sus propias plantillas y listas: no hay rol de administrador ni datos compartidos. Los formularios y el listado usan estas listas dinámicas.
- **Cuenta:** registro e inicio de sesión con Supabase Auth; recuperación de contraseña por correo; rutas privadas protegidas.
- **Preferencias:** español/inglés y tema claro/oscuro mediante switches dentro del menú de la cuenta; el menú permanece abierto al cambiarlos.
- **Estados de UI:** esqueleto de carga, error con reintento y estados vacíos.
- **Instalable (PWA):** manifest con íconos 192/512 y maskable, y service worker que registra `sw.js` bajo el base de la app; cachea los assets con hash de Vite para arranques más rápidos (los datos de Supabase siguen requiriendo conexión). `start_url` apunta a `/dashboard`.
- **Web Push (Etapa 6):** la campana del panel suscribe al usuario a notificaciones push (`push_subscriptions`); un job diario (`pg_cron` → Edge Function `send-due-reminders`) envía un recordatorio consolidado de vencimientos (hoy/mañana/en 2 días, impagas, zona horaria por usuario) que despierta la app aunque esté cerrada. Requiere migraciones `005`/`006`, deploy de la función y secrets VAPID (ver `docs/PENDING.md`). La notificación local sigue como fallback.

## Stack

React 18 · Vite 5 · Tailwind CSS 3 · react-router-dom 6 · Supabase (Auth + Postgres) · SweetAlert2 · react-toastify · Font Awesome

## Puesta en marcha

Requiere Node 22 o superior.

```bash
npm install
npm run dev      # servidor de desarrollo
npm run build    # build de producción en dist/
npm run preview  # sirve el build
npm run lint
npm test
```

Creá `.env.local` en la raíz con las credenciales del proyecto de Supabase:

```
VITE_SUPABASE_URL=...
VITE_SUPABASE_KEY=...
```

## Base de datos

Antes de usar la pantalla de administración y la generación automática, ejecutá en orden en el **SQL editor** de Supabase [`supabase/migrations/001_admin_lists_and_templates.sql`](supabase/migrations/001_admin_lists_and_templates.sql) y [`supabase/migrations/002_template_generation.sql`](supabase/migrations/002_template_generation.sql) y [`supabase/migrations/003_bills_status_filter.sql`](supabase/migrations/003_bills_status_filter.sql) (función `get_bills_page` para filtrar por estado con paginación en servidor). El script es idempotente: crea las tablas con `userId` (dueño de cada fila), habilita RLS para que cada usuario autenticado lea y modifique solo sus propios datos (`auth.uid() = "userId"`), y no carga datos globales. Al primer inicio de sesión de cada cuenta, la app siembra sus listas iniciales (facturas y métodos de pago) en esa cuenta si todavía no tiene catálogos.

Tabla `bills` (pagos):

| Columna | Uso |
| --- | --- |
| `id` | Identificador del pago |
| `billName` | Factura (Administración, Arriendo, Luz, Agua, Gas, Movistar, Tarjeta Crédito …, Otro) |
| `amount` | Monto de la factura |
| `paymentDeadline` | Vencimiento |
| `paymentDate` | Fecha de pago |
| `totalPaid` | Total pagado (parcial o completo) |
| `paymentMethod` | Efectivo, Transferencia o Crédito |
| `description` | Detalle cuando la factura es «Otro» |
| `templateId` | Plantilla que originó el registro (null si fue manual) |
| `period` | Mes generado en formato `YYYY-MM` (para idempotencia) |

Tabla `catalogs` (listas administrables):

| Columna | Uso |
| --- | --- |
| `id` | Identificador del elemento |
| `userId` | Dueño del elemento (usuario autenticado) |
| `kind` | Tipo de lista: `billName` o `paymentMethod` |
| `value` | Clave guardada en los pagos y plantillas |
| `name` | Nombre visible en la app |
| `createdAt` | Fecha de creación |

Tabla `bill_templates` (plantillas recurrentes):

| Columna | Uso |
| --- | --- |
| `id` | Identificador de la plantilla |
| `userId` | Dueño de la plantilla (usuario autenticado) |
| `billName` | Factura (clave del catálogo o «Otro») |
| `description` | Detalle para «Otro» |
| `amount` | Monto base (`>= 0`) |
| `dueDay` | Día de vencimiento (1–31) |
| `paymentMethod` | Medio de pago opcional |
| `isActive` | Indica si la plantilla está activa |
| `createdAt` | Fecha de creación |

## Tests

`npm test` corre Vitest con Testing Library sobre jsdom: 20 archivos y 197 pruebas que cubren servicios de datos y administración, catálogos dinámicos, utilidades de fecha/monto/estado, recordatorios y notificaciones, navegación de meses, traducciones, cabecera, pantalla de administración, tarjetas, tabla, formulario, contenedor del panel y PWA.

## Estado y pendientes

El estado actual del desarrollo y la lista de pendientes para próximas sesiones están en [`docs/PENDING.md`](docs/PENDING.md).

## Deploy

Automático en GitHub Pages mediante [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml):

- Se dispara con cada `push` a `main`, por `workflow_dispatch` y por cron (lunes y jueves).
- Instala con `npm ci`, construye con `npm run build` y publica `dist/` con `actions/deploy-pages`.
- Requiere los secrets `VITE_SUPABASE_URL` y `VITE_SUPABASE_KEY` en el repositorio.
- En **Settings › Pages** la fuente debe ser **GitHub Actions**.
- El sitio se sirve en `/Bills/` (`base` en `vite.config.js` y `basename` del router).

Si el workflow aparece pausado en la pestaña **Actions**, reactivalo desde el menú «…» del workflow.

## Capturas

**Escritorio**

| Tema oscuro | Tema claro |
| --- | --- |
| ![Panel en tema oscuro](docs/screenshots/dashboard-dark.webp) | ![Panel en tema claro](docs/screenshots/dashboard-light.webp) |

**Móvil**

<img src="docs/screenshots/mobile-dashboard.webp" width="300" alt="Panel en móvil"> <img src="docs/screenshots/mobile-form.webp" width="300" alt="Formulario de pago">

## Estructura

```
src/api/          acceso a datos (PaymentService, AdminService)
src/components/   panel, tabla, tarjetas, formulario, header, UI base
src/context/      sesión (AuthContext) y catálogos (CatalogContext)
src/hooks/        hooks de auth, idioma, tema y catálogos
src/i18n/         traducciones es/en
src/pages/        Home, Dashboard, Admin, SignIn, SignUp, Page404
src/pwa/          registro del service worker y notificaciones de vencimiento
src/templates/    generación de pagos recurrentes desde plantillas
src/utils/        fechas, montos, estados, filtros y catálogos por defecto
supabase/         migraciones SQL (catálogos y plantillas)
docs/             capturas y pendientes (PENDING.md)
public/           manifest.webmanifest, sw.js e íconos de la PWA
design/           sistema de diseño y artboards HTML
odd/              especificaciones y tareas de las features
```
