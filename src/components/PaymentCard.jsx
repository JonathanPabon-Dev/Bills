import { useEffect, useState } from "react";
import PropTypes from "prop-types";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faCalendarDays,
  faEllipsisVertical,
  faHandHoldingDollar,
} from "@fortawesome/free-solid-svg-icons";
import { ChevronRightIcon } from "../assets/Icons";
import {
  formatDate,
  formatMoney,
  formatPaymentDate,
  isoToday,
  paymentStatus,
  statusStyles,
} from "../utils/utils";
import { Button } from "./ui/button";
import { useLanguage } from "../hooks/useLanguage";
import { useCatalog } from "../hooks/useCatalog";

const displayName = (payment, billNames) =>
  payment.billName === "Otro"
    ? payment.description
    : billNames.find((r) => r.value === payment.billName)?.name ||
      payment.billName;

const PaymentCard = ({ payment, expanded, onToggle, onEdit, onDelete, onMarkPaid, isMarking = false }) => {
  const { t, locale } = useLanguage();
  const { billNames } = useCatalog();
  const [openMenu, setOpenMenu] = useState(false);

  useEffect(() => {
    if (!openMenu) return;
    const handlePointerDown = (event) => {
      if (!event.target.closest("[data-card-menu]")) setOpenMenu(false);
    };
    const handleKeyDown = (event) => {
      if (event.key === "Escape") setOpenMenu(false);
    };
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [openMenu]);

  const amount = Number(payment.amount || 0);
  const paid = Number(payment.totalPaid || 0);
  const status = paymentStatus(payment, isoToday());
  const styles = statusStyles[status];
  const percent = amount > 0 ? Math.min(100, Math.round((paid / amount) * 100)) : 0;
  const detailsId = `payment-details-${payment.id}`;
  const paidMeta =
    status === "paid" && payment.paymentDate
      ? formatDate(payment.paymentDate, locale)
      : status === "partial"
        ? formatMoney(paid, locale)
        : null;

  return (
    <article
      className={`relative rounded-3xl border-[1.5px] bg-card p-4 text-card-foreground ${styles.border}`}
    >
      <button
        type="button"
        onClick={() => onToggle(payment.id)}
        aria-expanded={expanded}
        aria-controls={detailsId}
        className="w-full rounded-3xl text-left"
      >
        <span className="block truncate pr-28 text-base font-semibold tracking-tight">
          {displayName(payment, billNames)}
        </span>
        <span className="mb-1 mt-0.5 block text-[26px] font-bold leading-tight tracking-tight tabular-nums">
          {formatMoney(amount, locale)}
        </span>
        <span className="flex items-center justify-between gap-3 text-[13px] font-medium text-muted-foreground">
          <span className="flex min-w-0 items-center gap-1.5">
            <FontAwesomeIcon
              icon={faCalendarDays}
              aria-hidden="true"
              className="shrink-0"
            />
            <span className="sr-only">{t("list.dueShort")}</span>
            <span className="truncate tabular-nums">
              {formatDate(payment.paymentDeadline, locale)}
            </span>
          </span>
          {paidMeta && (
            <span className="flex min-w-0 items-center justify-end gap-1.5">
              <FontAwesomeIcon
                icon={faHandHoldingDollar}
                aria-hidden="true"
                className="shrink-0"
              />
              <span className="sr-only">{t("list.paidShort")}</span>
              <span className="truncate text-right tabular-nums">{paidMeta}</span>
            </span>
          )}
        </span>
        {status === "partial" && (
          <span
            role="img"
            aria-label={t("list.partialProgressAria", { percent })}
            className="mt-2.5 flex h-1.5 w-full overflow-hidden rounded-full bg-muted"
          >
            <span
              className={`h-full rounded-full ${styles.bar}`}
              style={{ width: `${percent}%` }}
            />
          </span>
        )}
        <span className="mt-1.5 flex justify-center text-muted-foreground/70">
          <ChevronRightIcon
            className={`size-4 transition-transform duration-200 motion-reduce:transition-none ${
              expanded ? "-rotate-90" : "rotate-90"
            }`}
          />
        </span>
      </button>

      <div
        className="absolute right-2 top-2 flex items-center gap-1"
        data-card-menu
      >
        <span
          className={`inline-flex h-6 items-center rounded-full px-2.5 text-xs font-semibold tracking-wide ${styles.tag}`}
        >
          {t(styles.labelKey)}
        </span>
        <Button
          variant="ghost"
          size="iconSm"
          type="button"
          onClick={() => setOpenMenu((open) => !open)}
          aria-haspopup="menu"
          aria-expanded={openMenu}
          aria-label={t("list.colActions")}
          className="rounded-full text-muted-foreground/60 hover:text-foreground"
        >
          <FontAwesomeIcon
            icon={faEllipsisVertical}
            aria-hidden="true"
            style={{ fontSize: "18px" }}
          />
        </Button>
        {openMenu && (
          <div
            role="menu"
            aria-label={t("list.colActions")}
            className="absolute right-0 top-full z-20 mt-1 w-44 overflow-hidden rounded-xl border border-border bg-card py-1 shadow-lg"
          >
            {status !== "paid" && (
              <button
                type="button"
                role="menuitem"
                disabled={isMarking}
                className="flex w-full px-3 py-2.5 text-left text-sm hover:bg-muted disabled:opacity-50"
                onClick={() => {
                  setOpenMenu(false);
                  onMarkPaid(payment);
                }}
              >
                {t("list.markPaid")}
              </button>
            )}
            <button
              type="button"
              role="menuitem"
              className="flex w-full px-3 py-2.5 text-left text-sm hover:bg-muted"
              onClick={() => {
                setOpenMenu(false);
                onEdit(payment);
              }}
            >
              {t("list.editPayment")}
            </button>
            <div className="my-1 border-t border-border" />
            <button
              type="button"
              role="menuitem"
              className="flex w-full px-3 py-2.5 text-left text-sm font-medium text-danger hover:bg-danger/10"
              onClick={() => {
                setOpenMenu(false);
                onDelete(payment.id);
              }}
            >
              {t("list.deletePayment")}
            </button>
          </div>
        )}
      </div>

      <div
        id={detailsId}
        aria-hidden={!expanded}
        inert={expanded ? undefined : ""}
        className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out motion-reduce:transition-none ${
          expanded ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
        }`}
      >
        <div className="overflow-hidden">
          <div className="mt-4 border-t border-border pt-4">
            <div className="flex items-center justify-between rounded-xl bg-muted px-3 py-2.5 text-sm">
              <span className="text-muted-foreground">{t("list.paid")}</span>
              <span className="font-semibold tabular-nums">
                {formatMoney(paid, locale)}
              </span>
            </div>
            <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
              <div>
                <dt className="text-muted-foreground">{t("list.paymentDate")}</dt>
                <dd className="mt-0.5 font-semibold tabular-nums">
                  {formatPaymentDate(payment.paymentDate, locale) || "—"}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">{t("list.dueDate")}</dt>
                <dd className="mt-0.5 font-semibold tabular-nums">
                  {formatDate(payment.paymentDeadline, locale)}
                </dd>
              </div>
              <div className="col-span-2">
                <dt className="text-muted-foreground">
                  {t("list.paymentMethod")}
                </dt>
                <dd className="mt-0.5 font-semibold">
                  {payment.paymentMethod || "—"}
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </div>
    </article>
  );
};

PaymentCard.propTypes = {
  payment: PropTypes.object.isRequired,
  expanded: PropTypes.bool,
  onToggle: PropTypes.func.isRequired,
  onEdit: PropTypes.func.isRequired,
  onDelete: PropTypes.func.isRequired,
  onMarkPaid: PropTypes.func.isRequired,
  isMarking: PropTypes.bool,
};

export default PaymentCard;
