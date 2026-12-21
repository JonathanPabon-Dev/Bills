# Bills · Design system (synced from source)

Sources read: `src/index.css`, `tailwind.config.js`, `src/components/ui/button-variants.js`, `src/components/ui/table.jsx`, `src/components/PaymentList.jsx`, `src/components/PaymentCard.jsx`, `src/components/PaymentContainer.jsx`, `src/components/PaymentForm.jsx`, `src/components/FilterModal.jsx`, `src/components/Header.jsx`, `src/pages/Dashboard.jsx`, `src/pages/SignIn.jsx`, `src/pages/SignUp.jsx`, `src/pages/Home.jsx`, `src/pages/Page404.jsx`.

This file records only values found in the sources. A proposed redesign is not part of the system until it ships.

## Colors · light (`src/index.css` `:root`, mapped in `tailwind.config.js`)

| Token | Value | Usage |
| --- | --- | --- |
| `--background` | `220 20% 97%` | page canvas |
| `--foreground` | `222 47% 11%` | body ink |
| `--card` | `0 0% 100%` | card / panel / card tile surface |
| `--card-foreground` | `222 47% 11%` | ink on card |
| `--muted` | `220 14% 93%` | subtle surfaces, paid panel, progress track, table header |
| `--muted-foreground` | `220 9% 42%` | secondary text, labels |
| `--border` | `220 13% 88%` | hairlines, panel and menu borders |
| `--input` | `220 13% 85%` | field borders |
| `--field` | `0 0% 100%` | input background |
| `--ring` | `222 65% 45%` | focus ring (unchanged by the pastel redesign) |
| `--primary` | `222 65% 45%` | links, default button variant |
| `--primary-foreground` | `0 0% 100%` | ink on primary |
| `--success` | `152 55% 32%` | confirm dialogs |
| `--success-foreground` | `0 0% 100%` | ink on success |
| `--danger` | `0 65% 47%` | destructive actions, errors |
| `--danger-foreground` | `0 0% 100%` | ink on danger |
| `--accent` | `79 75% 78%` | mint action color: FAB, accent button, active chip, progress fill |
| `--accent-foreground` | `222 47% 11%` | ink on accent |
| `--paid` | `79 75% 78%` | paid status surface |
| `--pending` | `194 72% 80%` | pending status surface |
| `--partial` | `268 55% 86%` | partial status surface |
| `--overdue` | `5 85% 84%` | overdue status surface |
| `--status-ink` | `222 47% 11%` | dark ink on any pastel surface |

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
| `--primary` | `219 90% 70%` | links, default button variant |
| `--primary-foreground` | `222 47% 11%` | ink on primary |
| `--success` | `152 50% 45%` | confirm dialogs |
| `--success-foreground` | `152 60% 8%` | ink on success |
| `--danger` | `0 70% 62%` | destructive actions, errors |
| `--danger-foreground` | `0 60% 8%` | ink on danger |
| `--accent` | `79 75% 78%` | mint action color |
| `--accent-foreground` | `222 47% 11%` | ink on accent |
| `--paid` | `79 75% 78%` | paid status surface |
| `--pending` | `194 72% 80%` | pending status surface |
| `--partial` | `268 55% 86%` | partial status surface |
| `--overdue` | `5 85% 84%` | overdue status surface |
| `--status-ink` | `222 47% 11%` | dark ink on any pastel surface (identical in both themes) |

## Typography (`tailwind.config.js` `theme.extend.fontFamily`)

Family stack: `Inter`, `ui-sans-serif`, `system-ui`, `-apple-system`, `Segoe UI`, `Roboto`, `Helvetica Neue`, `Arial`, `sans-serif`. No font file is loaded by the app.

| Step | Class | Size | Usage |
| --- | --- | --- | --- |
| 1 | `text-xs` | 12px | table headers, status chip, tile labels, form hint |
| 2 | `text-[13px]` | 13px | card meta row, form labels, hero kicker |
| 3 | `text-sm` | 14px | menu items, buttons, pagination, labels |
| 4 | `text-[15px]` | 15px | form fields, auth fields, form action buttons |
| 5 | `text-base` | 16px | bill name in the card, list head, dialog title |
| 6 | `text-xl` / `md:text-3xl` | 20px / 30px | dashboard section heading |
| 7 | `text-[22px]` / `md:text-2xl` | 22px / 24px | paid tile value |
| 8 | `text-[26px]` | 26px | card amount, pending/overdue tile count, form amount |
| 9 | `md:text-[28px]` | 28px | pending/overdue tile count on desktop |
| 10 | `text-[40px]` | 40px | mobile hero amount |
| 11 | `text-5xl` | 48px | Home / 404 display |

Weights used: `font-medium` (500), `font-semibold` (600), `font-bold` (700). Display headings use `tracking-tight`; headings use `text-balance`; money uses `tabular-nums`; no uppercase headings.

