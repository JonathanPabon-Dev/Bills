export const billNameList = [
  { value: "Agua", name: "Agua" },
  { value: "Luz", name: "Luz" },
  { value: "Gas", name: "Gas" },
  { value: "Movistar", name: "Movistar" },
  { value: "Claro", name: "Claro" },
  { value: "TcNu", name: "Tarjeta Crédito NU" },
  { value: "TcDavivienda", name: "Tarjeta Crédito Davivienda" },
  { value: "Arriendo", name: "Arriendo" },
  { value: "TcAlkosto", name: "Tarjeta Crédito Alkosto" },
  { value: "Admon", name: "Administración" },
  { value: "Plataformas", name: "Suscripciones" },
  { value: "Addi", name: "Addi" },
  { value: "Cine", name: "Cine" },
  { value: "Otro", name: "Otro" },
];

export const methodsList = [
  { value: "Efectivo", name: "Efectivo" },
  { value: "Transferencia", name: "Transferencia" },
  { value: "Crédito", name: "Tarjeta de Crédito" },
];

export const parseLocalDate = (value) => {
  if (!value) return null;
  if (typeof value === "string") {
    const dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
    if (dateOnly) {
      return new Date(
        Number(dateOnly[1]),
        Number(dateOnly[2]) - 1,
        Number(dateOnly[3]),
      );
    }
    const dateTime = /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})/.exec(value);
    if (dateTime) {
      return new Date(
        Number(dateTime[1]),
        Number(dateTime[2]) - 1,
        Number(dateTime[3]),
        Number(dateTime[4]),
        Number(dateTime[5]),
      );
    }
  }
  const parsed = value instanceof Date ? value : new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
};

