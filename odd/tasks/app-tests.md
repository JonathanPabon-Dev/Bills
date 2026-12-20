# Bills · tests de la app

Suite de tests automatizados para Bills (el repo no tenía ninguno): reglas de estado/fechas/montos, resumen del período, i18n y comportamiento de los componentes de la UI.
Artefactos: `vite.config.js` (bloque `test`), `src/test/setup.js`, `src/**/*.test.{js,jsx}`.

## Specs

- **S1** — «Construye tests para la app.»

## Tasks

- T1 · S1 · inline · commit: f840598 · vitest 2 + jsdom + Testing Library, `vitest/config`, `src/test/setup.js`, `src/test/render.jsx`, scripts `test` / `test:watch`
- T2 · S1 · inline · commit: 2b29f91 · `src/utils/utils.test.js` (17), `src/api/PaymentService.test.js` (4, `summarizeBills`), `src/i18n/translations.test.js` (3)
- T3 · S1 · inline · commit: 2b29f91 · paridad de claves y placeholders EN/ES
- T4 · S1 · inline · commit: 98ebcfe · `PaymentCard` (10), `PaymentList` (7), `PaymentForm` (7), `PaymentContainer` (7)
- T5 · S1 · inline · commit: — · `npm test` 55/55, `npm run lint` y `npm run build` en verde

## Log

- **L1** — «Construye tests para la app.»
- **E2** (verificación independiente + avisos) — `gentle-ai-verify` verificó S1/T1–T5 y el cambio de entorno: `npm test` 55/55 PASS, `npm run lint` PASS, `npm run build` PASS (base `/Bills/` y alias `@` intactos, solo devDependencies nuevas). Avisos aplicados en este commit: aserciones de los contadores del bento (`Pendientes`/`Vencidas`), fecha esperada del chip «Hoy» calculada antes del click, y redacción ES de etiquetas clave.
- **E1** (evidencia) — `npm test`: 7 archivos, 55 tests, 0 fallos (~6s). `npm run lint` sin errores. `npm run build` ✓ en 3.5s. Cobertura por archivo: `utils` (fechas, quickFilters, paymentStatus), `PaymentService.summarizeBills` (totales, saldo no negativo, vencidas vs pendientes, vacío), i18n (paridad EN/ES y placeholders), `PaymentCard` (nombre/Otro, estados, meta de fechas, barra Parcial, menú ⋮ + Escape, acordeón inerte), `PaymentList` (cards vs tabla, 8 columnas con Estado, totales del pie, paginación y bordes, vacío), `PaymentForm` (campos, Otro, totalPaid con fecha de pago, cancelar, error/guardando, edición), `PaymentContainer` (hero/bento, chips, carga, error + reintento, vacío inicial, alta de pago con recarga).
