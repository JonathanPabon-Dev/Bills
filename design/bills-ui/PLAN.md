# Bills · rediseño «pastel oscuro» · propuesta y plan de implementación

Estado: **propuesta lista, implementación pendiente** (se hará en una sesión nueva, por etapas y con confirmación del usuario).

Referencia visual: https://dribbble.com/shots/20159263-Task-and-Project-Management-Mobile-App

Artboards (canvas: `gentle_design action=open slug=bills-ui`):

| Archivo | Contenido | Tamaño |
| --- | --- | --- |
| `design/system.html` + `design/system.md` | Sistema actual sincronizado (tokens, tipo, radio, sombra, movimiento, componentes) | 1440 |
| `design/bills-ui/01-mobile-dashboard.html` | Hero + bento + chips + lista de cards + FAB | 430×932 |
| `design/bills-ui/02-mobile-detail.html` | Card expandida (acordeón) + menú ⋮ de la card | 430×932 |
| `design/bills-ui/03-mobile-form.html` | Formulario «Nuevo pago» a pantalla completa | 430×932 |
| `design/bills-ui/04-desktop.html` | Escritorio (tema claro): bento, chips, tabla con Estado | 1440×900 |

---

## 1. Análisis (por qué el rediseño)

App: gestor personal de facturas (React 18 + Vite + Tailwind 3.4 + Supabase). Pantallas: Home, SignIn, SignUp, Dashboard (lista + form + filtros) y 404. Ya tiene i18n ES/EN, tema claro/oscuro, tokens HSL, acordeón en móvil, estados de carga/error/vacío y a11y cuidada (labels, diálogo con focus trap, menús con Escape/Escape afuera).

Brechas frente a «profesional, minimalista, que venda»:

1. Entrás y la app **no resume el mes** (no responde cuánto falta pagar ni cuánto se pagó).
2. El **color no comunica estado**: todo neutro; el estado se deduce de «Total pagado».
3. **Jerarquía plana** en la card: nombre, monto, fechas y estado compiten.
4. La acción principal (**agregar pago**) está arriba a la derecha, fuera de la zona del pulgar.
5. El **formulario vive dentro de la lista** (reemplaza la tabla) en vez de ser pantalla propia.
6. Marca muy liviana (logo azul suelto) y sin sistema visual propio.
7. Escritorio: la tabla no tiene columna de estado.

## 2. Dirección visual

- **Canvas azul noche** (ya es `--background` del dark) con **superficie única de card** (`--card`) en ambos temas.
- **Estado = borde pastel + chip pastel** (decisión del usuario: *no* se pinta el fondo de las cards):
  - menta → Pagado · celeste → Pendiente · lavanda → Parcial · coral → Vencido
  - el chip usa el pastel pleno con tinta oscura `--status-ink` (no depende solo del color).
- **Hero** centrado con el monto del período («Enero 2027 · $1.395.500 · Falta pagar · 6 facturas»).
- **Bento** de 3 piezas: grande «Pagado» con barra de %, y dos chicas «Pendientes», «Vencidas». Tiles con superficie de card, borde pastel y chip pastel de etiqueta.
- **Chips píldora** (`rounded-full`): activo menta con tinta oscura; inactivo superficie `--card`.
- **Card de factura**: chip de estado superpuesto al borde superior, nombre 16 semibold, monto 26 bold `tabular-nums`, línea de fechas con iconos (`faCalendarDays` / `faHandHoldingDollar`) separadas con `justify-between` y sin punto medio, barra de progreso en Parcial, **chevron centrado en su propia fila**, **⋮ sutil** (`text-muted-foreground/60`) arriba a la derecha; al tocar se expande el detalle (acordeón, un solo abierto, Escape cierra).
- **FAB** menta abajo a la derecha para «Agregar pago» (se retira el `+` del encabezado en móvil).
- **Formulario «Nuevo pago»** a pantalla completa: campos 48px, monto protagónico 60px, barra fija de acciones (Cancelar / **Guardar** menta).
- **Escritorio (tema claro)**: bento + chips + botón menta, tabla rules-only con columna **Estado** en píldora pastel, acciones sutiles, totales y paginación.
- **No se copia de la referencia**: avatares, bottom-nav de 4 tabs (no hay 4 destinos), timeline por horas, tarjetas de «prioridad».