export const formatDate = (value, locale) => {
  const date = parseLocalDate(value);
  if (!date) return value ? String(value) : "";
  return date.toLocaleDateString(locale, {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
};

export const formatPaymentDate = (value, locale) => {
  const date = parseLocalDate(value);
  if (!date) return value ? String(value) : "";
  return `${formatDate(date, locale)} ${date.toLocaleTimeString(locale, {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  })}`;
};

export const formatMoney = (value, locale) =>
  `$${Number(value || 0).toLocaleString(locale)}`;

export const isoToday = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
};

export const addIsoDays = (iso, days) => {
  const [year, month, day] = String(iso).slice(0, 10).split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day + days));
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}-${String(date.getUTCDate()).padStart(2, "0")}`;
};

export const generationPeriodFor = (todayISO = isoToday()) => {
  const [year, month, day] = String(todayISO).slice(0, 10).split("-").map(Number);
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const current = `${year}-${String(month).padStart(2, "0")}`;
  return day >= lastDay - 4 ? shiftMonth(current, 1) : current;
};

export const dueDateForPeriod = (period, dueDay) => {
  const match = /^(\d{4})-(\d{2})$/.exec(period || "");
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const day = Math.min(Math.max(Number(dueDay) || 1, 1), lastDay);
  return `${period}-${String(day).padStart(2, "0")}`;
};

export const pendingTemplateOccurrences = (
  templates = [],
  existingTemplateIds = [],
  period,
) => {
  const existing = new Set(existingTemplateIds.map(String));
  return templates
    .filter(
      (template) =>
        template &&
        template.id &&
        template.isActive !== false &&
        !existing.has(String(template.id)),
    )
    .map((template) => ({
      billName: template.billName,
      description: template.description ?? null,
      amount: Number(template.amount ?? 0),
      paymentDeadline: dueDateForPeriod(period, template.dueDay),
      paymentDate: null,
      totalPaid: 0,
      paymentMethod: template.paymentMethod || null,
      templateId: template.id,
      period,
    }));
};

export const localDateTime = (date = new Date()) => {
  const pad = (value) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
};

export const paymentStatus = (payment, todayISO = isoToday()) => {
  const amount = Number(payment.amount || 0);
  const paid = Number(payment.totalPaid || 0);
  const isPaid = amount > 0 && paid >= amount;
  const isOverdue =
    !isPaid &&
    Boolean(payment.paymentDeadline) &&
    String(payment.paymentDeadline).slice(0, 10) < todayISO;
  if (isPaid) return "paid";
  if (isOverdue) return "overdue";
  if (paid > 0) return "partial";
  return "pending";
};

const utcDayNumber = (iso) => {
  const [year, month, day] = String(iso).slice(0, 10).split("-").map(Number);
  return Date.UTC(year, month - 1, day) / 86400000;
};

export const reminderBuckets = (bills = [], todayISO = isoToday()) => {
  const buckets = [
    { id: "today", bills: [] },
    { id: "tomorrow", bills: [] },
    { id: "inTwoDays", bills: [] },
  ];
  const todayDay = utcDayNumber(todayISO);
  for (const bill of bills) {
    if (!bill || !bill.paymentDeadline) continue;
    if (paymentStatus(bill, todayISO) === "paid") continue;
    const diff = utcDayNumber(bill.paymentDeadline) - todayDay;
    if (diff >= 0 && diff <= 2) buckets[diff].bills.push(bill);
  }
  return buckets;
};

export const statusStyles = {
  paid: {
    labelKey: "list.statusPaid",
    border: "border-paid",
    tag: "bg-paid text-status-ink",
    bar: "bg-paid",
  },
  pending: {
    labelKey: "list.statusPending",
    border: "border-pending",
    tag: "bg-pending text-status-ink",
    bar: "bg-pending",
  },
  partial: {
    labelKey: "list.statusPartial",
    border: "border-partial",
    tag: "bg-partial text-status-ink",
    bar: "bg-partial",
  },
  overdue: {
    labelKey: "list.statusOverdue",
    border: "border-overdue",
    tag: "bg-overdue text-status-ink",
    bar: "bg-overdue",
  },
};

export const defaultDate = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  return `${year}-${month}-${"01"}`;
};

const isoDate = (date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

const shiftDays = (days) => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return isoDate(date);
};

export const monthRange = (monthKey) => {
  const match = /^(\d{4})-(\d{2})$/.exec(monthKey || "");
  if (!match) return null;
  const year = Number(match[1]);
  const monthIndex = Number(match[2]) - 1;
  const lastDay = new Date(year, monthIndex + 1, 0).getDate();
  const month = String(monthIndex + 1).padStart(2, "0");
  return {
    deadlineSince: `${year}-${month}-01`,
    deadlineUntil: `${year}-${month}-${String(lastDay).padStart(2, "0")}`,
  };
};

export const shiftMonth = (monthKey, delta) => {
  const match = /^(\d{4})-(\d{2})$/.exec(monthKey || "");
  if (!match) return null;
  const date = new Date(Number(match[1]), Number(match[2]) - 1 + delta, 1);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
};

export const currentMonthKey = (now = new Date()) =>
  `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;

export const monthKeyFromFilters = (filters = {}) => {
  const match = /^(\d{4})-(\d{2})-01$/.exec(filters.deadlineSince || "");
  if (!match) return null;
  const key = `${match[1]}-${match[2]}`;
  if (!filters.deadlineUntil) return key;
  return monthRange(key).deadlineUntil === filters.deadlineUntil ? key : null;
};

export const initialFilters = {
  deadlineSince: defaultDate(),
  deadlineUntil: "",
  billName: "",
};

export const quickFilters = [
  {
    id: "overdue",
    labelKey: "quickFilter.overdue",
    get: () => ({ deadlineSince: "", deadlineUntil: shiftDays(-1) }),
  },
  {
    id: "today",
    labelKey: "quickFilter.today",
    get: () => ({ deadlineSince: shiftDays(0), deadlineUntil: shiftDays(0) }),
  },
  {
    id: "month",
    labelKey: "quickFilter.month",
    get: () => ({ deadlineSince: defaultDate(), deadlineUntil: "" }),
  },
  {
    id: "next30",
    labelKey: "quickFilter.next30",
    get: () => ({ deadlineSince: shiftDays(0), deadlineUntil: shiftDays(30) }),
  },
  {
    id: "all",
    labelKey: "quickFilter.all",
    get: () => ({ deadlineSince: "", deadlineUntil: "" }),
  },
];
