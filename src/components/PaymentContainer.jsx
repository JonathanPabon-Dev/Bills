import { useState, useEffect, useCallback, useRef, useMemo } from "react";
import PropTypes from "prop-types";
import PaymentService from "../api/PaymentService";
import PaymentForm from "./PaymentForm";
import PaymentList from "./PaymentList";
import { CreateIcon, FilterIcon, ResetFilterIcon } from "../assets/Icons";
import Swal from "sweetalert2";
import { toast } from "react-toastify";
import FilterModal from "./FilterModal";
import { defaultDate, initialFilters, quickFilters } from "../utils/utils";
import { Button } from "./ui/button";
import { useLanguage } from "../hooks/useLanguage";

const PaymentSkeleton = ({ label }) => (
  <div role="status" aria-live="polite">
    <span className="sr-only">{label}</span>
    <div aria-hidden="true" className="flex flex-col gap-3">
      {[0, 1, 2].map((item) => (
        <div
          key={item}
          className="animate-pulse rounded-xl border border-border bg-card p-4 motion-reduce:animate-none"
        >
          <div className="h-4 w-1/3 rounded bg-muted" />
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

const PaymentContainer = () => {
  const { t } = useLanguage();
  const [paymentData, setPaymentData] = useState(null);
  const [storedPayments, setStoredPayments] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    pageSize: 10,
    totalItems: 0,
    totalPages: 1,
  });
  const [toggleForm, setToggleForm] = useState(false);
  const [toggleFilters, setToggleFilters] = useState(false);
  const [filters, setFilters] = useState(initialFilters);
  const [hasFilters, setHasFilters] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");

  const quickFilterPresets = useMemo(
    () => quickFilters.map((filter) => ({ ...filter, value: filter.get() })),
    [],
  );

  const handleSubmit = async (payment) => {
    setSubmitting(true);
    setSubmitError("");
    try {
      if (paymentData) {
        const response = await PaymentService.updatePayment(payment);
        if (response.status !== 204) {
          throw new Error(t("errors.update"));
        }
        toast.success(t("toast.updated"));
      } else {
        const response = await PaymentService.createPayment(payment);
        if (response.status !== 201) {
          throw new Error(t("errors.create"));
        }
        toast.success(t("toast.created"));
      }
      setPaymentData(null);
      setToggleForm(false);
      loadData(1);
    } catch (error) {
      console.error("Error saving payment:", error);
      setSubmitError(error?.message || t("errors.save"));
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
        PaymentService.deletePayment(paymentId).then((response) => {
          if (response.status === 204) {
            toast.success(t("toast.deleted"));
            loadData();
          } else {
            toast.error(t("toast.deleteError"));
          }
        });
      }
    });
  };

  const handleClearFilters = () => {
    setFilters(initialFilters);
    // Reset to first page when clearing filters
    setPagination((prev) => ({ ...prev, page: 1 }));
  };

  const loadData = useCallback(
    (newPage = 1) => {
      const currentPageSize = pagination.pageSize;
      setLoading(true);
      setLoadError("");
      PaymentService.getPayments(filters, newPage, currentPageSize)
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
    [filters, pagination.pageSize, t],
  );

  const handlePageChange = (newPage) => {
    loadData(newPage);
  };

  // Only reset to first page when filters change
  const prevFiltersRef = useRef(filters);

  useEffect(() => {
    // Only reset if filters actually changed
    if (JSON.stringify(prevFiltersRef.current) !== JSON.stringify(filters)) {
      prevFiltersRef.current = filters;
      loadData(1);
    }
  }, [filters, loadData]);

  // Initial load
  useEffect(() => {
    loadData(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    setHasFilters(
      (filters.billName !== undefined && filters.billName !== "") ||
        (filters.deadlineSince !== undefined &&
          filters.deadlineSince !== "" &&
          filters.deadlineSince !== defaultDate()) ||
        (filters.deadlineUntil !== undefined && filters.deadlineUntil !== ""),
    );
  }, [filters]);

  const hasActiveFilters =
    filters.billName !== initialFilters.billName ||
    filters.deadlineSince !== initialFilters.deadlineSince ||
    filters.deadlineUntil !== initialFilters.deadlineUntil;

  return (
    <div className="my-7">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="text-xl font-semibold tracking-tight md:text-3xl">
          {toggleForm
            ? paymentData
              ? t("list.editPayment")
              : t("dashboard.newPayment")
            : t("dashboard.payments")}
        </h2>
        {!toggleForm && (
          <div className="flex gap-2">
            <Button
              variant="success"
              size="icon"
              onClick={() => setToggleForm(!toggleForm)}
              title={t("dashboard.addNew")}
              aria-label={t("dashboard.addNew")}
              type="button"
            >
              <CreateIcon stroke="currentColor" />
            </Button>
            <Button
              variant="outline"
              size="icon"
              className="hidden md:inline-flex"
              onClick={() => setToggleFilters(true)}
              title={t("dashboard.filters")}
              aria-label={t("dashboard.filters")}
              type="button"
            >
              <FilterIcon stroke="currentColor" />
            </Button>
            <Button
              variant="outline"
              size="icon"
              className={hasFilters ? "hidden md:inline-flex" : "hidden"}
              onClick={() => handleClearFilters()}
              title={t("dashboard.clearFilters")}
              aria-label={t("dashboard.clearFilters")}
              type="button"
            >
              <ResetFilterIcon stroke="currentColor" />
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
          <div className="-my-1 mb-3 flex flex-nowrap gap-2 overflow-x-auto py-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:hidden">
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
                  className={`inline-flex min-h-9 shrink-0 items-center whitespace-nowrap rounded-md border px-3 text-sm font-medium md:min-h-8 ${
                    active
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-card text-foreground hover:bg-muted"
                  }`}
                >
                  {t(filter.labelKey)}
                </button>
              );
            })}
          </div>
          {loading ? (
            <PaymentSkeleton label={t("dashboard.loading")} />
          ) : loadError ? (
            <div
              role="alert"
              className="flex flex-col items-center gap-3 rounded-xl border border-border bg-card p-6 text-center"
            >
              <p className="font-semibold">{t("dashboard.loadError")}</p>
              <p className="text-sm text-muted-foreground">{loadError}</p>
              <Button
                variant="primary"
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
              pagination={pagination}
              onPageChange={handlePageChange}
              pageSize={pagination.pageSize}
            />
          ) : hasActiveFilters ? (
            <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-border px-6 py-16 text-center">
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
            <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-border px-6 py-16 text-center">
              <p className="text-base font-medium">
                {t("dashboard.emptyTitle")}
              </p>
              <p className="max-w-xs text-sm text-muted-foreground">
                {t("dashboard.emptyBody")}
              </p>
              <Button
                variant="primary"
                type="button"
                onClick={() => setToggleForm(true)}
              >
                {t("dashboard.addPayment")}
              </Button>
            </div>
          )}
        </>
      )}
      <FilterModal
        isOpen={toggleFilters}
        onClose={() => setToggleFilters(false)}
        filters={filters}
        setFilters={setFilters}
      />
    </div>
  );
};

export default PaymentContainer;