## Spacing

Tailwind 4px base scale. Values used in source: 1 (4) · 1.5 (6) · 2 (8) · 2.5 (10) · 3 (12) · 3.5 (14) · 4 (16) · 5 (20) · 6 (24) · 7 (28) · 8 (32) · 10 (40) · 12 (48). Page padding `px-4`; card padding `p-4`; grid gap `gap-[18px]` between mobile cards; bento `gap-2.5` mobile / `md:gap-3`.

## Radius

| Class | Value | Usage |
| --- | --- | --- |
| `rounded-md` | 6px | legacy FilterModal fields and dialog |
| `rounded-xl` | 12px | menus, paid panel inside the card, dialog |
| `rounded-[14px]` | 14px | form and auth fields |
| `rounded-2xl` | 16px | mobile cards, desktop table panel, bento tiles, form panel and action buttons, auth card, empty/error states |
| `rounded-[20px]` | 20px | desktop bento tiles |
| `rounded-full` | 9999px | status chips, quick-filter chips, progress bars, FAB, header icon buttons |

## Shadows

| Class | Usage |
| --- | --- |
| `shadow-lg` | overlays only: Header dropdown, card actions menu, FAB (`shadow-black/30`) |
| none | cards, tiles, table, forms, fields use `border` instead |

## Motion

| Behavior | Value | Source |
| --- | --- | --- |
| Hover / color changes | `transition-colors` | `button-variants.js`, `table.jsx`, `PaymentContainer.jsx` |
| Accordion expand | `grid-template-rows` + `opacity`, 200ms `ease-out` | `PaymentCard.jsx` |
| Chevron rotate | `transition-transform`, 200ms | `PaymentCard.jsx` |
| Skeleton | `animate-pulse`, `motion-reduce:animate-none` | `PaymentContainer.jsx` |
| Reduced motion | all animations/transitions forced to 0.01ms | `index.css` |

## Component rules

