import { useState, useEffect } from "react";
import PropTypes from "prop-types";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faArrowLeft } from "@fortawesome/free-solid-svg-icons";
import { billNameList, methodsList } from "../utils/utils";
import { Button } from "./ui/button";
import { useLanguage } from "../hooks/useLanguage";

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

  const handleChange = (e) => {
    setPayment({
      ...payment,
      [e.target.name]: e.target.value !== "" ? e.target.value : null,
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const newPayment = payment.paymentDate
      ? { ...payment, totalPaid: payment.totalPaid || payment.amount }
      : payment;
    onSubmit(newPayment);
  };

  useEffect(() => {
    if (paymentData) {
      setPayment(paymentData);
    }
  }, [paymentData]);

  return (
    <div className="fixed inset-0 z-30 overflow-y-auto bg-background md:static md:z-auto md:mx-auto md:my-6 md:max-w-xl md:overflow-visible md:rounded-3xl md:border md:border-border md:bg-card">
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
        <label className={labelClass}>
          {t("config.billName")}
          <select
            name="billName"
            value={payment.billName}
            onChange={handleChange}
            className={controlClass}
            required
          >
            <option value="">{t("config.selectOption")}</option>
            {billNameList.map((option) => (
              <option key={option.value} value={option.value}>
                {option.name}
              </option>
            ))}
          </select>
        </label>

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
            className={`${controlClass} h-[60px] text-[26px] font-semibold tracking-tight tabular-nums`}
            required
          />
        </label>

        <div className="grid grid-cols-2 gap-3">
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

          <label className={labelClass}>
            {t("config.paymentMethod")}
            <select
              name="paymentMethod"
              value={payment.paymentMethod || ""}
              onChange={handleChange}
              className={controlClass}
            >
              <option value="">{t("config.selectOption")}</option>
              {methodsList.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.name}
                </option>
              ))}
            </select>
          </label>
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
            className={controlClass}
          />
          <span
            id="payment-total-paid-hint"
            className="mt-1.5 block text-xs font-normal text-muted-foreground"
          >
            {t("form.totalPaidHint")}
          </span>
        </label>

        {error && (
          <p role="alert" className="text-sm text-danger">
            {error}
          </p>
        )}

        <div className="fixed inset-x-0 bottom-0 z-10 grid grid-cols-[1fr_1.4fr] gap-3 border-t border-border bg-background px-4 pb-5 pt-3 md:static md:mt-2 md:grid-cols-2 md:border-0 md:bg-transparent md:p-0">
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
