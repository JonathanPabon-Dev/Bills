import { useEffect, useState } from "react";
import PropTypes from "prop-types";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faCalendarDays,
  faEllipsisVertical,
  faHandHoldingDollar,
} from "@fortawesome/free-solid-svg-icons";
// Pagination is handled by the parent component
import {
  EditIcon,
  DeleteIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ChevronDoubleLeftIcon,
  ChevronDoubleRightIcon,
} from "../assets/Icons";
import { billNameList } from "../utils/utils";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "./ui/table";
import { Button } from "./ui/button";
import { useLanguage } from "../hooks/useLanguage";

const PaymentList = ({
  payments = [],
  onEdit,
  onDelete,
  pagination = { page: 1, totalPages: 1, totalItems: 0 },
  onPageChange,
  pageSize = 10,
}) => {
  const { t, locale } = useLanguage();
  const [openMenuId, setOpenMenuId] = useState(null);
  const [openCardId, setOpenCardId] = useState(null);
  const [totalAmount, setTotalAmount] = useState(0);
  const [totalPaid, setTotalPaid] = useState(0);

  // Calcular totales
  useEffect(() => {
    const accAmount = payments.reduce(
      (acc, payment) => acc + payment.amount,
      0,
    );
    const accPaid = payments.reduce(
      (acc, payment) => acc + (payment.totalPaid || 0),
      0,
    );
    setTotalAmount(accAmount);
    setTotalPaid(accPaid);
  }, [payments]);

  const { page = 1, totalPages = 1, totalItems = 0 } = pagination;  const startItem = Math.min((page - 1) * pageSize + 1, totalItems);
  const endItem = Math.min(page * pageSize, totalItems);

  // Pagination is handled by the parent component through onPageChange

  const handlePageChange = (newPage) => {
    const pageNumber = Math.max(1, Math.min(newPage, totalPages));
    if (pageNumber !== page) {
      onPageChange(pageNumber);
    }
  };

  useEffect(() => {
    if (!openCardId) return;
    const handleKeyDown = (event) => {
      if (event.key === "Escape") setOpenCardId(null);
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [openCardId]);

  useEffect(() => {
    if (!openMenuId) return;
    const handlePointerDown = (event) => {
      if (!event.target.closest("[data-card-menu]")) setOpenMenuId(null);
    };
    const handleKeyDown = (event) => {
      if (event.key === "Escape") setOpenMenuId(null);
    };
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [openMenuId]);

  const renderPagination = () => (
    <div className="flex flex-col items-center space-y-3 p-2 sm:flex-row sm:items-center sm:justify-between sm:space-y-0">
      <div className="text-muted-foreground text-center text-sm sm:text-left">
        {t("list.showing", {
          from: startItem,
          to: endItem,
          total: totalItems,
        })}
      </div>
      <div className="flex items-center space-x-2">
        <Button
          variant="outline"
          size="iconSm"
          onClick={() => handlePageChange(1)}
          disabled={page <= 1}
          aria-label={t("list.firstPage")}
          type="button"
        >
          <ChevronDoubleLeftIcon className="size-4" />
        </Button>
        <Button
          variant="outline"
          size="iconSm"
          onClick={() => handlePageChange(page - 1)}
          disabled={page <= 1}
          aria-label={t("list.previousPage")}
          type="button"
        >
          <ChevronLeftIcon className="size-4" />
        </Button>
        <span className="px-2 text-sm">
          {t("list.pageOf", { page, totalPages })}
        </span>
        <Button
          variant="outline"
          size="iconSm"
          onClick={() => handlePageChange(page + 1)}
          disabled={page >= totalPages}
          aria-label={t("list.nextPage")}
          type="button"
        >
          <ChevronRightIcon className="size-4" />
        </Button>
        <Button
          variant="outline"
          size="iconSm"
          onClick={() => handlePageChange(totalPages)}
          disabled={page >= totalPages}
          aria-label={t("list.lastPage")}
          type="button"
        >
          <ChevronDoubleRightIcon className="size-4" />
        </Button>
      </div>
    </div>
  );

  const displayName = (payment) =>
    payment.billName === "Otro"
      ? payment.description
      : billNameList.find((r) => r.value === payment.billName)?.name;

  const parseLocalDate = (value) => {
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
      const dateTime = /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})/.exec(
        value,
      );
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

  const formatDate = (value) => {
    const date = parseLocalDate(value);
    if (!date) return value ? String(value) : "";
    return date.toLocaleDateString(locale, {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  };

  const formatPaymentDate = (value) => {
    const date = parseLocalDate(value);
    if (!date) return value ? String(value) : "";
    return `${formatDate(date)} ${date.toLocaleTimeString(locale, {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    })}`;
  };

  const formatMoney = (value) => `$${Number(value || 0).toLocaleString(locale)}`;

  const now = new Date();
  const todayISO = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;

  // Render the records: cards on small screens, table from md up
  return (
    <div className="flex flex-col space-y-4">
      <div className="flex flex-col gap-3 md:hidden">
        {payments.length > 0 && (
          <dl
            aria-live="polite"
            className="flex flex-wrap gap-x-6 gap-y-1 px-1 text-sm"
          >
            <div className="flex gap-1.5">
              <dt className="text-muted-foreground">{t("list.total")}</dt>
              <dd className="font-medium tabular-nums">{formatMoney(totalAmount)}</dd>
            </div>
            <div className="flex gap-1.5">
              <dt className="text-muted-foreground">{t("list.totalPaid")}</dt>
              <dd className="font-medium tabular-nums">{formatMoney(totalPaid)}</dd>
            </div>
          </dl>
        )}
        {payments.map((payment) => {
          const amount = Number(payment.amount || 0);
          const paid = Number(payment.totalPaid || 0);
          const isPaid = amount > 0 && paid >= amount;
          const isPartial = paid > 0 && !isPaid;
          const isOverdue =
            !isPaid &&
            Boolean(payment.paymentDeadline) &&
            String(payment.paymentDeadline).slice(0, 10) < todayISO;
          const status = isPaid
            ? { label: t("list.statusPaid"), className: "bg-success/10 text-success" }
            : isOverdue
              ? { label: t("list.statusOverdue"), className: "bg-danger/10 text-danger" }
              : isPartial
                ? { label: t("list.statusPartial"), className: "bg-primary/10 text-primary" }
                : {
                    label: t("list.statusPending"),
                    className: "bg-muted text-muted-foreground",
                  };
          const name = displayName(payment);
          const expanded = openCardId === payment.id;
          const detailsId = `payment-details-${payment.id}`;
          const paidMeta =
            isPaid && payment.paymentDate
              ? formatDate(payment.paymentDate)
              : isPartial
                ? formatMoney(paid)
                : null;
          return (
            <article
              key={payment.id}
              className="relative rounded-xl border border-border bg-card"
            >
              <button
                type="button"
                onClick={() =>
                  setOpenCardId((id) => (id === payment.id ? null : payment.id))
                }
                aria-expanded={expanded}
                aria-controls={detailsId}
                className="w-full rounded-xl p-4 text-left"
              >
                <span className="block truncate pr-8 text-base font-semibold">
                  {name}
                </span>
                <span
                  className={`mt-2 inline-block rounded-full px-2.5 py-1 text-xs font-medium ${status.className}`}
                >
                  {status.label}
                </span>
                <span className="mt-3 block text-3xl font-bold tracking-tight tabular-nums">
                  {formatMoney(amount)}
                </span>
                <span className="mt-1.5 flex items-center justify-between gap-3 text-sm text-muted-foreground">
                  <span className="flex min-w-0 items-center gap-1.5">
                    <FontAwesomeIcon
                      icon={faCalendarDays}
                      aria-hidden="true"
                      className="shrink-0"
                    />
                    <span className="sr-only">{t("list.dueShort")}</span>
                    <span className="truncate tabular-nums">
                      {formatDate(payment.paymentDeadline)}
                    </span>
                  </span>
                  {paidMeta && (
                    <span className="flex min-w-0 items-center gap-1.5">
                      <FontAwesomeIcon
                        icon={faHandHoldingDollar}
                        aria-hidden="true"
                        className="shrink-0"
                      />
                      <span className="sr-only">{t("list.paidShort")}</span>
                      <span className="truncate tabular-nums">
                        {paidMeta}
                      </span>
                    </span>
                  )}
                </span>
                <span className="mt-1.5 flex justify-center text-muted-foreground">
                  <ChevronRightIcon
                    className={`size-4 transition-transform duration-200 motion-reduce:transition-none ${
                      expanded ? "-rotate-90" : "rotate-90"
                    }`}
                  />
                </span>
              </button>

              <div className="absolute right-2 top-2" data-card-menu>
                <Button
                  variant="ghost"
                  size="iconSm"
                  type="button"
                  onClick={() =>
                    setOpenMenuId((id) =>
                      id === payment.id ? null : payment.id,
                    )
                  }
                  aria-haspopup="menu"
                  aria-expanded={openMenuId === payment.id}
                  aria-label={t("list.colActions")}
                  className="text-muted-foreground/60 hover:text-foreground"
                >
                  <FontAwesomeIcon
                    icon={faEllipsisVertical}
                    aria-hidden="true"
                    style={{ fontSize: "18px" }}
                  />
                </Button>
                {openMenuId === payment.id && (
                  <div
                    role="menu"
                    aria-label={t("list.colActions")}
                    className="absolute right-0 top-full z-20 mt-1 w-40 overflow-hidden rounded-md border border-border bg-card py-1 shadow-lg"
                  >
                    <button
                      type="button"
                      role="menuitem"
                      className="flex w-full px-3 py-2.5 text-left text-sm hover:bg-muted"
                      onClick={() => {
                        setOpenMenuId(null);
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
                        setOpenMenuId(null);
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
                  expanded
                    ? "grid-rows-[1fr] opacity-100"
                    : "grid-rows-[0fr] opacity-0"
                }`}
              >
                <div className="overflow-hidden">
                  <div className="mx-4 border-t border-border py-4">
                    <div className="flex items-center justify-between rounded-md bg-muted px-3 py-2.5 text-sm">
                      <span className="text-muted-foreground">
                        {t("list.paid")}
                      </span>
                      <span className="font-semibold tabular-nums">
                        {formatMoney(paid)}
                      </span>
                    </div>
                    <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
                      <div>
                        <dt className="text-muted-foreground">
                          {t("list.paymentDate")}
                        </dt>
                        <dd className="mt-0.5 font-medium tabular-nums">
                          {formatPaymentDate(payment.paymentDate) || "—"}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-muted-foreground">
                          {t("list.dueDate")}
                        </dt>
                        <dd className="mt-0.5 font-medium tabular-nums">
                          {formatDate(payment.paymentDeadline)}
                        </dd>
                      </div>
                      <div className="col-span-2">
                        <dt className="text-muted-foreground">
                          {t("list.paymentMethod")}
                        </dt>
                        <dd className="mt-0.5 font-medium">
                          {payment.paymentMethod || "—"}
                        </dd>
                      </div>
                    </dl>
                  </div>
                </div>
              </div>
            </article>
          );
        })}

      </div>
      <div className="hidden rounded-xl border border-border bg-card text-card-foreground md:block">
        <Table>
          <TableHeader className="border-b border-border">
            <TableRow className="text-center">
              <TableHead className="text-center">{t("list.colBillName")}</TableHead>
              <TableHead className="text-center">{t("list.colDeadline")}</TableHead>
              <TableHead className="text-center">{t("list.colAmount")}</TableHead>
              <TableHead className="text-center">{t("list.colPaymentDate")}</TableHead>
              <TableHead className="text-center">{t("list.colTotalPaid")}</TableHead>
              <TableHead className="text-center">{t("list.colPaymentMethod")}</TableHead>
              <TableHead className="text-center">{t("list.colActions")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {payments.length > 0 ? (
              payments.map((payment) => (
                <TableRow
                  key={payment.id}
                  className="border-b border-border last:border-0 hover:bg-muted/40"
                >
                  <TableCell className="font-medium">
                    <div>{displayName(payment)}</div>
                  </TableCell>
                  <TableCell className="text-center">
                    {formatDate(payment.paymentDeadline)}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {formatMoney(payment.amount)}
                  </TableCell>
                  <TableCell>
                    {formatPaymentDate(payment.paymentDate)}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {formatMoney(payment.totalPaid)}
                  </TableCell>
                  <TableCell>{payment.paymentMethod || ""}</TableCell>
                  <TableCell className="w-[120px] p-0">
                    <div className="flex justify-center gap-2">
                      <Button
                        variant="primary"
                        size="iconSm"
                        onClick={() => onEdit(payment)}
                        aria-label={t("list.editPayment")}
                        type="button"
                      >
                        <EditIcon className="size-[18px]" stroke="currentColor" />
                      </Button>
                      <Button
                        variant="danger"
                        size="iconSm"
                        onClick={() => onDelete(payment.id)}
                        aria-label={t("list.deletePayment")}
                        type="button"
                      >
                        <DeleteIcon className="size-[18px]" stroke="currentColor" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={7} className="h-24 text-center">
                  {t("list.noResults")}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
          <tfoot aria-live="polite" className="border-t border-border bg-muted/30 font-semibold">
            <TableRow>
              <TableCell>{t("list.total")}</TableCell>
              <TableCell />
              <TableCell className="text-right tabular-nums">
                <div>{formatMoney(totalAmount)}</div>
              </TableCell>
              <TableCell />
              <TableCell className="text-right tabular-nums">
                <div>{formatMoney(totalPaid)}</div>
              </TableCell>
              <TableCell colSpan={2} />
            </TableRow>
          </tfoot>
        </Table>
      </div>
      {totalPages > 1 && renderPagination()}
    </div>
  );
};

PaymentList.propTypes = {
  payments: PropTypes.arrayOf(PropTypes.object).isRequired,
  onEdit: PropTypes.func.isRequired,
  onDelete: PropTypes.func.isRequired,
  pagination: PropTypes.shape({
    page: PropTypes.number,
    totalPages: PropTypes.number,
    totalItems: PropTypes.number,
  }),
  onPageChange: PropTypes.func.isRequired,
  pageSize: PropTypes.number,
};

export default PaymentList;
