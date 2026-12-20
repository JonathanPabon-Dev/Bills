import { useState, useEffect } from "react";
import PropTypes from "prop-types";
import { billNameList, methodsList } from "../utils/utils";
import { Button } from "./ui/button";
import { useLanguage } from "../hooks/useLanguage";

const fieldClass =
  "mt-1 w-full rounded-md border border-input bg-field px-3 py-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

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

  const handleCancel = () => {
    onCancel();
  };

  useEffect(() => {
    if (paymentData) {
      setPayment(paymentData);
    }
  }, [paymentData]);

  return (
    <>
      <form onSubmit={handleSubmit} className="my-4 flex flex-col gap-3">
        <label className="block text-sm font-medium">
          {t("config.billName")}
          <select
            name="billName"
            value={payment.billName}
            onChange={handleChange}
            className={fieldClass}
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
          <label className="block text-sm font-medium">
            {t("config.description")}
            <input
              type="text"
              name="description"
              value={payment.description}
              onChange={handleChange}
              className={fieldClass}
              required={payment.billName === "Otro"}
            />
          </label>
        )}

        <label className="block text-sm font-medium">
          {t("config.paymentDeadline")}
          <input
            type="date"
            name="paymentDeadline"
            value={payment.paymentDeadline}
            onChange={handleChange}
            className={fieldClass}
            required
          />
        </label>

        <label className="block text-sm font-medium">
          {t("config.amount")}
          <input
            type="number"
            name="amount"
            step={0.01}
            min={0}
            value={payment.amount || ""}
            onChange={handleChange}
            className={fieldClass}
            required
          />
        </label>

        <label className="block text-sm font-medium">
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
            className={fieldClass}
          />
        </label>

        <label className="block text-sm font-medium">
          {t("config.totalPaid")}
          <input
            type="number"
            name="totalPaid"
            min={0}
            step={0.01}
            value={payment.totalPaid || ""}
            onChange={handleChange}
            className={fieldClass}
          />
        </label>

        <label className="block text-sm font-medium">
          {t("config.paymentMethod")}
          <select
            name="paymentMethod"
            value={payment.paymentMethod || ""}
            onChange={handleChange}
            className={fieldClass}
          >
            <option value="">{t("config.selectOption")}</option>
            {methodsList.map((option) => (
              <option key={option.value} value={option.value}>
                {option.name}
              </option>
            ))}
          </select>
        </label>

        {error && (
          <p role="alert" className="text-sm text-red-500">
            {error}
          </p>
        )}
        <div className="mt-3 flex justify-end gap-3">
          <Button variant="muted" type="button" onClick={handleCancel}>
            {t("form.cancel")}
          </Button>
          <Button variant="primary" type="submit" disabled={submitting}>
            {submitting
              ? t("form.sending")
              : paymentData
                ? t("form.saveChanges")
                : t("form.send")}
          </Button>
        </div>
      </form>
    </>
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
