import { useState, useEffect, useCallback, useRef, useMemo } from "react";
import PropTypes from "prop-types";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faCheck,
  faChevronDown,
  faChevronLeft,
  faChevronRight,
  faPlus,
} from "@fortawesome/free-solid-svg-icons";
import PaymentService from "../api/PaymentService";
import PaymentForm from "./PaymentForm";
import PaymentList from "./PaymentList";
import DueReminders from "./DueReminders";
import PeriodPicker from "./PeriodPicker";
import { FilterIcon } from "../assets/Icons";
import Swal from "sweetalert2";
import { toast } from "react-toastify";
import {
  addIsoDays,
  currentMonthKey,
  formatMoney,
  initialFilters,
  isoToday,
  localDateTime,
  monthKeyFromFilters,
  monthRange,
  quickFilters,
  reminderBuckets,
  shiftMonth,
} from "../utils/utils";
import { showDueReminderNotifications } from "../pwa/notifications";
import { generateRecurringPayments } from "../templates/recurringPayments";
import { Button } from "./ui/button";
import { useLanguage } from "../hooks/useLanguage";
import { useCatalog } from "../hooks/useCatalog";

const PaymentSkeleton = ({ label }) => (
  <div role="status" aria-live="polite">
    <span className="sr-only">{label}</span>
    <div aria-hidden="true" className="flex flex-col gap-3">
      {[0, 1, 2].map((item) => (
        <div
          key={item}
          className="animate-pulse rounded-3xl border-[1.5px] border-border bg-card p-4 motion-reduce:animate-none"
        >
          <div className="h-5 w-16 rounded-full bg-muted" />
          <div className="mt-3 h-4 w-1/3 rounded bg-muted" />
          <div className="mt-3 grid grid-cols-2 gap-3">
            <div className="h-3 w-2/3 rounded bg-muted" />
            <div className="h-3 w-1/2 rounded bg-muted" />
            <div className="h-3 w-2/3 rounded bg-muted" />
            <div className="h-3 w-1/2 rounded bg-muted" />
          </div>
        </div>
      ))}
    </div>
  </div>
);

PaymentSkeleton.propTypes = {
  label: PropTypes.string,
};

const statusCardClasses = {
  paid: { border: "border-paid", active: "bg-paid text-status-ink" },
  pending: {
    border: "border-pending",
    active: "bg-pending text-status-ink",
  },
  overdue: {
    border: "border-overdue",
    active: "bg-overdue text-status-ink",
  },
};

const MonthArrow = ({ label, icon, onClick }) => (
  <Button
    variant="ghost"
    size="iconSm"
    type="button"
    aria-label={label}
    onClick={onClick}
    className="text-muted-foreground"
  >
    <FontAwesomeIcon
      icon={icon}
      aria-hidden="true"
      style={{ fontSize: "12px" }}
    />
  </Button>
);

MonthArrow.propTypes = {
  label: PropTypes.string.isRequired,
  icon: PropTypes.object.isRequired,
  onClick: PropTypes.func.isRequired,
};