- **Button** (`src/components/ui/button-variants.js`): variants `primary`, `accent` (`rounded-full bg-accent font-semibold text-accent-foreground hover:bg-accent/85`), `success`, `danger`, `outline`, `ghost`, `muted`, `link`; sizes `sm` (h-9, md:h-8, px-3), `md` (h-10, px-4), `lg` (h-11, px-5), `icon` (size-10, md:size-9), `iconSm` (size-9, md:size-8). Focus `focus-visible:ring-2 ring-ring ring-offset-2`, disabled `opacity-50`.
- **Field** (`PaymentForm.jsx`, auth pages): label `block text-[13px] font-medium text-muted-foreground`; control `mt-1.5 h-12 w-full rounded-[14px] border border-input bg-field px-3.5 text-[15px] font-medium focus-visible:ring-2 focus-visible:ring-ring`. Amount field `h-[60px] text-[26px] font-semibold tracking-tight tabular-nums`. Legacy `FilterModal` fields still use `rounded-md` + `py-2`.
- **Hero and bento** (`PaymentContainer.jsx`): mobile hero kicker `text-[13px] text-muted-foreground`, amount `text-[40px] font-semibold leading-none tracking-tight tabular-nums`, sub `text-[13px] text-muted-foreground`. Bento of four tiles `grid grid-cols-2 gap-2.5 md:grid-cols-[1.35fr_0.7fr_0.7fr_1.45fr] md:gap-3`; tiles `rounded-2xl border-[1.5px] bg-card p-4 md:h-[140px] md:rounded-[20px] md:px-[18px]`; tile border and label chip use the status pastel (`border-paid/bg-paid`, `border-pending/bg-pending`, `border-overdue/bg-overdue`); label chip `inline-flex h-6 items-center rounded-full px-2.5 text-xs font-semibold text-status-ink`; the paid tile (`col-span-2 md:col-span-1`) keeps the paid value and shows the period total right-aligned at `text-[11px] font-medium text-muted-foreground tabular-nums` above the progress bar, with progress `h-1.5 flex-1 rounded-full bg-muted` + `bg-paid` fill and note `text-xs font-semibold text-muted-foreground`; the first three tiles are `<button type="button">` filters (default none selected, `aria-pressed`): selected tile takes the status pastel as background (`bg-paid`/`bg-pending`/`bg-overdue`) with the same border, inverted label chip (`bg-status-ink` + `text-paid`/`text-pending`/`text-overdue`), status-ink text and, on the paid tile, a `bg-status-ink` progress fill over `bg-status-ink/20`; unselected tiles stay `bg-card`; the fourth tile (`col-span-2 md:col-span-1`) is «Métodos de pago»: neutral label `bg-muted text-muted-foreground`, pie `size-14 md:size-[68px] rounded-full` painted with `conic-gradient` over the pastel tokens and a legend `text-[13px]` with colour swatch, method name and right-aligned `font-semibold tabular-nums` percent (percentages by amount, largest-remainder rounding to 100, 0% methods omitted), or `Sin datos` when empty.
- **Period chip and picker** (`PaymentContainer.jsx`, `PeriodPicker.jsx`): the shown period is a chip-style button `inline-flex h-10 shrink-0 items-center whitespace-nowrap rounded-full bg-card px-4 text-sm font-medium text-foreground hover:bg-muted`, flanked by `‹`/`›` `iconSm` ghost arrows only when a calendar month is selected; it opens an accessible `role="dialog"` `w-[280px] rounded-2xl border border-border bg-card p-3 shadow-lg` with year `‹ year ›` controls, a 3×4 month grid (active month `bg-accent font-semibold text-accent-foreground`) and an «Todos los períodos» action. Quick-filter chips and the desktop Filters popover were removed; filtering is by period and by status cards. The records container (skeleton/error/empty/list) sits in a `mt-4 md:mt-5` wrapper so it separates from the bento/reminders block above.
- **Payment card, mobile** (`PaymentCard.jsx`): `relative rounded-2xl border-[1.5px] bg-card p-4` with the status border; status chip `absolute -top-[13px] left-4 inline-flex h-6 items-center rounded-full px-2.5 text-xs font-semibold tracking-wide` in the status pastel with `text-status-ink`; name `text-base font-semibold`; amount `text-[26px] font-bold leading-tight tracking-tight tabular-nums`; meta row `text-[13px] font-medium text-muted-foreground` with `faCalendarDays` (due) and `faHandHoldingDollar` (paid), `justify-between`, no middle dot; partial progress `h-1.5 rounded-full bg-muted` with the status pastel fill; chevron centered in its own row `text-muted-foreground/70`; ⋮ trigger `iconSm` ghost `text-muted-foreground/60` outside the summary button; card menu `w-44 rounded-xl border-border bg-card shadow-lg` with textual items (`text-danger` for delete); details panel with `inert` + `grid-rows-[0fr]` when closed, `rounded-xl bg-muted` paid panel.
- **Table (desktop)** (`PaymentList.jsx`, `ui/table.jsx`): panel `rounded-2xl border border-border bg-card`, hidden below `md`; header cell `h-11 px-4 text-xs font-medium text-muted-foreground`, body cell `px-4 py-3 text-sm`; 8 columns — bill, deadline, payment date, amount (right), total paid (right), method, status, actions (right); status pill in the row `inline-flex h-[26px] items-center rounded-full px-2.5 text-xs font-semibold` in the status pastel; row actions `variant="ghost" size="iconSm" text-muted-foreground/75`; no `tfoot` (period totals live in the bento); pagination `text-sm` with `iconSm` outline buttons.
- **FAB** (`PaymentContainer.jsx`): mobile only, `fixed bottom-6 right-5 z-20 inline-flex size-[58px] items-center justify-center rounded-full bg-accent text-accent-foreground shadow-lg shadow-black/30 md:hidden`; the desktop header keeps the accent text button `variant="accent" size="sm" className="h-10 px-4 text-sm"`.
- **Payment form** (`PaymentForm.jsx`): mobile full screen `fixed inset-0 z-30 overflow-y-auto bg-background`; from `md` a centered card `md:static md:mx-auto md:my-6 md:max-w-xl md:rounded-2xl md:border md:border-border md:bg-card`; top bar (mobile) with back button and title; action bar `fixed inset-x-0 bottom-0 grid grid-cols-[1fr_1.4fr] gap-3 border-t border-border bg-background px-4 pb-5 pt-3` (static from `md`), buttons `h-[52px] rounded-2xl text-[15px]` (outline cancel / accent save).
- **Header** (`Header.jsx`): bar `mx-auto flex w-full max-w-[1180px] items-center justify-between gap-3 px-4 py-3 border-b border-border bg-card`; desktop shows only the account button `hidden h-[38px] items-center gap-2 rounded-full px-3 text-sm text-muted-foreground hover:bg-muted md:inline-flex` with the email and a rotating chevron; mobile shows the ghost 3-dot icon button; both open the same `w-52 rounded-xl border border-border bg-card py-1 shadow-lg` menu with «Administración», two non-clickable rows each holding a `role="switch"` button (the click target is the switch itself, not the row) and the red sign-out item: theme switch (52×28 px track, 22 px thumb, sun/moon icon, `bg-accent` when dark) and language switch (68×28 px track with ES/EN labels and 30×22 px accent thumb); toggling a switch keeps the menu open (mobile adds the email row + separator above them); Escape closes it and returns focus to the trigger.
- **Page shell** (`Dashboard.jsx`): `mx-auto w-full max-w-[1180px] px-4`.