## 3. Tokens nuevos que propone el diseño

Añadir a `src/index.css` (mismos valores en claro y oscuro, van sobre `--card`):

```css
--paid: 79 75% 78%;       /* hoy #D6F19D en el artboard */
--pending: 194 72% 80%;   /* #A7E0F1 */
--partial: 268 55% 86%;   /* #DAC8EF */
--overdue: 5 85% 84%;     /* #F9B9B4 */
--status-ink: 222 47% 11%; /* tinta oscura sobre pastel */
```

Y en `tailwind.config.js` `theme.extend.colors`: `paid`, `pending`, `partial`, `overdue`, `status: { ink }`.

Además (propuesta, a confirmar):
- **Acento menta** como color de acción: FAB, botón primario (Guardar / Nuevo pago), chip activo, fill de la barra de progreso. Reemplaza al índigo (`--primary`) en la UI; el **anillo de foco (`--ring`) se mantiene** (menta sobre blanco no llega a 3:1 en tema claro).
- **Radio 24px** para cards de estado y tiles del bento (escala propuesta: 6 controles, 12 superficies, 24 estado, full píldoras).
- **Campos de formulario**: radio 14px y alto 48px (móvil).

## 4. Datos que necesita el rediseño

El estado ya se deriva en `PaymentList.jsx`: pagado (`totalPaid >= amount`), parcial (`totalPaid > 0` y no pagado), vencido (`paymentDeadline < hoy` y no pagado), pendiente (resto).

El **hero y el bento** necesitan totales del **conjunto filtrado completo**, no solo de la página cargada (hoy los totales de `PaymentList` suman solo la página visible). Requiere agregación en `PaymentService` (p. ej. `select` con `sum(amount)` / `sum(totalPaid)` o traer todos los ids filtrados) o calcularlos en cliente sobre el set filtrado. Decisión recomendada: totales del **período del filtro activo** (que coincide con la lista de abajo).

## 5. Restricciones vigentes que el rediseño NO debe romper

- Chips de filtrado rápido **solo móvil**; botón «Filtros» oculto en móvil y visible desde `md`; botón «Limpiar filtros» también solo desde `md`.
- Chips en **una sola línea** (sin wrap), scroll horizontal interno, sin scrollbar visible.
- En móvil la lista son **cards** (no tabla) y la tabla aparece desde `md`.
- Card: **⋮ arriba a la derecha** (color sutil) con acciones **de texto** «Editar pago» / «Eliminar pago» (rojo); el ⋮ no se anida dentro del botón-resumen.
- Card: **acordeón** (una sola abierta), `aria-expanded`/`aria-controls`, Escape cierra, `inert` + altura 0 cerrada.
- «Otro»: el campo `description` es el **nombre de la factura** (etiqueta «Nombre de la factura» / «Bill name»).
- Sin monograma/inicial en la card.
- Fechas: iconos de calendario (vence) y de mano con dinero (pagado), `justify-between`, sin `·`, dato derecho alineado a la derecha, chevron centrado en fila propia debajo.
- Header móvil: menú de **3 puntos** con **correo primero + separador**, luego tema, idioma y «Cerrar sesión» en rojo; en escritorio se mantienen los botones de icono.
- i18n ES/EN con `t()`; montos y fechas por `locale`; `<html lang>` sincronizado.
- Estados vacío (primero vs sin resultados), carga (skeleton con `role=status`) y error con reintento (`role=alert`).
- Filtro inicial: `initialFilters.deadlineSince = defaultDate()` (día 1 del mes) se aplica siempre y «Limpiar filtros» queda oculto porque compara contra ese mismo valor. **Es comportamiento intencional del usuario, no un bug.**

## 6. Plan de implementación (10 etapas, en orden)

