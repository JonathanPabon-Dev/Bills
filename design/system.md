# Bills · Design system (synced from source)

Sources read: `src/index.css`, `tailwind.config.js`, `src/components/ui/button-variants.js`, `src/components/PaymentList.jsx`, `src/components/PaymentContainer.jsx`, `src/components/FilterModal.jsx`, `src/components/Header.jsx`, `src/components/PaymentForm.jsx`, `src/pages/SignIn.jsx`, `src/pages/SignUp.jsx`, `src/pages/Home.jsx`, `src/pages/Page404.jsx`.

This file records only values found in the sources. A proposed redesign is not part of the system until it ships.

## Colors · light (`src/index.css` `:root`, mapped in `tailwind.config.js`)

| Token | Value | Usage |
| --- | --- | --- |
| `--background` | `220 20% 97%` | page canvas |
| `--foreground` | `222 47% 11%` | body ink |
| `--card` | `0 0% 100%` | card / panel surface |
| `--card-foreground` | `222 47% 11%` | ink on card |
| `--muted` | `220 14% 93%` | subtle surfaces, paid panel, table header tint |
| `--muted-foreground` | `220 9% 42%` | secondary text, labels |
| `--border` | `220 13% 88%` | hairlines, card and table borders |
| `--input` | `220 13% 85%` | field borders |
| `--field` | `0 0% 100%` | input background |
| `--ring` | `222 65% 45%` | focus ring |
| `--primary` | `222 65% 45%` | primary action, active chip, links |
| `--primary-foreground` | `0 0% 100%` | ink on primary |
| `--success` | `152 55% 32%` | paid state, confirm |
| `--success-foreground` | `0 0% 100%` | ink on success |
| `--danger` | `0 65% 47%` | destructive, overdue |
| `--danger-foreground` | `0 0% 100%` | ink on danger |

## Colors · dark (`src/index.css` `.dark`, `darkMode: "class"` in `tailwind.config.js`, class set by the inline script in `index.html`)

| Token | Value | Usage |
| --- | --- | --- |
| `--background` | `222 47% 11%` | page canvas |
| `--foreground` | `210 40% 96%` | body ink |
| `--card` | `222 38% 15%` | elevated surface |
| `--card-foreground` | `210 40% 96%` | ink on card |
| `--muted` | `220 25% 20%` | subtle surfaces |
| `--muted-foreground` | `218 16% 68%` | secondary text |
| `--border` | `219 22% 24%` | hairlines |
| `--input` | `219 22% 28%` | field borders |
| `--field` | `222 34% 18%` | input background |
| `--ring` | `219 90% 70%` | focus ring |
| `--primary` | `219 90% 70%` | primary action |
| `--primary-foreground` | `222 47% 11%` | ink on primary |
| `--success` | `152 50% 45%` | paid state |
| `--success-foreground` | `152 60% 8%` | ink on success |
| `--danger` | `0 70% 62%` | destructive, overdue |
| `--danger-foreground` | `0 60% 8%` | ink on danger |

## Typography (`tailwind.config.js` `theme.extend.fontFamily`)

Family stack: `Inter`, `ui-sans-serif`, `system-ui`, `-apple-system`, `Segoe UI`, `Roboto`, `Helvetica Neue`, `Arial`, `sans-serif`. No font file is loaded by the app.

| Step | Class | Size | Usage |
| --- | --- | --- | --- |
| 1 | `text-xs` | 12px | table headers, chips/labels, counters |
| 2 | `text-sm` | 14px | meta lines, form labels, menu items, buttons |
| 3 | `text-base` | 16px | card titles, body |
| 4 | `text-lg` | 18px | theme glyph |
| 5 | `text-xl` | 20px | page titles, dialog title |
| 6 | `text-3xl` | 30px | card amount, section headline |
| 7 | `text-5xl` | 48px | Home / 404 display |

Weights used: `font-medium` (500), `font-semibold` (600), `font-bold` (700). Display headings use `tracking-tight`; headings use `text-balance`; money uses `tabular-nums`; no uppercase headings.

## Spacing

Tailwind 4px base scale. Values used in source: 1 (4) · 1.5 (6) · 2 (8) · 2.5 (10) · 3 (12) · 4 (16) · 5 (20) · 6 (24) · 7 (28) · 8 (32) · 10 (40) · 12 (48). Page padding `px-4`; card padding `p-4` / `p-5` / `p-6`.

