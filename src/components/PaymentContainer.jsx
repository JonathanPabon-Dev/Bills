import { useState, useEffect, useCallback, useRef, useMemo } from "react";
import PropTypes from "prop-types";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faChevronLeft,
  faChevronRight,
  faPlus,
} from "@fortawesome/free-solid-svg-icons";
import PaymentService from "../api/PaymentService";
import PaymentForm from "./PaymentForm";
import PaymentList from "./PaymentList";
import DueReminders from "./DueReminders";
import PeriodPicker from "./PeriodPicker";
import Swal from "sweetalert2";
import { toast } from "react-toastify";
import {
  addIsoDays,
  currentMonthKey,
  formatDate,
  formatMoney,
  initialFilters,
  isoToday,
  localDateTime,
  monthKeyFromFilters,
  monthRange,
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
          className="animate-pulse rounded-2xl border-[1.5px] border-border bg-card p-4 motion-reduce:animate-none"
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
  paid: {
    border: "border-paid",
    active: "bg-paid text-status-ink",
    inactive: "bg-card",
    badge: "bg-paid text-status-ink",
    badgeActive: "bg-status-ink text-paid",
    mutedText: "text-muted-foreground",
    mutedTextActive: "text-status-ink",
    barTrack: "bg-muted",
    barTrackActive: "bg-status-ink/20",
    barFill: "bg-paid",
    barFillActive: "bg-status-ink",
  },
  pending: {
    border: "border-pending",
    active: "bg-pending text-status-ink",
    inactive: "bg-card",
    badge: "bg-pending text-status-ink",
    badgeActive: "bg-status-ink text-pending",
  },
  overdue: {
    border: "border-overdue",
    active: "bg-overdue text-status-ink",
    inactive: "bg-card",
    badge: "bg-overdue text-status-ink",
    badgeActive: "bg-status-ink text-overdue",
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
  const [filters, setFilters] = useState(initialFilters());
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [markingIds, setMarkingIds] = useState([]);
  const markingRef = useRef(new Set());
  const latestLoadDataRef = useRef(null);
  const currentPageRef = useRef(1);

  const handleSubmit = async (payment) => {
    setSubmitting(true);
    setSubmitError("");
    const failureMessage = paymentData
      ? t("errors.update")
      : t("errors.create");
    try {
      const duplicate = await PaymentService.findDuplicatePayment(payment);
      if (duplicate) {
        if (paymentData) {
          toast.error(t("toast.duplicateExists"));
          return;
        }
        const result = await Swal.fire({
          icon: "warning",
          title: t("confirm.duplicateTitle"),
          text: t("confirm.duplicateText", {
            name: duplicate.effectiveName || duplicate.billName,
            month: formatDate(duplicate.paymentDeadline, locale),
          }),
          showCancelButton: true,
          confirmButtonText: t("confirm.editExisting"),
          cancelButtonText: t("confirm.backToForm"),
        });
        if (result.isConfirmed) {
          // Switch the open form to edit the existing record instead of
          // creating a duplicate for the month.
          setPaymentData(duplicate);
        }
        return;
      }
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
      await latestLoadDataRef.current?.(currentPageRef.current);
    } catch (error) {
      console.error("Error marking payment as paid:", error);
      toast.error(t("toast.updateError"));
    } finally {
      markingRef.current.delete(payment.id);
      setMarkingIds([...markingRef.current]);
    }
  };

  const handleClearFilters = () => {
    setFilters(initialFilters());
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
      return PaymentService.getPayments(queryFilters, newPage, currentPageSize)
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

  // Keep the latest callback/page out of the render body: assignments happen
  // in an effect after commit, not as a side effect during render.
  useEffect(() => {
    latestLoadDataRef.current = loadData;
    currentPageRef.current = pagination.page;
  });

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

  const hasActiveFilters =
    filters.billName !== initialFilters().billName ||
    filters.deadlineSince !== initialFilters().deadlineSince ||
    filters.deadlineUntil !== initialFilters().deadlineUntil ||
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
                  className={`col-span-2 flex flex-col justify-between rounded-2xl border-[1.5px] p-4 text-left md:col-span-1 md:h-[140px] md:rounded-[20px] md:px-[18px] ${statusCardClasses.paid.border} ${
                    statusFilter === "paid"
                      ? statusCardClasses.paid.active
                      : statusCardClasses.paid.inactive
                  }`}
                >
                  <div>
                    <span
                      className={`inline-flex h-6 items-center rounded-full px-2.5 text-xs font-semibold ${
                        statusFilter === "paid"
                          ? statusCardClasses.paid.badgeActive
                          : statusCardClasses.paid.badge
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
                          ? statusCardClasses.paid.mutedTextActive
                          : statusCardClasses.paid.mutedText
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
                            ? statusCardClasses.paid.barTrackActive
                            : statusCardClasses.paid.barTrack
                        }`}
                      >
                        <div
                          className={`h-full rounded-full ${
                            statusFilter === "paid"
                              ? statusCardClasses.paid.barFillActive
                              : statusCardClasses.paid.barFill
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
                            ? statusCardClasses.paid.mutedTextActive
                            : statusCardClasses.paid.mutedText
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
                  className={`flex flex-col justify-between rounded-2xl border-[1.5px] p-4 text-left md:h-[140px] md:rounded-[20px] md:px-[18px] ${statusCardClasses.pending.border} ${
                    statusFilter === "pending"
                      ? statusCardClasses.pending.active
                      : statusCardClasses.pending.inactive
                  }`}
                >
                  <span
                    className={`inline-flex h-6 items-center self-start rounded-full px-2.5 text-xs font-semibold ${
                      statusFilter === "pending"
                        ? statusCardClasses.pending.badgeActive
                        : statusCardClasses.pending.badge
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
                  className={`flex flex-col justify-between rounded-2xl border-[1.5px] p-4 text-left md:h-[140px] md:rounded-[20px] md:px-[18px] ${statusCardClasses.overdue.border} ${
                    statusFilter === "overdue"
                      ? statusCardClasses.overdue.active
                      : statusCardClasses.overdue.inactive
                  }`}
                >
                  <span
                    className={`inline-flex h-6 items-center self-start rounded-full px-2.5 text-xs font-semibold ${
                      statusFilter === "overdue"
                        ? statusCardClasses.overdue.badgeActive
                        : statusCardClasses.overdue.badge
                    }`}
                  >
                    {t("summary.overdue")}
                  </span>
                  <p className="mt-1 text-[26px] font-semibold leading-none tracking-tight tabular-nums md:text-[28px]">
                    {summary.overdueCount}
                  </p>
                </button>
                <div className="col-span-2 flex flex-col rounded-2xl border-[1.5px] border-border bg-card p-4 md:col-span-1 md:h-[140px] md:justify-between md:rounded-[20px] md:px-[18px]">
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
          <div className="mt-4 md:mt-5">
            {loading ? (
            <PaymentSkeleton label={t("dashboard.loading")} />
          ) : loadError ? (
            <div
              role="alert"
              className="flex flex-col items-center gap-3 rounded-2xl border-[1.5px] border-overdue bg-card p-6 text-center"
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
            <div className="flex flex-col items-center gap-3 rounded-2xl border-[1.5px] border-dashed border-border bg-card px-6 py-16 text-center">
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
            <div className="flex flex-col items-center gap-3 rounded-2xl border-[1.5px] border-dashed border-border bg-card px-6 py-16 text-center">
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
          </div>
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
