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
