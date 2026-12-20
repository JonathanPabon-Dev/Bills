# Bills · rediseño visual (pastel oscuro)

Rediseño de toda la app (móvil y escritorio) a partir de la referencia Dribbble `Task and Project Management Mobile App`.
Estado: **propuesta aprobada con ajuste de color (sin fondos pastel); implementación pendiente en sesión nueva, por etapas.**
Artefactos de diseño: `design/system.md`, `design/system.html`, `design/bills-ui/` (`design.json`, 4 artboards, `PLAN.md`).

## Specs

- **S1** — «Ten en cuenta que el diseño que te voy a pasar es referencia para mejorar TODA la app, no solo las cards.»
- **S2** — «[Image #1] https://dribbble.com/shots/20159263-Task-and-Project-Management-Mobile-App Es una idea bonita que se puede implementar para mejorar nuestra app.»
- **S3** — «Realiza el análisis completo de la app. Diseña la UI adecuada para esta app y prresenta el diseño en un artboardm Muestra el plan de diseño y ejecución a modo de lista paso a paso o por etapas. Yo realizo la revisión de la propuesta y te retroalimento o te voy confirmando el paso a paso.»
- **S4** — «No pintes el fondo de las diferentes card con colores pasteles. Quiero que implementes un solo color para las cards y lo que se puede hacer es que los bordes de las cards sean de los colores pasteles e incluso los chipps de estado si pueden ser del color pastel correspondiente.»
- **S5** — «Realizaremos la implementación en una sesión nueva. Deja todo documentado y en memoria para la siguiente sesión.»
- **S6** — «incluso se puede hacer un analisis para aplicar la mejora UI tambien en web para que luzca más profesional la app.» (la referencia también aplica a escritorio)
- **S7** — «No esperes mi confirmación entre etapas (anula S7 para esta sesión).» · «Commiteá cada unidad de trabajo en la rama feat/bills-redesign.» · «Verificá con build + lint (y los tests que existan) antes de dar cada tarea por hecha.» · «Seguí hasta que las 10 tareas estén cerradas o hasta un bloqueo real; si te bloqueás, seguí con lo demás y reportá solo lo que quedó pendiente y por qué.» · «Verifica que el diseño se cumple y que la app funciona correctamente.»
- **S8** (restricciones vigentes de sesiones previas) — «Los botones de filtrado rápido son para mobile solamente y debe ocultar el boton de filtro»; «el boton de borrar filtro no debe verse en mobile tampoco»; «los chips deben estar en una linea, no aplicar wrap».
- **S9** (restricciones vigentes) — «para las cards, vamos a implementar la misma ideología de los 3 punticks y ahí colocamos las acciones de editar eliminar de forma textual.»; «Usa acordeon y para el caso de los Otro, el nombre asignado én descripcion pasa a ser el nombre de la factura. Creo que será mejor si quitamos el logo ya que no se implementa algo propio sino que muestra la inicial y no más.»
- **S10** (restricciones vigentes) — «Cmbia la palabra vence por un icono de calendario y el texto pagado por un icono de mano con dinero»; «la linea de fecha vence y pago aplica space between y quita el .»; «La flecha no me convence. Deberia estar como centrada y en la siguiente linea a la feha de pago y de vencimiento.»; «el dato de la derecha debe ir alineado a la derecha.»; «los 3 puntos de las cards deben ser en un color muy sutil, que no grite que lo opriman».
- **S11** (restricciones vigentes) — «en el header hay que agrupar las acciones. Pon todo en un menu desplegable que salga del tipico boton de 3 puntos. Cambia los botones por texto y manten el color rojo para el cierre de sesion. Ojo, esto es para mobile»; «Mete el correo en el menu como primer opcion seguido de separador.»
- **S12** (restricciones vigentes) — «implementa cambio de lenguaje EN/ES».

## Tasks

- T1 · S4, S6 · inline · commit: e11366e · tokens `--accent`/`--paid`/`--pending`/`--partial`/`--overdue`/`--status-ink` + variante `accent` en Button
- T2 · S1, S2, S6 · inline · commit: ca8a697 · hero + bento con `PaymentService.getPaymentsSummary(filters)`
- T3 · S1, S2, S8 · inline · commit: 5a7a5f9 · chips píldora (activa menta/ink, inactiva `--card`), una línea con scroll
- T4 · S4, S9, S10 · inline · commit: 7de582d · `PaymentCard.jsx`: borde y chip pastel, monto protagonista, barra en parcial, chevron centrado, ⋮ sutil
- T5 · S1, S4 · inline · commit: 6843275 · estados vacío/carga/error con radios 24px y botones menta
- T6 · S1, S9 · inline · commit: fcf356b · formulario pantalla completa (campos 48px, monto 60px, barra fija)
- T7 · S1, S2 · inline · commit: 8b817b4 · FAB menta 58px en móvil + botón «Agregar pago» en escritorio
- T8 · S6, S8 · inline · commit: 7b51724 · tabla de escritorio: columna Estado, orden y alineación del artboard, acciones ghost
- T9 · S1 · inline · commit: 8e72327 · auth, home y 404 con la piel nueva
- T10 · S5 · inline · commit: b140d45 · verificación en vivo + arreglo de contenedor/overflow

Detalle de cada etapa (archivos, tokens, decisiones abiertas y protocolo de verificación): `design/bills-ui/PLAN.md`.

## Log

- **L1** — «Te voy a pasar una imagen con un diseño para mejorar el que ya tenemos en mobile e incluso se puede hacer un analisis para aplicar la mejora UI tambien en web para que luzca más profesional la app.»
- **L2** — «Ten en cuenta que el diseño que te voy a pasar es referencia para mejorar TODA la app, no solo las cards.»
- **L3** — «[Image #1] https://dribbble.com/shots/20159263-Task-and-Project-Management-Mobile-App Es una idea bonita que se puede implementar para mejorar nuestra app. Realiza el análisis completo de la app. Diseña la UI adecuada para esta app y prresenta el diseño en un artboardm Muestra el plan de diseño y ejecución a modo de lista paso a paso o por etapas. Yo realizo la revisión de la propuesta y te retroalimento o te voy confirmando el paso a paso.»
- **L4** — «Solo voy a decirte un cambio y es con los colores pasteles. No pintes el fondo de las diferentes card con colores pasteles. Quiero que implementes un solo color para las cards y lo que se puede hacer es que los bordes de las cards sean de los colores pasteles e incluso los chipps de estado si pueden ser del color pastel correspondiente. Ajusta las propuestas y espera mi confirmación.»
- **L5** — «Realizaremos la implementación en una sesión nueva. Deja todo documentado y en memoria para la siguiente sesión.»
- **E1** (evidencia) — Sistema sincronizado a `design/system.md` + `design/system.html` (tokens actuales de `src/index.css` y `tailwind.config.js`; sin cambios de código). Artboards escritos en `design/bills-ui/`: `01-mobile-dashboard.html`, `02-mobile-detail.html`, `03-mobile-form.html`, `04-desktop.html` + `design.json` + `PLAN.md`. Medido en vivo sobre los artboards: card con fondo único `rgb(24,32,53)` (oscuro) / `rgb(255,255,255)` (claro) y borde pastel por estado (`paid 214,241,157` · `pending 167,224,241` · `partial 218,200,239` · `overdue 249,185,180`); chip con pastel pleno + tinta `rgb(15,23,41)`; barra de progreso en el pastel del estado; menú de la card a 513–604 px dentro del viewport de 932.
- **D1** (decisiones abiertas) — acento menta en toda la app vs solo móvil; columna Estado (sumar u reemplazar «Fecha de pago»); hero/bento sobre filtro activo o histórico; `--primary` menta vs token `--accent` aparte para no tocar `--ring`.
- **L6** — «Implementá el rediseño completo de odd/tasks/bills-redesign.md: ejecutá T1 a T10 en orden, leyendo el detalle de design/bills-ui/PLAN.md. - No esperes mi confirmación entre etapas (anula S7 para esta sesión). - Commiteá cada unidad de trabajo en la rama feat/bills-redesign. - Verificá con build + lint (y los tests que existan) antes de dar cada tarea por hecha. - Seguí hasta que las 10 tareas estén cerradas o hasta un bloqueo real; si te bloqueás, seguí con lo demás y reportá solo lo que quedó pendiente y por qué. - Verifica que el diseño se cumple y que la app funciona correctamente.»
- **D2** (resueltas por el agente al ejecutar L6) — acento menta con token propio `--accent`/`--accent-foreground` (no toca `--primary` ni `--ring`; los enlaces siguen legibles en claro); la tabla de escritorio **suma** la columna Estado (8 columnas, no se quita «Fecha de pago»); hero/bento usan el **período del filtro activo** vía `PaymentService.getPaymentsSummary(filters)`; el monto del hero es lo que **falta pagar** del período.
- **E2** (evidencia) — `npm run lint` y `npm run build` en verde tras cada tarea. En vivo (navegador embebido, sesión autenticada, iframes de 390 y 1024 en claro y oscuro): hero 40px con «Diciembre 2026 · $3.287.345 · Falta pagar · 11 facturas»; bento de 3 columnas desde `md`; chips píldora (activa `rgb(214,241,157)`/`rgb(15,23,41)`, inactiva `rgb(24,32,53)`, una línea con scroll, ocultos desde `md`); card con fondo único `rgb(24,32,53)` (oscuro) y borde pastel por estado (`214,241,157` pagado · `167,224,241` pendiente · `218,200,239` parcial), chip a −13px, ⋮ sutil, chevron centrado, barra en Parcial; acordeón (`aria-expanded`, `inert`, Escape cierra, una sola abierta); menú de card con «Editar pago» / «Eliminar pago»; FAB 58px de `rgb(214,241,157)` a 20/24px del borde; formulario `position:fixed` 390×932 con campos 48px (monto 60px, radio 14px) y barra de acciones fija; estado vacío por filtro con radio 24px; a 1024: encabezados `Factura/Vencimiento/Fecha de pago` a la izquierda, `Monto/Total pagado` a la derecha, `Estado` en píldora, panel radio 16px, sin overflow horizontal (`scrollWidth 1008 ≤ clientWidth 1008`); Home, SignIn y 404 revisados con capturas a 390 y 1024. Sin datos de prueba creados en Supabase.