## Radius

| Class | Value | Usage |
| --- | --- | --- |
| `rounded-md` | 6px | buttons, inputs, menus, chips |
| `rounded-xl` | 12px | cards, dialog, auth card, empty states, table wrapper |
| `rounded-full` | 9999px | status pill |

## Shadows

| Class | Usage |
| --- | --- |
| `shadow-lg` | overlays only: FilterModal dialog, Header dropdown menu, card actions menu |
| none | cards, table, forms, chips use `border` instead |

## Motion

| Behavior | Value | Source |
| --- | --- | --- |
| Hover / color changes | `transition-colors` | `button-variants.js`, `table.jsx` |
| Accordion expand | `grid-template-rows` + `opacity`, 200ms `ease-out` | `PaymentList.jsx` |
| Chevron rotate | `transition-transform`, 200ms | `PaymentList.jsx` |
| Skeleton | `animate-pulse`, `motion-reduce:animate-none` | `PaymentContainer.jsx` |
| Reduced motion | all animations/transitions forced to 0.01ms | `index.css` |

## Component rules

- **Button** (`src/components/ui/button-variants.js`): variants `primary`, `success`, `danger`, `outline`, `ghost`, `muted`, `link`; sizes `sm` (h-9, md:h-8, px-3), `md` (h-10, px-4), `lg` (h-11, px-5), `icon` (size-10, md:size-9), `iconSm` (size-9, md:size-8). Focus `focus-visible:ring-2 ring-ring ring-offset-2`, disabled `opacity-50`.
- **Field** (`PaymentForm.jsx`, `FilterModal.jsx`, auth pages): label `block text-sm font-medium`; control `mt-1 w-full rounded-md border border-input bg-field px-3 py-2 focus-visible:ring-2 focus-visible:ring-ring`.
- **Quick-filter chip** (`PaymentContainer.jsx`): `inline-flex min-h-9 items-center rounded-md border px-3 text-sm font-medium`; active `border-primary bg-primary text-primary-foreground`; inactive `border-border bg-card text-foreground`; row `flex-nowrap overflow-x-auto` hidden from `md`.
- **Payment card, mobile** (`PaymentList.jsx`): `rounded-xl border border-border bg-card`; summary is a `button` with `aria-expanded`/`aria-controls`; title `text-base font-semibold`; status pill `rounded-full px-2.5 py-1 text-xs`; amount `text-3xl font-bold tracking-tight tabular-nums`; meta row `text-sm text-muted-foreground` with `faCalendarDays` / `faHandHoldingDollar` and `sr-only` labels; chevron centered on its own row; actions `⋮` button `ghost iconSm text-muted-foreground/60`; detail `dl` with `dt text-muted-foreground` / `dd font-medium`.
- **Table, desktop** (`PaymentList.jsx`, `ui/table.jsx`): wrapper `rounded-xl border border-border bg-card overflow-auto`; `thead` `border-b`; `th h-11 px-4 text-xs font-medium text-muted-foreground`; `td px-4 py-3 text-sm`; rows `border-b last:border-0 hover:bg-muted/40`; numeric cells `text-right tabular-nums`; `tfoot` `border-t bg-muted/30 font-semibold`, `aria-live="polite"`.
- **Dialog** (`FilterModal.jsx`): `role="dialog"` `aria-modal` `aria-labelledby`; panel `w-full max-w-md rounded-xl border border-border bg-card p-5 shadow-lg`; backdrop `bg-slate-950/70 p-4`; focus moves to the first field, Tab traps, Escape and backdrop close, focus returns to the trigger.
- **Dropdown menu** (`Header.jsx`, `PaymentList.jsx`): `role="menu"`; panel `rounded-md border border-border bg-card py-1 shadow-lg`; item `flex w-full px-3 py-2.5 text-left text-sm hover:bg-muted`; destructive item `text-danger hover:bg-danger/10`; closes on Escape, outside click and item activation.
- **Empty / error states** (`PaymentContainer.jsx`): dashed `rounded-xl border border-border` block, `text-base font-medium` title, `text-sm text-muted-foreground` body, one `Button` action; error block uses `role="alert"` + Retry; skeleton uses `role="status"` + `sr-only` label.
