# Bills

Gestor personal de facturas y pagos. Registrás cada factura con su vencimiento, cargás lo que vas pagando y ves el estado del mes en un solo lugar.

**App:** https://jonathanpabon-dev.github.io/Bills/

![Reporte de pagos](docs/screenshots/landing.webp)

## Funcionalidades

- **Panel del período:** total del mes, monto pagado con barra de avance y porcentaje, pendientes, vencidas y torta de métodos de pago.
- **Navegación por mes:** botones a los lados del período mostrado para ir al mes anterior o siguiente.
- **Marcar como pagado:** acción de un clic en la tabla y en el menú de la tarjeta móvil para saldar un pago pendiente o parcial; se oculta en los pagados y, si la factura no tiene medio de pago, lo solicita antes de confirmar.
- **Estados derivados:** pagado, parcial, vencido y pendiente, calculados a partir del vencimiento y lo pagado.
- **Recordatorios de vencimiento:** avisos en el panel para facturas que vencen hoy, mañana o en 2 días (excluye pagadas), y campana opcional para notificaciones del navegador mientras la app está abierta, con deduplicación diaria.
- **Filtros rápidos:** vencidas, hoy, este mes, próximos 30 días y todas.
- **Listado:** tabla con paginación en escritorio y tarjetas expandibles en móvil, con edición y eliminación por registro.
- **Formulario de pago:** factura (con opción «Otro»), monto, vencimiento, medio de pago, fecha de pago y total pagado parcial.
- **Cuenta:** registro e inicio de sesión con Supabase Auth; recuperación de contraseña por correo; rutas privadas protegidas.
- **Preferencias:** español/inglés y tema claro/oscuro.
- **Estados de UI:** esqueleto de carga, error con reintento y estados vacíos.
- **Instalable (PWA):** manifest con íconos 192/512 y maskable, y service worker que registra `sw.js` bajo el base de la app; cachea los assets con hash de Vite para arranques más rápidos (los datos de Supabase siguen requiriendo conexión).

## Stack

React 18 · Vite 5 · Tailwind CSS 3 · react-router-dom 6 · Supabase (Auth + Postgres) · SweetAlert2 · react-toastify · Font Awesome

## Puesta en marcha

Requiere Node 20 o superior.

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

Una sola tabla, `bills`, en Supabase:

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

## Tests

`npm test` corre Vitest con Testing Library sobre jsdom: 15 archivos y 137 pruebas que cubren servicio de datos, utilidades de fecha/monto/estado, recordatorios y notificaciones, navegación de meses, traducciones, cabecera, tarjetas, tabla, formulario, contenedor del panel y PWA.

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
src/api/          acceso a datos (PaymentService)
src/components/   panel, tabla, tarjetas, formulario, header, UI base
src/context/      sesión (AuthContext)
src/i18n/         traducciones es/en
src/pages/        Home, Dashboard, SignIn, SignUp, Page404
src/pwa/          registro del service worker y notificaciones de vencimiento
src/utils/        fechas, montos, estados y filtros
public/           manifest.webmanifest, sw.js e íconos de la PWA
design/           sistema de diseño y artboards HTML
odd/              especificaciones y tareas de las features
```
