import { useState, useEffect } from "react";
import PropTypes from "prop-types";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faArrowLeft } from "@fortawesome/free-solid-svg-icons";
import { Button } from "./ui/button";
import SelectMenu from "./ui/select-menu";
import { useLanguage } from "../hooks/useLanguage";
import { useCatalog } from "../hooks/useCatalog";

const labelClass = "block text-[13px] font-medium text-muted-foreground";

const controlClass =
  "mt-1.5 h-12 w-full rounded-[14px] border border-input bg-field px-3.5 text-[15px] font-medium text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

const PaymentForm = ({
  paymentData,
  onSubmit,
  onCancel,
  submitting = false,
  error = "",
}) => {
  const { t, locale } = useLanguage();
  const { billNames, paymentMethods } = useCatalog();

  const initialData = {
    billName: "",
    paymentDeadline: "",
    amount: null,
    paymentDate: null,
    totalPaid: null,
    paymentMethod: null,
    description: "",
  };

  const [payment, setPayment] = useState(initialData);
  const [localError, setLocalError] = useState("");

  const handleChange = (e) => {
    setPayment({
      ...payment,
      [e.target.name]: e.target.value !== "" ? e.target.value : null,
    });
  };

  const setField = (field, value) => {
    setPayment((prev) => ({ ...prev, [field]: value === "" ? null : value }));
    if (field === "billName" && value) setLocalError("");
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!payment.billName) {
      setLocalError(t("form.billRequired"));
      return;
    }
    setLocalError("");
    // "Otro" is a placeholder, not a bill name: store the real name so the
    // per-month uniqueness rule applies to it (see 004 migration backfill).
    const realName =
      payment.billName === "Otro"
        ? String(payment.description || "").trim()
        : payment.billName;
    const newPayment = {
      ...payment,
      ...(realName && realName !== payment.billName
        ? { billName: realName }
        : {}),
      ...(payment.paymentDate
        ? { totalPaid: payment.totalPaid || payment.amount }
        : {}),
    };
    onSubmit(newPayment);
  };

  useEffect(() => {
    if (paymentData) {
      setPayment(paymentData);
    }
  }, [paymentData]);

  const billOptions = [
    { value: "", label: t("config.selectOption") },
    ...billNames.map((option) => ({ value: option.value, label: option.name })),
  ];

  const methodOptions = [
    { value: "", label: t("config.selectOption") },
    ...paymentMethods.map((option) => ({ value: option.value, label: option.name })),
  ];

  const shownError = error || localError;

  return (
    <div className="fixed inset-0 z-30 overflow-y-auto bg-background md:static md:z-auto md:mx-auto md:my-6 md:max-w-xl md:overflow-visible md:rounded-2xl md:border md:border-border md:bg-card">
      <div className="flex items-center justify-between px-4 py-3 md:hidden">
        <button
          type="button"
          onClick={onCancel}
          aria-label={t("form.back")}
          className="inline-flex size-10 items-center justify-center rounded-full text-foreground hover:bg-muted"
        >
          <FontAwesomeIcon
            icon={faArrowLeft}
            aria-hidden="true"
            style={{ fontSize: "20px" }}
          />
        </button>
        <h2 className="text-base font-semibold tracking-tight">
          {paymentData ? t("list.editPayment") : t("dashboard.newPayment")}
        </h2>
        <span className="w-10" aria-hidden="true" />
      </div>

      <form
        onSubmit={handleSubmit}
        className="flex flex-col gap-4 px-4 pb-32 pt-2 md:px-6 md:pb-6 md:pt-6"
      >
        <div>
          <span className={labelClass} id="payment-bill-label">
            {t("config.billName")}
          </span>
          <SelectMenu
            id="payment-bill"
            labelId="payment-bill-label"
            value={payment.billName || ""}
            options={billOptions}
            onChange={(value) => setField("billName", value)}
            placeholder={t("config.selectOption")}
            className="mt-1.5"
          />
        </div>

        {payment.billName === "Otro" && (
          <label className={labelClass}>
            {t("config.description")}
            <input
              type="text"
              name="description"
              value={payment.description}
              onChange={handleChange}
              className={controlClass}
              required={payment.billName === "Otro"}
            />
          </label>
        )}

        <label className={labelClass}>
          {t("config.amount")}
          <input
            type="number"
            name="amount"
            step={0.01}
            min={0}
            value={payment.amount || ""}
            onChange={handleChange}
            className={`${controlClass} tabular-nums`}
            required
          />
        </label>

        <div className="grid grid-cols-2 gap-3 max-[359px]:grid-cols-1">
          <label className={labelClass}>
            {t("config.paymentDeadline")}
            <input
              type="date"
              name="paymentDeadline"
              value={payment.paymentDeadline}
              onChange={handleChange}
              className={controlClass}
              required
            />
          </label>

          <div>
            <span className={labelClass} id="payment-method-label">
              {t("config.paymentMethod")}
            </span>
            <SelectMenu
              id="payment-method"
              labelId="payment-method-label"
              value={payment.paymentMethod || ""}
              options={methodOptions}
              onChange={(value) => setField("paymentMethod", value)}
              placeholder={t("config.selectOption")}
              className="mt-1.5"
            />
          </div>
        </div>

        <label className={labelClass}>
          {t("config.paymentDate")}
          <input
            type="datetime-local"
            name="paymentDate"
            value={
              payment.paymentDate
                ? payment.paymentDate.toLocaleString(locale)
                : ""
            }
            onChange={handleChange}
            className={controlClass}
          />
        </label>

        <label className={labelClass}>
          {t("config.totalPaid")}
          <input
            type="number"
            name="totalPaid"
            min={0}
            step={0.01}
            value={payment.totalPaid || ""}
            onChange={handleChange}
            aria-describedby="payment-total-paid-hint"
            className={`${controlClass} tabular-nums`}
          />
          <span
            id="payment-total-paid-hint"
            className="mt-1.5 block text-xs font-normal text-muted-foreground"
          >
            {t("form.totalPaidHint")}
          </span>
        </label>

        {shownError && (
          <p role="alert" className="text-sm text-danger">
            {shownError}
          </p>
        )}

        <div className="fixed inset-x-0 bottom-0 z-10 grid grid-cols-2 gap-3 border-t border-border bg-background px-4 pb-5 pt-3 md:static md:mt-2 md:border-0 md:bg-transparent md:p-0">
          <Button
            variant="outline"
            type="button"
            onClick={onCancel}
            className="h-[52px] rounded-2xl text-[15px] font-semibold"
          >
            {t("form.cancel")}
          </Button>
          <Button
            variant="accent"
            type="submit"
            disabled={submitting}
            className="h-[52px] rounded-2xl text-[15px]"
          >
            {submitting
              ? t("form.sending")
              : paymentData
                ? t("form.saveChanges")
                : t("form.send")}
          </Button>
        </div>
      </form>
    </div>
  );
};

PaymentForm.propTypes = {
  paymentData: PropTypes.object,
  onSubmit: PropTypes.func,
  onCancel: PropTypes.func,
  submitting: PropTypes.bool,
  error: PropTypes.string,
};

export default PaymentForm;