const PaymentContainer = () => {
  const { t, locale } = useLanguage();
  const { paymentMethods } = useCatalog();
  const [summary, setSummary] = useState(null);
  const [reminders, setReminders] = useState([]);
  const remindersRequestRef = useRef(0);
  const summaryRequestRef = useRef(0);
  const [paymentData, setPaymentData] = useState(null);
  const [storedPayments, setStoredPayments] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    pageSize: 10,
    totalItems: 0,
    totalPages: 1,
  });
  const [toggleForm, setToggleForm] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [filters, setFilters] = useState(initialFilters);
  const [statusFilter, setStatusFilter] = useState("");
  const filterMenuRef = useRef(null);
  const filterButtonRef = useRef(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [markingIds, setMarkingIds] = useState([]);
  const markingRef = useRef(new Set());

  const quickFilterPresets = useMemo(
    () => quickFilters.map((filter) => ({ ...filter, value: filter.get() })),
    [],
  );

  const handleSubmit = async (payment) => {
    setSubmitting(true);
    setSubmitError("");
    const failureMessage = paymentData
      ? t("errors.update")
      : t("errors.create");
    try {
      if (paymentData) {
        const response = await PaymentService.updatePayment(payment);
        if (!response || response.status !== 204) {
          throw new Error(failureMessage);
        }
        toast.success(t("toast.updated"));
      } else {
        const response = await PaymentService.createPayment(payment);
        if (!response || response.status !== 201) {
          throw new Error(failureMessage);
        }
        toast.success(t("toast.created"));
      }
      setPaymentData(null);
      setToggleForm(false);
      loadData(1);
    } catch (error) {
      console.error("Error saving payment:", error);
      setSubmitError(failureMessage);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancel = () => {
    setPaymentData(null);
    setSubmitError("");
    setToggleForm(!toggleForm);
  };

  const handleEdit = (payment) => {
    setPaymentData(payment);
    setSubmitError("");
    setToggleForm(!toggleForm);
  };

  const handleDelete = (paymentId) => {
    const styles = getComputedStyle(document.documentElement);
    Swal.fire({
      text: t("confirm.deleteTitle"),
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: `hsl(${styles.getPropertyValue("--success")})`,
      cancelButtonColor: `hsl(${styles.getPropertyValue("--danger")})`,
      confirmButtonText: t("confirm.delete"),
      cancelButtonText: t("confirm.cancel"),
    }).then((result) => {
      if (result.isConfirmed) {
        PaymentService.deletePayment(paymentId)
          .then((response) => {
            if (response?.status === 204) {
              toast.success(t("toast.deleted"));
              loadData();
            } else {
              toast.error(t("toast.deleteError"));
            }
          })
          .catch((error) => {
            console.error("Error deleting payment:", error);
            toast.error(t("toast.deleteError"));
          });
      }
    });
  };

  const handleMarkPaid = async (payment) => {
    if (markingRef.current.has(payment.id)) return;
    markingRef.current.add(payment.id);
    setMarkingIds([...markingRef.current]);
    try {
      let paymentMethod = payment.paymentMethod;
      if (!paymentMethod) {
        const styles = getComputedStyle(document.documentElement);
        const result = await Swal.fire({
          text: t("confirm.markPaidTitle"),
          input: "select",
          inputOptions: Object.fromEntries(
            paymentMethods.map((method) => [method.value, method.name]),
          ),
          showCancelButton: true,
          confirmButtonColor: `hsl(${styles.getPropertyValue("--success")})`,
          cancelButtonColor: `hsl(${styles.getPropertyValue("--danger")})`,
          confirmButtonText: t("confirm.markPaidConfirm"),
          cancelButtonText: t("confirm.cancel"),
        });
        if (!result.isConfirmed || !result.value) return;
        paymentMethod = result.value;
      }
      const response = await PaymentService.updatePayment({
        ...payment,
        paymentMethod,
        totalPaid: payment.amount,
        paymentDate: localDateTime(),
      });
      if (!response || response.status !== 204) {
        throw new Error(t("toast.updateError"));
      }
      toast.success(t("toast.paid"));
      loadData(pagination.page);
    } catch (error) {
      console.error("Error marking payment as paid:", error);
      toast.error(t("toast.updateError"));
    } finally {
      markingRef.current.delete(payment.id);
      setMarkingIds([...markingRef.current]);
    }
  };

  const handleClearFilters = () => {
    setFilters(initialFilters);
    setStatusFilter("");
    // Reset to first page when clearing filters
    setPagination((prev) => ({ ...prev, page: 1 }));
  };

  const loadReminders = useCallback(() => {
    const todayISO = isoToday();
    const requestId = remindersRequestRef.current + 1;
    remindersRequestRef.current = requestId;
    PaymentService.getUpcomingBills({
      from: todayISO,
      until: addIsoDays(todayISO, 2),
    })
      .then((data) => {
        if (remindersRequestRef.current !== requestId) return;
        const buckets = reminderBuckets(data, todayISO);
        setReminders(buckets);
        Promise.resolve(
          showDueReminderNotifications(buckets, t, todayISO),
        ).catch((error) => {
          console.error("Error notifying reminders:", error);
        });
      })
      .catch((error) => {
        if (remindersRequestRef.current !== requestId) return;
        console.error("Error loading reminders:", error);
        setReminders([]);
      });
  }, [t]);

  const loadData = useCallback(
    (newPage = 1) => {
      const currentPageSize = pagination.pageSize;
      setLoading(true);
      setLoadError("");
      const requestId = summaryRequestRef.current + 1;
      summaryRequestRef.current = requestId;
      loadReminders();
      PaymentService.getPaymentsSummary(filters)
        .then((data) => {
          if (summaryRequestRef.current === requestId) setSummary(data);
        })
        .catch(() => {
          if (summaryRequestRef.current === requestId) setSummary(null);
        });
      const queryFilters = statusFilter
        ? { ...filters, status: statusFilter }
        : filters;
      PaymentService.getPayments(queryFilters, newPage, currentPageSize)
        .then((response) => {
          if (response) {
            setStoredPayments(response.data || []);
            setPagination((prev) => ({
              ...prev,
              page: Number(newPage),
              totalItems: Number(response.totalItems) || 0,
              totalPages:
                Math.ceil(
                  Number(response.totalItems) / Number(currentPageSize),
                ) || 1,
            }));
          }
        })
        .catch((error) => {
          console.error("Error loading payments:", error);
          setLoadError(error?.message || t("dashboard.loadErrorDefault"));
          toast.error(t("toast.loadError"));
        })
        .finally(() => setLoading(false));
    },
    [filters, pagination.pageSize, loadReminders, statusFilter, t],
  );

  const handlePageChange = (newPage) => {
    loadData(newPage);
  };

  // Only reset to first page when filters or status filter change
  const prevQueryRef = useRef({ filters, statusFilter });

  useEffect(() => {
    const nextQuery = { filters, statusFilter };
    if (
      JSON.stringify(prevQueryRef.current) !== JSON.stringify(nextQuery)
    ) {
      prevQueryRef.current = nextQuery;
      loadData(1);
    }
  }, [filters, statusFilter, loadData]);

  // Initial load: generate due recurring payments first, then load data
  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      try {
        const result = await generateRecurringPayments();
        if (!cancelled && result?.created > 0) {
          toast.success(
            t("toast.recurringGenerated", { count: result.created }),
          );
        }
      } catch (error) {
        console.error("Error generating recurring payments:", error);
      }
      if (!cancelled) loadData(1);
    };
    run();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!filtersOpen) return;
    const handlePointerDown = (event) => {
      if (!filterMenuRef.current?.contains(event.target)) setFiltersOpen(false);
    };
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setFiltersOpen(false);
        filterButtonRef.current?.focus();
      }
    };
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [filtersOpen]);

  const hasActiveFilters =
    filters.billName !== initialFilters.billName ||
    filters.deadlineSince !== initialFilters.deadlineSince ||
    filters.deadlineUntil !== initialFilters.deadlineUntil ||
    statusFilter !== "";

  const periodLabel = useMemo(() => {
    const monthKey = monthKeyFromFilters(filters);
    if (monthKey) {
      const [year, month] = monthKey.split("-");
      const date = new Date(Number(year), Number(month) - 1, 1);
      const monthName = date.toLocaleDateString(locale, { month: "long" });
      return `${monthName.charAt(0).toUpperCase()}${monthName.slice(1)} ${date.getFullYear()}`;
    }
    if (!filters.deadlineSince && !filters.deadlineUntil) {
      return t("summary.allPeriods");
    }
    return t("summary.customPeriod");
  }, [filters, locale, t]);

  const viewedMonth = monthKeyFromFilters(filters);

  const shiftViewedMonth = (delta) => {
    const base = monthKeyFromFilters(filters) || currentMonthKey();
    const target = shiftMonth(base, delta);
    setFilters((prev) => ({ ...prev, ...monthRange(target) }));
  };

  const selectPeriodMonth = (monthKey) => {
    setFilters((prev) => ({ ...prev, ...monthRange(monthKey) }));
  };

  const selectAllPeriods = () => {
    setFilters((prev) => ({ ...prev, deadlineSince: "", deadlineUntil: "" }));
  };

  const toggleStatusFilter = (status) => {
    setStatusFilter((current) => (current === status ? "" : status));
  };

  const paidPercent = summary?.totalAmount
    ? Math.min(100, Math.round((summary.totalPaid / summary.totalAmount) * 100))
    : 0;

  const methodBreakdown = useMemo(() => {
    const palette = [
      "hsl(var(--pending))",
      "hsl(var(--paid))",
      "hsl(var(--partial))",
      "hsl(var(--overdue))",
    ];
    const entries = Object.entries(summary?.methods || {})
      .filter(([, amount]) => Number(amount) > 0)
      .sort((a, b) => b[1] - a[1]);
    const total = entries.reduce((acc, [, amount]) => acc + Number(amount), 0);
    if (!total) return [];
    const rawPercents = entries.map(([, amount]) => (Number(amount) / total) * 100);
    const percents = rawPercents.map(Math.floor);
    let remainder = 100 - percents.reduce((acc, value) => acc + value, 0);
    const byFraction = rawPercents
      .map((value, index) => ({ index, fraction: value - Math.floor(value) }))
      .sort((a, b) => b.fraction - a.fraction);
    let cursor = 0;
    while (remainder > 0) {
      percents[byFraction[cursor % byFraction.length].index] += 1;
      remainder -= 1;
      cursor += 1;
    }
    return entries
      .map(([key], index) => ({
        key: key || "none",
        label: key || t("summary.noMethod"),
        percent: percents[index],
        color: palette[index % palette.length],
      }))
      .filter((method) => method.percent > 0);
  }, [summary, t]);

  const methodPie = useMemo(() => {
    let cursor = 0;
    return methodBreakdown
      .map((method) => {
        const start = cursor;
        cursor += method.percent;
        return `${method.color} ${start}% ${cursor}%`;
      })
      .join(", ");
  }, [methodBreakdown]);

  return (
    <div className="my-7 pb-20 md:pb-0">
      <div className="mb-4 hidden items-center justify-between gap-3 md:flex">
        <div>
          <h2 className="text-xl font-semibold tracking-tight md:text-3xl">
            {toggleForm
              ? paymentData
                ? t("list.editPayment")
                : t("dashboard.newPayment")
              : t("dashboard.payments")}
          </h2>
          {!toggleForm && summary && (
            <div className="mt-1 hidden items-center gap-1 md:inline-flex">
              {viewedMonth && (
                <MonthArrow
                  label={t("monthNav.previous")}
                  icon={faChevronLeft}
                  onClick={() => shiftViewedMonth(-1)}
                />
              )}
              <PeriodPicker
                label={periodLabel}
                monthKey={viewedMonth}
                onSelectMonth={selectPeriodMonth}
                onSelectAll={selectAllPeriods}
                panelClassName="left-0"
              />
              {viewedMonth && (
                <MonthArrow
                  label={t("monthNav.next")}
                  icon={faChevronRight}
                  onClick={() => shiftViewedMonth(1)}
                />
              )}
              <span className="text-sm text-muted-foreground">
                · {t("summary.bills", { count: summary.count })}
              </span>
            </div>
          )}
        </div>
        {!toggleForm && (
          <div className="flex items-center gap-3">
            <div className="relative" ref={filterMenuRef}>
              <Button
                ref={filterButtonRef}
                variant="outline"
                type="button"
                aria-haspopup="true"
                aria-expanded={filtersOpen}
                aria-controls="quick-filter-menu"
                onClick={() => setFiltersOpen((open) => !open)}
                className="h-10 rounded-full px-3.5 text-sm"
              >
                <FilterIcon className="size-4" stroke="currentColor" />
                {t("dashboard.filters")}
                <FontAwesomeIcon
                  icon={faChevronDown}
                  aria-hidden="true"
                  className={`transition-transform duration-200 motion-reduce:transition-none ${
                    filtersOpen ? "rotate-180" : ""
                  }`}
                  style={{ fontSize: "12px" }}
                />
              </Button>
              {filtersOpen && (
                <div
                  id="quick-filter-menu"
                  role="group"
                  aria-label={t("quickFilter.label")}
                  className="absolute right-0 top-full z-20 mt-2.5 w-64 rounded-2xl border border-border bg-card p-2 shadow-lg"
                >
                  <p className="px-2.5 pb-2 pt-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                    {t("quickFilter.label")}
                  </p>
                  {quickFilterPresets.map((filter) => {
                    const active =
                      filters.deadlineSince === filter.value.deadlineSince &&
                      filters.deadlineUntil === filter.value.deadlineUntil;
                    return (
                      <button
                        key={filter.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => {
                          setFilters((prev) => ({ ...prev, ...filter.value }));
                          setFiltersOpen(false);
                          filterButtonRef.current?.focus();
                        }}
                        className={`flex h-9 w-full items-center justify-between rounded-[10px] px-2.5 text-left text-sm ${
                          active
                            ? "bg-accent font-semibold text-accent-foreground"
                            : "font-medium text-foreground hover:bg-muted"
                        }`}
                      >
                        {t(filter.labelKey)}
                        {active && (
                          <FontAwesomeIcon
                            icon={faCheck}
                            aria-hidden="true"
                            style={{ fontSize: "13px" }}
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
            <span aria-hidden="true" className="h-7 w-px bg-border" />
            <Button
              variant="accent"
              size="sm"
              className="h-10 px-4 text-sm"
              onClick={() => setToggleForm(!toggleForm)}
              title={t("dashboard.addNew")}
              aria-label={t("dashboard.addNew")}
              type="button"
            >
              {t("dashboard.addPayment")}
            </Button>
          </div>
        )}
      </div>
      {toggleForm ? (
        <>
          <PaymentForm
            paymentData={paymentData}
            onSubmit={handleSubmit}
            onCancel={handleCancel}
            submitting={submitting}
            error={submitError}
          />
        </>
      ) : (
        <>
          {summary && (
            <>
              <section
                aria-labelledby="period-total"
                className="pt-1 text-center md:hidden"
              >
                {viewedMonth ? (
                  <div className="flex items-center justify-center gap-1">
                    <MonthArrow
                      label={t("monthNav.previous")}
                      icon={faChevronLeft}
                      onClick={() => shiftViewedMonth(-1)}
                    />
                    <PeriodPicker
                      label={periodLabel}
                      monthKey={viewedMonth}
                      onSelectMonth={selectPeriodMonth}
                      onSelectAll={selectAllPeriods}
                    />
                    <MonthArrow
                      label={t("monthNav.next")}
                      icon={faChevronRight}
                      onClick={() => shiftViewedMonth(1)}
                    />
                  </div>
                ) : (
                  <div className="flex justify-center">
                    <PeriodPicker
                      label={periodLabel}
                      monthKey={viewedMonth}
                      onSelectMonth={selectPeriodMonth}
                      onSelectAll={selectAllPeriods}
                    />
                  </div>
                )}
                <h2
                  id="period-total"
                  className="mt-1 text-[40px] font-semibold leading-none tracking-tight tabular-nums"
                >
                  {formatMoney(summary.remaining, locale)}
                </h2>
                <p className="mt-1.5 text-[13px] text-muted-foreground">
                  {t("summary.bills", { count: summary.count })}
                </p>
              </section>
              <section
                aria-label={t("summary.title")}
                className="grid grid-cols-2 gap-2.5 pt-4 md:grid-cols-[1.35fr_0.7fr_0.7fr_1.45fr] md:gap-3 md:pt-0"
              >
                <button
                  type="button"
                  aria-pressed={statusFilter === "paid"}
                  onClick={() => toggleStatusFilter("paid")}
                  className={`col-span-2 flex flex-col justify-between rounded-3xl border-[1.5px] p-4 text-left md:col-span-1 md:h-[140px] md:rounded-[20px] md:px-[18px] ${statusCardClasses.paid.border} ${
                    statusFilter === "paid"
                      ? statusCardClasses.paid.active
                      : "bg-card"
                  }`}
                >
                  <div>
                    <span
                      className={`inline-flex h-6 items-center rounded-full px-2.5 text-xs font-semibold ${
                        statusFilter === "paid"
                          ? "bg-status-ink text-paid"
                          : "bg-paid text-status-ink"
                      }`}
                    >
                      {t("summary.paid")}
                    </span>
                    <p className="mt-1 text-[22px] font-semibold tracking-tight tabular-nums md:text-2xl">
                      {formatMoney(summary.totalPaid, locale)}
                    </p>
                  </div>
                  <div className="md:flex md:items-center md:gap-3">
                    <span
                      className={`mb-1 block text-right text-[11px] font-medium tabular-nums md:order-2 md:mb-0 md:shrink-0 ${
                        statusFilter === "paid"
                          ? "text-status-ink"
                          : "text-muted-foreground"
                      }`}
                    >
                      {formatMoney(summary.totalAmount, locale)}
                    </span>
                    <div className="flex items-center gap-3 md:flex-1">
                      <div
                        role="img"
                        tabIndex={0}
                        aria-label={t("summary.progressAria", {
                          percent: paidPercent,
                        })}
                        className={`group relative h-1.5 flex-1 rounded-full ${
                          statusFilter === "paid"
                            ? "bg-status-ink/20"
                            : "bg-muted"
                        }`}
                      >
                        <div
                          className={`h-full rounded-full ${
                            statusFilter === "paid"
                              ? "bg-status-ink"
                              : "bg-paid"
                          }`}
                          style={{ width: `${paidPercent}%` }}
                        />
                        <span
                          aria-hidden="true"
                          style={{ left: `${paidPercent}%` }}
                          className="pointer-events-none absolute bottom-[calc(100%+10px)] -translate-x-1/2 rounded-lg bg-foreground px-2 py-1 text-[11px] font-semibold leading-tight text-background opacity-0 transition-opacity duration-150 group-focus:opacity-100 group-hover:opacity-100 motion-reduce:transition-none"
                        >
                          {t("summary.ofTotal", { percent: paidPercent })}
                          <span className="absolute left-1/2 top-full -translate-x-1/2 border-[5px] border-transparent border-t-foreground" />
                        </span>
                      </div>
                      <p
                        className={`text-xs font-semibold md:hidden ${
                          statusFilter === "paid"
                            ? "text-status-ink"
                            : "text-muted-foreground"
                        }`}
                      >
                        {t("summary.ofTotal", { percent: paidPercent })}
                      </p>
                    </div>
                  </div>
                </button>
                <button
                  type="button"
                  aria-pressed={statusFilter === "pending"}
                  onClick={() => toggleStatusFilter("pending")}
                  className={`flex flex-col justify-between rounded-3xl border-[1.5px] p-4 text-left md:h-[140px] md:rounded-[20px] md:px-[18px] ${statusCardClasses.pending.border} ${
                    statusFilter === "pending"
                      ? statusCardClasses.pending.active
                      : "bg-card"
                  }`}
                >
                  <span
                    className={`inline-flex h-6 items-center self-start rounded-full px-2.5 text-xs font-semibold ${
                      statusFilter === "pending"
                        ? "bg-status-ink text-pending"
                        : "bg-pending text-status-ink"
                    }`}
                  >
                    {t("summary.pending")}
                  </span>
                  <p className="mt-1 text-[26px] font-semibold leading-none tracking-tight tabular-nums md:text-[28px]">
                    {summary.pendingCount}
                  </p>
                </button>
                <button
                  type="button"
                  aria-pressed={statusFilter === "overdue"}
                  onClick={() => toggleStatusFilter("overdue")}
                  className={`flex flex-col justify-between rounded-3xl border-[1.5px] p-4 text-left md:h-[140px] md:rounded-[20px] md:px-[18px] ${statusCardClasses.overdue.border} ${
                    statusFilter === "overdue"
                      ? statusCardClasses.overdue.active
                      : "bg-card"
                  }`}
                >
                  <span
                    className={`inline-flex h-6 items-center self-start rounded-full px-2.5 text-xs font-semibold ${
                      statusFilter === "overdue"
                        ? "bg-status-ink text-overdue"
                        : "bg-overdue text-status-ink"
                    }`}
                  >
                    {t("summary.overdue")}
                  </span>
                  <p className="mt-1 text-[26px] font-semibold leading-none tracking-tight tabular-nums md:text-[28px]">
                    {summary.overdueCount}
                  </p>
                </button>
                <div className="col-span-2 flex flex-col rounded-3xl border-[1.5px] border-border bg-card p-4 md:col-span-1 md:h-[140px] md:justify-between md:rounded-[20px] md:px-[18px]">
                  <span className="inline-flex h-6 items-center self-start rounded-full bg-muted px-2.5 text-xs font-semibold text-muted-foreground">
                    {t("summary.methods")}
                  </span>
                  {methodBreakdown.length > 0 ? (
                    <div className="mt-2 flex items-center gap-3.5">
                      <div
                        role="img"
                        aria-label={t("summary.methodsAria", {
                          breakdown: methodBreakdown
                            .map((method) => `${method.label} ${method.percent}%`)
                            .join(", "),
                        })}
                        className="size-14 shrink-0 rounded-full md:size-[68px]"
                        style={{ background: `conic-gradient(${methodPie})` }}
                      />
                      <ul className="flex min-w-0 flex-1 flex-col gap-1 text-[13px]">
                        {methodBreakdown.map((method) => (
                          <li
                            key={method.key}
                            className="flex items-center gap-2 text-muted-foreground"
                          >
                            <span
                              aria-hidden="true"
                              className="size-2.5 shrink-0 rounded-[3px]"
                              style={{ background: method.color }}
                            />
                            <span className="truncate">{method.label}</span>
                            <span className="ml-auto font-semibold text-foreground tabular-nums">
                              {method.percent}%
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : (
                    <p className="mt-2 text-sm text-muted-foreground">
                      {t("summary.noData")}
                    </p>
                  )}
                </div>
              </section>
            </>
          )}
          <DueReminders buckets={reminders} />
          <nav
            aria-label={t("quickFilter.label")}
            className="mb-3 mt-4 flex flex-nowrap gap-2 overflow-x-auto [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:hidden"
          >
            {quickFilterPresets.map((filter) => {
              const active =
                filters.deadlineSince === filter.value.deadlineSince &&
                filters.deadlineUntil === filter.value.deadlineUntil;
              return (
                <button
                  key={filter.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() =>
                    setFilters((prev) => ({ ...prev, ...filter.value }))
                  }
                  className={`inline-flex h-10 shrink-0 items-center whitespace-nowrap rounded-full px-4 text-sm ${
                    active
                      ? "bg-accent font-semibold text-accent-foreground"
                      : "bg-card font-medium text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {t(filter.labelKey)}
                </button>
              );
            })}
          </nav>
          {loading ? (
            <PaymentSkeleton label={t("dashboard.loading")} />
          ) : loadError ? (
            <div
              role="alert"
              className="flex flex-col items-center gap-3 rounded-3xl border-[1.5px] border-overdue bg-card p-6 text-center"
            >
              <p className="font-semibold">{t("dashboard.loadError")}</p>
              <p className="text-sm text-muted-foreground">{loadError}</p>
              <Button
                variant="accent"
                type="button"
                onClick={() => loadData(pagination.page)}
              >
                {t("dashboard.retry")}
              </Button>
            </div>
          ) : storedPayments.length > 0 ? (
            <PaymentList
              payments={storedPayments}
              onEdit={handleEdit}
              onDelete={handleDelete}
              onMarkPaid={handleMarkPaid}
              markingIds={markingIds}
              pagination={pagination}
              onPageChange={handlePageChange}
              pageSize={pagination.pageSize}
            />
          ) : hasActiveFilters ? (
            <div className="flex flex-col items-center gap-3 rounded-3xl border-[1.5px] border-dashed border-border bg-card px-6 py-16 text-center">
              <p className="text-base font-medium">
                {t("dashboard.emptyFilterTitle")}
              </p>
              <p className="max-w-xs text-sm text-muted-foreground">
                {t("dashboard.emptyFilterBody")}
              </p>
              <Button
                variant="outline"
                type="button"
                onClick={() => handleClearFilters()}
              >
                {t("dashboard.showAll")}
              </Button>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-3 rounded-3xl border-[1.5px] border-dashed border-border bg-card px-6 py-16 text-center">
              <p className="text-base font-medium">
                {t("dashboard.emptyTitle")}
              </p>
              <p className="max-w-xs text-sm text-muted-foreground">
                {t("dashboard.emptyBody")}
              </p>
              <Button
                variant="accent"
                type="button"
                onClick={() => setToggleForm(true)}
              >
                {t("dashboard.addPayment")}
              </Button>
            </div>
          )}
        </>
      )}
      {!toggleForm && (
        <button
          type="button"
          onClick={() => setToggleForm(true)}
          aria-label={t("dashboard.addPayment")}
          className="fixed bottom-6 right-5 z-20 inline-flex size-[58px] items-center justify-center rounded-full bg-accent text-accent-foreground shadow-lg shadow-black/30 transition-colors hover:bg-accent/85 md:hidden"
        >
          <FontAwesomeIcon
            icon={faPlus}
            aria-hidden="true"
            style={{ fontSize: "22px" }}
          />
        </button>
      )}
    </div>
  );
};

export default PaymentContainer;
