import { useEffect, useRef } from "react";
import PropTypes from "prop-types";
import { billNameList } from "../utils/utils";
import { Button } from "./ui/button";
import { useLanguage } from "../hooks/useLanguage";

const fieldClass =
  "mt-1 w-full rounded-md border border-input bg-field px-3 py-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

const FilterModal = ({ isOpen, onClose, filters, setFilters }) => {
  const { t } = useLanguage();

  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    setFilters((prevFilters) => ({
      ...prevFilters,
      [name]: value,
    }));
  };

  const dialogRef = useRef(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  });

  useEffect(() => {
    if (!isOpen) return;
    const previouslyFocused = document.activeElement;
    const dialog = dialogRef.current;
    const getFocusable = () =>
      [...dialog.querySelectorAll("select, input, button, [href]")].filter(
        (element) => !element.disabled && element.offsetParent !== null,
      );
    getFocusable()[0]?.focus();

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onCloseRef.current();
        return;
      }
      if (event.key !== "Tab") return;
      const items = getFocusable();
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      previouslyFocused?.focus?.();
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 flex items-center justify-center bg-slate-950/70 p-4"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="filter-modal-title"
        className="w-full max-w-md rounded-xl border border-border bg-card p-5 text-card-foreground shadow-lg"
        onClick={(event) => event.stopPropagation()}
      >
        <h2 id="filter-modal-title" className="mb-4 text-xl font-semibold tracking-tight">
          {t("filters.title")}
        </h2>
        <div className="mb-4">
          <div className="mb-4">
            <label className="block text-sm font-medium">
              {t("config.billName")}
              <select
                name="billName"
                value={filters.billName}
                onChange={handleFilterChange}
                className={fieldClass}
              >
                <option value="">{t("config.selectOption")}</option>
                {billNameList.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.name}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="mb-4">
            <label className="block text-sm font-medium">
              {t("config.deadlineSince")}
              <input
                type="date"
                name="deadlineSince"
                value={filters.deadlineSince || ""}
                onChange={handleFilterChange}
                className={fieldClass}
              />
            </label>
          </div>
          <div className="mb-4">
            <label className="block text-sm font-medium">
              {t("config.deadlineUntil")}
              <input
                type="date"
                name="deadlineUntil"
                value={filters.deadlineUntil || ""}
                onChange={handleFilterChange}
                className={fieldClass}
              />
            </label>
          </div>
        </div>
        <div className="flex justify-end gap-2">
          <Button variant="outline" type="button" onClick={onClose}>
            {t("filters.close")}
          </Button>
        </div>
      </div>
    </div>
  );
};

FilterModal.propTypes = {
  isOpen: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  filters: PropTypes.object.isRequired,
  setFilters: PropTypes.func.isRequired,
};

export default FilterModal;
