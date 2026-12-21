import PropTypes from "prop-types";
import { useLanguage } from "../hooks/useLanguage";
import { useCatalog } from "../hooks/useCatalog";

const billDisplayName = (bill, billNames) => {
  if (bill.billName === "Otro") return bill.description || bill.billName;
  const match = billNames.find((item) => item.value === bill.billName);
  return match ? match.name : bill.billName;
};

const DueReminders = ({ buckets = [] }) => {
  const { t } = useLanguage();
  const { billNames } = useCatalog();
  const visibleBuckets = buckets.filter(
    (bucket) => Array.isArray(bucket.bills) && bucket.bills.length > 0,
  );

  if (visibleBuckets.length === 0) return null;

  return (
    <section
      aria-label={t("reminders.title")}
      className="mt-4 rounded-2xl border-[1.5px] border-border bg-card p-4 md:rounded-[20px] md:px-[18px]"
    >
      <h2 className="text-base font-semibold tracking-tight">
        {t("reminders.title")}
      </h2>
      <div className="mt-3 grid gap-2.5 md:grid-cols-3 md:gap-3">
        {visibleBuckets.map((bucket) => (
          <div
            key={bucket.id}
            className="rounded-2xl border border-border bg-card p-3"
          >
            <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              {t(`reminders.${bucket.id}`)}
            </h3>
            <ul className="mt-1.5 flex flex-col gap-1">
              {bucket.bills.map((bill, index) => (
                <li
                  key={`${bucket.id}-${bill.id ?? index}`}
                  className="text-sm font-medium"
                >
                  {billDisplayName(bill, billNames)}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
};

DueReminders.propTypes = {
  buckets: PropTypes.arrayOf(
    PropTypes.shape({
      id: PropTypes.string,
      bills: PropTypes.arrayOf(
        PropTypes.shape({
          id: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
          billName: PropTypes.string,
          description: PropTypes.string,
        }),
      ),
    }),
  ),
};

export default DueReminders;
