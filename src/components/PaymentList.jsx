import { useEffect, useMemo, useState } from "react";
import PropTypes from "prop-types";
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
  formatDate,
  formatMoney,
  formatPaymentDate,
  isoToday,
  paymentStatus,
  statusStyles,
} from "../utils/utils";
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
import PaymentCard from "./PaymentCard";

const displayName = (payment) =>
  payment.billName === "Otro"
    ? payment.description
    : billNameList.find((r) => r.value === payment.billName)?.name;

const PaymentList = ({
  payments = [],
  onEdit,
  onDelete,
  pagination = { page: 1, totalPages: 1, totalItems: 0 },
  onPageChange,
  pageSize = 10,
}) => {
  const { t, locale } = useLanguage();
  const [openCardId, setOpenCardId] = useState(null);
  const todayISO = isoToday();

  const { totalAmount, totalPaid } = useMemo(
    () => ({
      totalAmount: payments.reduce(
        (acc, payment) => acc + Number(payment.amount || 0),
        0,
      ),
      totalPaid: payments.reduce(
        (acc, payment) => acc + Number(payment.totalPaid || 0),
        0,
      ),
    }),
    [payments],
  );

  const { page = 1, totalPages = 1, totalItems = 0 } = pagination;
  const startItem = Math.min((page - 1) * pageSize + 1, totalItems);
  const endItem = Math.min(page * pageSize, totalItems);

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

  const handleToggleCard = (id) =>
    setOpenCardId((current) => (current === id ? null : id));

  const renderPagination = () => (
    <div className="flex flex-col items-center space-y-3 p-2 sm:flex-row sm:items-center sm:justify-between sm:space-y-0">
      <div className="text-center text-sm text-muted-foreground sm:text-left">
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

  // Render the records: cards on small screens, table from md up
  return (
    <div className="flex flex-col space-y-4">
      <div className="flex flex-col gap-4 md:hidden">
        <div className="flex items-baseline justify-between px-0.5">
          <h3 className="text-base font-semibold tracking-tight">
            {t("dashboard.bills")}
          </h3>
          <span className="text-[13px] tabular-nums text-muted-foreground">
            {totalItems}
          </span>
        </div>
        <div className="flex flex-col gap-[18px]">
          {payments.map((payment) => (
            <PaymentCard
              key={payment.id}
              payment={payment}
              expanded={openCardId === payment.id}
              onToggle={handleToggleCard}
              onEdit={onEdit}
              onDelete={onDelete}
            />
          ))}
        </div>
      </div>

      <div className="hidden rounded-2xl border border-border bg-card text-card-foreground md:block">
        <Table>
          <TableHeader className="border-b border-border">
            <TableRow className="text-center hover:bg-transparent">
              <TableHead className="text-center">{t("list.colBillName")}</TableHead>
              <TableHead className="text-center">{t("list.colStatus")}</TableHead>
              <TableHead className="text-center">{t("list.colDeadline")}</TableHead>
              <TableHead className="text-center">{t("list.colAmount")}</TableHead>
              <TableHead className="text-center">{t("list.colPaymentDate")}</TableHead>
              <TableHead className="text-center">{t("list.colTotalPaid")}</TableHead>
              <TableHead className="text-center">
                {t("list.colPaymentMethod")}
              </TableHead>
              <TableHead className="text-center">{t("list.colActions")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {payments.length > 0 ? (
              payments.map((payment) => {
                const styles = statusStyles[paymentStatus(payment, todayISO)];
                return (
                  <TableRow
                    key={payment.id}
                    className="border-b border-border last:border-0 hover:bg-muted/40"
                  >
                    <TableCell className="font-semibold">
                      {displayName(payment)}
                    </TableCell>
                    <TableCell className="text-center">
                      <span
                        className={`inline-flex h-[26px] items-center rounded-full px-2.5 text-xs font-semibold ${styles.tag}`}
                      >
                        {t(styles.labelKey)}
                      </span>
                    </TableCell>
                    <TableCell className="text-center tabular-nums">
                      {formatDate(payment.paymentDeadline, locale)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {formatMoney(payment.amount, locale)}
                    </TableCell>
                    <TableCell className="tabular-nums">
                      {formatPaymentDate(payment.paymentDate, locale)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {formatMoney(payment.totalPaid, locale)}
                    </TableCell>
                    <TableCell>{payment.paymentMethod || ""}</TableCell>
                    <TableCell className="w-[120px] p-0">
                      <div className="flex justify-center gap-1">
                        <Button
                          variant="ghost"
                          size="iconSm"
                          onClick={() => onEdit(payment)}
                          aria-label={t("list.editPayment")}
                          type="button"
                          className="text-muted-foreground/75 hover:text-foreground"
                        >
                          <EditIcon
                            className="size-[18px]"
                            stroke="currentColor"
                          />
                        </Button>
                        <Button
                          variant="ghost"
                          size="iconSm"
                          onClick={() => onDelete(payment.id)}
                          aria-label={t("list.deletePayment")}
                          type="button"
                          className="text-muted-foreground/75 hover:text-danger"
                        >
                          <DeleteIcon
                            className="size-[18px]"
                            stroke="currentColor"
                          />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })
            ) : (
              <TableRow>
                <TableCell colSpan={8} className="h-24 text-center">
                  {t("list.noResults")}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
          <tfoot
            aria-live="polite"
            className="border-t border-border bg-muted/40 font-semibold"
          >
            <TableRow className="hover:bg-transparent">
              <TableCell>{t("list.total")}</TableCell>
              <TableCell />
              <TableCell />
              <TableCell className="text-right tabular-nums">
                {formatMoney(totalAmount, locale)}
              </TableCell>
              <TableCell />
              <TableCell className="text-right tabular-nums">
                {formatMoney(totalPaid, locale)}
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