| # | Etapa | Archivos | Detalle |
| --- | --- | --- | --- |
| 1 | **Tokens** | `src/index.css`, `tailwind.config.js` | superficies pastel, `--status-ink`, acento menta, radio 24; contraste claro/oscuro |
| 2 | **Hero y bento** | `src/components/PaymentContainer.jsx`, `src/api/PaymentService.js`, `src/i18n/translations.js` | «Falta pagar» + Pagado/Pendientes/Vencidas con totales reales del filtro; claves i18n nuevas |
| 3 | **Chips píldora** | `src/components/PaymentContainer.jsx` | activo menta/ink, inactivo `--card`; una línea con scroll |
| 4 | **Card de factura** | `src/components/PaymentList.jsx` | borde y chip pastel por estado, monto protagonista, barra de progreso en parcial, chevron centrado, ⋮ sutil |
| 5 | **Estados y menú** | `src/components/PaymentList.jsx`, `PaymentContainer.jsx` | vacío/carga/error con la piel nueva; menú oscuro sobre la card |
| 6 | **Formulario «Nuevo pago»** | `src/components/PaymentForm.jsx`, `PaymentContainer.jsx` | pantalla completa, campos 48px, monto grande, barra fija Cancelar/Guardar menta |
| 7 | **FAB** | `src/components/PaymentContainer.jsx` | «Agregar pago» al pulgar en móvil; retirar `+` del encabezado en móvil |
| 8 | **Escritorio** | `src/components/PaymentList.jsx`, `PaymentContainer.jsx` | bento, columna Estado, chips y botón menta; tabla rules-only |
| 9 | **Auth, Home y 404** | `src/pages/{SignIn,SignUp,Home,Page404}.jsx` | misma piel: fondo, menta, radios |
| 10 | **Verificación final** | — | 390 y 1024, claro y oscuro, foco, teclado, lint + build |

## 7. Decisiones abiertas (confirmar antes de implementar)

1. ¿El acento menta reemplaza al índigo en **toda** la app (incluido `--primary` de escritorio y auth) o se limita a móvil?
2. En la tabla de escritorio, ¿se **suma** la columna Estado (queda de 8 columnas) o **reemplaza** a «Fecha de pago»?
3. ¿El hero/bento usa el **período del filtro activo** (recomendado) o el total histórico?
4. ¿Se agrega el acento menta a `--primary` o se crea un token `--accent` separado para no tocar el anillo de foco?

## 8. Cómo verificar (protocolo de esta máquina)

- Debe existir `.env.local` (no se puede leer por política; las credenciales se pasaron al navegador con un endpoint local levantado con `node --env-file=.env.local`). No commitear nada de eso.
- `npm ci` si falta `node_modules`; dev server: `npm run dev -- --port 5199 --strictPort` (queda en http://localhost:5199/Bills/).
- **Reiniciar el dev server** después de tocar `tailwind.config.js` o tras muchas ediciones HMR (puede quedar el grafo de módulos stale y la página en blanco).
- Verificación en vivo con el navegador embebido midiendo `getBoundingClientRect()` y `getComputedStyle()`; el navegador embebido tiene `document.hasFocus() === false`, así que `:focus-visible` **no** se puede verificar ahí (revisar el CSS compilado).
- Estados de prueba: parchear `getPayments`/`createPayment` desde el navegador (como se hizo antes) para forzar carga, error y vacío; **no** dejar datos de prueba en Supabase.
- Al terminar cada etapa: `npm run lint` y `npm run build`; capturas 390 y 1024 en claro y oscuro.

## 9. Estado del código al cerrar la propuesta

Sin cambios de código de app en esta fase. Último estado implementado (sesiones previas): sistema de tokens claro/oscuro, tipografía Inter, botones `Button` con variantes, campos con tokens, chips, card acordeón con ⋮ y menú de acciones, header con menú de 3 puntos en móvil, i18n ES/EN, FAB pendiente, formulario inline, tabla en escritorio, estados de carga/error/vacío.
