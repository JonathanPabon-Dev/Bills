import { useEffect, useRef, useState } from "react";
import PropTypes from "prop-types";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faChevronLeft,
  faChevronRight,
} from "@fortawesome/free-solid-svg-icons";
import { Button } from "./ui/button";
import { useLanguage } from "../hooks/useLanguage";
import { currentMonthKey } from "../utils/utils";

const MONTH_INDEXES = Array.from({ length: 12 }, (_, index) => index);

const capitalize = (text) => `${text.charAt(0).toUpperCase()}${text.slice(1)}`;

const PeriodPicker = ({
  label,
  monthKey,
  onSelectMonth,
  onSelectAll,
  className = "",
  buttonClassName = "",
  panelClassName = "left-1/2 -translate-x-1/2",
}) => {
  const { t, locale } = useLanguage();
  const [open, setOpen] = useState(false);
  const [viewYear, setViewYear] = useState(() =>
    Number((monthKey || currentMonthKey()).slice(0, 4)),
  );
  const rootRef = useRef(null);
  const triggerRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (event) => {
      if (!rootRef.current?.contains(event.target)) setOpen(false);
    };
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const closeAndFocus = () => {
    setOpen(false);
    triggerRef.current?.focus();
  };

  const handleToggle = () => {
    if (!open) {
      setViewYear(Number((monthKey || currentMonthKey()).slice(0, 4)));
    }
    setOpen(!open);
  };

  return (
    <div className={`relative inline-flex ${className}`} ref={rootRef}>
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={t("periodPicker.triggerLabel", { period: label })}
        onClick={handleToggle}
        className={`inline-flex h-10 shrink-0 items-center whitespace-nowrap rounded-full bg-card px-4 text-sm font-medium text-foreground hover:bg-muted ${buttonClassName}`}
      >
        {label}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label={t("periodPicker.dialogLabel")}
          className={`absolute top-full z-20 mt-2.5 w-[280px] rounded-2xl border border-border bg-card p-3 shadow-lg ${panelClassName}`}
        >
          <div className="flex items-center justify-between gap-2">
            <Button
              variant="ghost"
              size="iconSm"
              type="button"
              aria-label={t("periodPicker.previousYear")}
              onClick={() => setViewYear((year) => year - 1)}
              className="text-muted-foreground"
            >
              <FontAwesomeIcon
                icon={faChevronLeft}
                aria-hidden="true"
                style={{ fontSize: "12px" }}
              />
            </Button>
            <span className="text-sm font-semibold tabular-nums">
              {viewYear}
            </span>
            <Button
              variant="ghost"
              size="iconSm"
              type="button"
              aria-label={t("periodPicker.nextYear")}
              onClick={() => setViewYear((year) => year + 1)}
              className="text-muted-foreground"
            >
              <FontAwesomeIcon
                icon={faChevronRight}
                aria-hidden="true"
                style={{ fontSize: "12px" }}
              />
            </Button>
          </div>

          <div
            role="group"
            aria-label={t("periodPicker.monthsLabel", { year: viewYear })}
            className="mt-2 grid grid-cols-3 gap-1.5"
          >
            {MONTH_INDEXES.map((monthIndex) => {
              const date = new Date(viewYear, monthIndex, 1);
              const longName = capitalize(
                date.toLocaleDateString(locale, { month: "long" }),
              );
              const shortName = capitalize(
                date.toLocaleDateString(locale, { month: "short" }),
              );
              const key = `${viewYear}-${String(monthIndex + 1).padStart(2, "0")}`;
              const active = monthKey === key;
              return (
                <button
                  key={key}
                  type="button"
                  aria-label={`${longName} ${viewYear}`}
                  aria-pressed={active}
                  onClick={() => {
                    onSelectMonth(key);
                    closeAndFocus();
                  }}
                  className={`h-9 rounded-[10px] px-2 text-sm ${
                    active
                      ? "bg-accent font-semibold text-accent-foreground"
                      : "font-medium text-foreground hover:bg-muted"
                  }`}
                >
                  {shortName}
                </button>
              );
            })}
          </div>

          <div className="my-2 border-t border-border" />
          <button
            type="button"
            onClick={() => {
              onSelectAll();
              closeAndFocus();
            }}
            className="flex h-9 w-full items-center justify-center rounded-[10px] px-2.5 text-sm font-medium text-foreground hover:bg-muted"
          >
            {t("summary.allPeriods")}
          </button>
        </div>
      )}
    </div>
  );
};

PeriodPicker.propTypes = {
  label: PropTypes.string.isRequired,
  monthKey: PropTypes.string,
  onSelectMonth: PropTypes.func.isRequired,
  onSelectAll: PropTypes.func.isRequired,
  className: PropTypes.string,
  buttonClassName: PropTypes.string,
  panelClassName: PropTypes.string,
};

export default PeriodPicker;
