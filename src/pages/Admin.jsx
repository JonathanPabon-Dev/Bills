import { useCallback, useEffect, useState } from "react";
import PropTypes from "prop-types";
import { useNavigate } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faArrowLeft } from "@fortawesome/free-solid-svg-icons";
import Swal from "sweetalert2";
import { toast } from "react-toastify";
import Header from "../components/Header";
import { EditIcon, DeleteIcon } from "../assets/Icons";
import { Button } from "../components/ui/button";
import SelectMenu from "../components/ui/select-menu";
import AdminService from "../api/AdminService";
import { useLanguage } from "../hooks/useLanguage";
import { useCatalog } from "../hooks/useCatalog";
import { formatMoney } from "../utils/utils";

const labelClass = "block text-[13px] font-medium text-muted-foreground";

const controlClass =
  "mt-1.5 h-12 w-full rounded-[14px] border border-input bg-field px-3.5 text-[15px] font-medium text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

const emptyTemplateForm = {
  billName: "",
  description: "",
  amount: "",
  dueDay: "",
  paymentMethod: "",
  isActive: true,
};

const isUniqueViolation = (error) =>
  error?.code === "23505" ||
  /duplicate key|unique constraint|already exists/i.test(error?.message || "");

const TemplateForm = ({
  form,
  editing,
  error,
  submitting,
  billNames,
  paymentMethods,
  onSubmit,
  onCancel,
  onChange,
}) => {
  const { t } = useLanguage();

  const billOptions = [
    { value: "", label: t("config.selectOption") },
    ...billNames.map((option) => ({ value: option.value, label: option.name })),
  ];
  const methodOptions = [
    { value: "", label: t("config.selectOption") },
    ...paymentMethods.map((option) => ({
      value: option.value,
      label: option.name,
    })),
  ];

  return (
    <form
      onSubmit={onSubmit}
      noValidate
      className="mt-4 flex flex-col gap-4 rounded-2xl border border-border bg-card p-4"
    >
      <h3 className="text-base font-semibold tracking-tight">
        {editing ? t("admin.editTemplate") : t("admin.newTemplate")}
      </h3>

      <div>
        <span className={labelClass} id="template-bill-label">
          {t("config.billName")}
        </span>
        <SelectMenu
          id="template-bill"
          labelId="template-bill-label"
          value={form.billName}
          options={billOptions}
          onChange={(value) => onChange("billName", value)}
          placeholder={t("config.selectOption")}
          className="mt-1.5"
        />
      </div>

      {form.billName === "Otro" && (
        <label className={labelClass}>
          {t("admin.description")}
          <input
            type="text"
            name="description"
            value={form.description}
            onChange={(event) => onChange("description", event.target.value)}
            className={controlClass}
          />
        </label>
      )}

      <label className={labelClass}>
        {t("config.amount")}
        <input
          type="number"
          name="amount"
          step="0.01"
          min="0"
          value={form.amount}
          onChange={(event) => onChange("amount", event.target.value)}
          className={`${controlClass} tabular-nums`}
        />
      </label>

      <label className={labelClass}>
        {t("admin.dueDay")}
        <input
          type="number"
          name="dueDay"
          min="1"
          max="31"
          step="1"
          value={form.dueDay}
          onChange={(event) => onChange("dueDay", event.target.value)}
          className={`${controlClass} tabular-nums`}
        />
      </label>

      <div>
        <span className={labelClass} id="template-method-label">
          {t("config.paymentMethod")}
        </span>
        <SelectMenu
          id="template-method"
          labelId="template-method-label"
          value={form.paymentMethod}
          options={methodOptions}
          onChange={(value) => onChange("paymentMethod", value)}
          placeholder={t("config.selectOption")}
          className="mt-1.5"
        />
      </div>

      <label className="flex items-center gap-2 text-sm font-medium">
        <input
          type="checkbox"
          name="isActive"
          checked={form.isActive}
          onChange={(event) => onChange("isActive", event.target.checked)}
          className="size-4"
        />
        {t("admin.isActive")}
      </label>

      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}

      <div className="grid grid-cols-2 gap-3">
        <Button variant="outline" type="button" onClick={onCancel}>
          {t("form.cancel")}
        </Button>
        <Button variant="accent" type="submit" disabled={submitting}>
          {submitting
            ? t("form.sending")
            : editing
              ? t("form.saveChanges")
              : t("admin.saveTemplate")}
        </Button>
      </div>
    </form>
  );
};

TemplateForm.propTypes = {
  form: PropTypes.shape({
    billName: PropTypes.string,
    description: PropTypes.string,
    amount: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    dueDay: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    paymentMethod: PropTypes.string,
    isActive: PropTypes.bool,
  }).isRequired,
  editing: PropTypes.bool,
  error: PropTypes.string,
  submitting: PropTypes.bool,
  billNames: PropTypes.arrayOf(
    PropTypes.shape({ value: PropTypes.string, name: PropTypes.string }),
  ).isRequired,
  paymentMethods: PropTypes.arrayOf(
    PropTypes.shape({ value: PropTypes.string, name: PropTypes.string }),
  ).isRequired,
  onSubmit: PropTypes.func.isRequired,
  onCancel: PropTypes.func.isRequired,
  onChange: PropTypes.func.isRequired,
};

const CatalogSection = ({
  kind,
  title,
  items,
  loading,
  error,
  onRetry,
  onAdd,
  onRename,
  onDelete,
}) => {
  const { t } = useLanguage();
  const [value, setValue] = useState("");
  const [name, setName] = useState("");
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState("");
  const [editError, setEditError] = useState("");
  const headingId = `admin-catalog-${kind}-title`;

  const handleAdd = async (event) => {
    event.preventDefault();
    setFormError("");
    const trimmedValue = value.trim();
    const trimmedName = name.trim();
    if (!trimmedValue || !trimmedName) {
      setFormError(t("admin.catalogRequired"));
      return;
    }
    setSubmitting(true);
    const result = await onAdd(kind, {
      value: trimmedValue,
      name: trimmedName,
    });
    setSubmitting(false);
    if (result?.ok) {
      setValue("");
      setName("");
    } else {
      setFormError(result?.message || t("errors.create"));
    }
  };

  const startEdit = (item) => {
    setEditingId(item.id);
    setEditName(item.name);
    setEditError("");
    setFormError("");
  };

  const handleRename = async (event, item) => {
    event.preventDefault();
    setEditError("");
    const trimmedName = editName.trim();
    if (!trimmedName) {
      setEditError(t("admin.catalogRequired"));
      return;
    }
    const result = await onRename(item.id, { name: trimmedName });
    if (result?.ok) {
      setEditingId(null);
      setEditName("");
    } else {
      setEditError(result?.message || t("toast.updateError"));
    }
  };

  return (
    <section
      aria-labelledby={headingId}
      className="rounded-2xl border border-border bg-card p-4"
    >
      <h3 id={headingId} className="text-base font-semibold tracking-tight">
        {title}
      </h3>

      {loading ? (
        <p role="status" className="mt-3 text-sm text-muted-foreground">
          {t("admin.loadingLists")}
        </p>
      ) : error ? (
        <div
          role="alert"
          className="mt-3 flex flex-col items-start gap-2 text-sm"
        >
          <p className="font-medium text-danger">{error}</p>
          <Button variant="outline" type="button" onClick={onRetry}>
            {t("dashboard.retry")}
          </Button>
        </div>
      ) : (
        <>
          <ul className="mt-3 flex flex-col gap-2">
            {items.length === 0 ? (
              <li className="text-sm text-muted-foreground">
                {t("admin.noItems")}
              </li>
            ) : (
              items.map((item) => (
                <li
                  key={item.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-border px-3 py-2"
                >
                  {editingId === item.id ? (
                    <form
                      onSubmit={(event) => handleRename(event, item)}
                      noValidate
                      className="flex flex-1 flex-col gap-2 sm:flex-row sm:items-end"
                    >
                      <label className={`${labelClass} flex-1`}>
                        {t("admin.catalogName")}
                        <input
                          type="text"
                          value={editName}
                          onChange={(event) => setEditName(event.target.value)}
                          className={controlClass}
                        />
                      </label>
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          type="button"
                          onClick={() => setEditingId(null)}
                        >
                          {t("admin.cancel")}
                        </Button>
                        <Button variant="accent" type="submit">
                          {t("admin.save")}
                        </Button>
                      </div>
                      {editError && (
                        <p role="alert" className="text-xs text-danger sm:basis-full">
                          {editError}
                        </p>
                      )}
                    </form>
                  ) : (
                    <>
                      <div className="flex min-w-0 flex-1 flex-col">
                        <span className="truncate text-sm font-semibold">
                          {item.name}
                        </span>
                        <code className="truncate text-xs text-muted-foreground">
                          {item.value}
                        </code>
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        <Button
                          variant="outline"
                          size="iconSm"
                          type="button"
                          aria-label={t("admin.edit")}
                          title={t("admin.edit")}
                          onClick={() => startEdit(item)}
                          className="md:h-9 md:w-auto md:px-3"
                        >
                          <EditIcon
                            className="size-[16px]"
                            stroke="currentColor"
                          />
                          <span className="hidden md:inline">
                            {t("admin.edit")}
                          </span>
                        </Button>
                        <Button
                          variant="danger"
                          size="iconSm"
                          type="button"
                          aria-label={t("admin.delete")}
                          title={t("admin.delete")}
                          onClick={() => onDelete(item)}
                          className="md:h-9 md:w-auto md:px-3"
                        >
                          <DeleteIcon
                            className="size-[16px]"
                            stroke="currentColor"
                          />
                          <span className="hidden md:inline">
                            {t("admin.delete")}
                          </span>
                        </Button>
                      </div>
                    </>
                  )}
                </li>
              ))
            )}
          </ul>

          <form
            onSubmit={handleAdd}
            noValidate
            className="mt-4 grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end"
          >
            <label className={labelClass}>
              {t("admin.catalogValue")}
              <input
                type="text"
                value={value}
                onChange={(event) => setValue(event.target.value)}
                className={controlClass}
              />
            </label>
            <label className={labelClass}>
              {t("admin.catalogName")}
              <input
                type="text"
                value={name}
                onChange={(event) => setName(event.target.value)}
                className={controlClass}
              />
            </label>
            <Button variant="accent" type="submit" disabled={submitting}>
              {t("admin.addItem")}
            </Button>
          </form>
          {formError && (
            <p role="alert" className="mt-2 text-sm text-danger">
              {formError}
            </p>
          )}
        </>
      )}
    </section>
  );
};

CatalogSection.propTypes = {
  kind: PropTypes.string.isRequired,
  title: PropTypes.string.isRequired,
  items: PropTypes.arrayOf(
    PropTypes.shape({
      id: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
      value: PropTypes.string,
      name: PropTypes.string,
    }),
  ).isRequired,
  loading: PropTypes.bool,
  error: PropTypes.string,
  onRetry: PropTypes.func.isRequired,
  onAdd: PropTypes.func.isRequired,
  onRename: PropTypes.func.isRequired,
  onDelete: PropTypes.func.isRequired,
};

const Admin = () => {
  const { t, locale } = useLanguage();
  const navigate = useNavigate();
  const {
    billNames: contextBillNames,
    paymentMethods: contextMethods,
    refreshCatalogs,
  } = useCatalog();

  const [templates, setTemplates] = useState([]);
  const [templatesLoading, setTemplatesLoading] = useState(true);
  const [templatesError, setTemplatesError] = useState("");

  const [catalogs, setCatalogs] = useState(null);
  const [catalogsLoading, setCatalogsLoading] = useState(true);
  const [catalogsError, setCatalogsError] = useState("");

  const [templateFormOpen, setTemplateFormOpen] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState(null);
  const [templateForm, setTemplateForm] = useState(emptyTemplateForm);
  const [templateError, setTemplateError] = useState("");
  const [templateSubmitting, setTemplateSubmitting] = useState(false);

  const loadTemplates = useCallback(async () => {
    setTemplatesLoading(true);
    setTemplatesError("");
    try {
      const data = await AdminService.getTemplates();
      setTemplates(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error("Error loading templates:", error);
      setTemplatesError(t("admin.loadTemplatesError"));
    } finally {
      setTemplatesLoading(false);
    }
  }, [t]);

  const loadCatalogs = useCallback(async () => {
    setCatalogsLoading(true);
    setCatalogsError("");
    try {
      const data = await AdminService.getCatalogs();
      setCatalogs(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error("Error loading catalogs:", error);
      setCatalogsError(t("admin.loadListsError"));
    } finally {
      setCatalogsLoading(false);
    }
  }, [t]);

  useEffect(() => {
    loadTemplates();
  }, [loadTemplates]);

  useEffect(() => {
    loadCatalogs();
  }, [loadCatalogs]);

  const catalogLoaded = catalogs !== null;
  const billCatalog = catalogLoaded
    ? catalogs.filter((item) => item.kind === "billName")
    : [];
  const methodCatalog = catalogLoaded
    ? catalogs.filter((item) => item.kind === "paymentMethod")
    : [];
  const billNames = catalogLoaded
    ? billCatalog.map(({ value, name }) => ({ value, name }))
    : contextBillNames;
  const paymentMethods = catalogLoaded
    ? methodCatalog.map(({ value, name }) => ({ value, name }))
    : contextMethods;

  const resolveCatalogName = (value, localItems, contextItems) => {
    if (!value) return "";
    const local = catalogLoaded
      ? localItems.find((item) => item.value === value)?.name
      : undefined;
    if (local) return local;
    const fromContext = (contextItems || []).find(
      (item) => item.value === value,
    )?.name;
    return fromContext || value;
  };

  const templateBillLabel = (template) => {
    if (template.billName === "Otro" && template.description) {
      return template.description;
    }
    return resolveCatalogName(
      template.billName,
      billCatalog,
      contextBillNames,
    );
  };

  const templateMethodLabel = (value) =>
    resolveCatalogName(value, methodCatalog, contextMethods);

  const openCreateTemplate = () => {
    setEditingTemplate(null);
    setTemplateForm(emptyTemplateForm);
    setTemplateError("");
    setTemplateFormOpen(true);
  };

  const openEditTemplate = (template) => {
    setEditingTemplate(template);
    setTemplateForm({
      billName: template.billName || "",
      description: template.description || "",
      amount: template.amount ?? "",
      dueDay: template.dueDay ?? "",
      paymentMethod: template.paymentMethod || "",
      isActive: template.isActive !== false,
    });
    setTemplateError("");
    setTemplateFormOpen(true);
  };

  const closeTemplateForm = () => {
    setTemplateFormOpen(false);
    setEditingTemplate(null);
    setTemplateForm(emptyTemplateForm);
    setTemplateError("");
  };

  const handleTemplateChange = (field, value) => {
    setTemplateForm((prev) => ({ ...prev, [field]: value }));
    setTemplateError("");
  };

  const handleTemplateSubmit = async (event) => {
    event.preventDefault();
    setTemplateError("");

    if (!templateForm.billName) {
      setTemplateError(t("admin.templateBillRequired"));
      return;
    }
    const amount = Number(templateForm.amount);
    if (templateForm.amount === "" || Number.isNaN(amount) || amount < 0) {
      setTemplateError(t("admin.templateAmountInvalid"));
      return;
    }
    const dueDay = Number(templateForm.dueDay);
    if (
      templateForm.dueDay === "" ||
      !Number.isInteger(dueDay) ||
      dueDay < 1 ||
      dueDay > 31
    ) {
      setTemplateError(t("admin.templateDueDayInvalid"));
      return;
    }

    const payload = {
      billName: templateForm.billName,
      description:
        templateForm.billName === "Otro"
          ? templateForm.description.trim() || null
          : null,
      amount,
      dueDay,
      paymentMethod: templateForm.paymentMethod || null,
      isActive: Boolean(templateForm.isActive),
    };
    const isEditing = Boolean(editingTemplate);
    const failureMessage = isEditing ? t("errors.update") : t("errors.create");

    setTemplateSubmitting(true);
    try {
      const response = isEditing
        ? await AdminService.updateTemplate(editingTemplate.id, payload)
        : await AdminService.createTemplate(payload);
      if (!response || response.status !== (isEditing ? 204 : 201)) {
        throw new Error(failureMessage);
      }
      toast.success(isEditing ? t("toast.updated") : t("toast.created"));
      closeTemplateForm();
      await loadTemplates();
    } catch (error) {
      console.error("Error saving template:", error);
      setTemplateError(failureMessage);
      toast.error(failureMessage);
    } finally {
      setTemplateSubmitting(false);
    }
  };

  const handleToggleTemplate = async (template) => {
    try {
      const response = await AdminService.updateTemplate(template.id, {
        isActive: !template.isActive,
      });
      if (!response || response.status !== 204) {
        throw new Error(t("toast.updateError"));
      }
      toast.success(t("toast.updated"));
      await loadTemplates();
    } catch (error) {
      console.error("Error updating template:", error);
      toast.error(t("toast.updateError"));
    }
  };

  const handleDeleteTemplate = (template) => {
    const styles = getComputedStyle(document.documentElement);
    Swal.fire({
      text: t("admin.confirmDeleteTemplate"),
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: `hsl(${styles.getPropertyValue("--success")})`,
      cancelButtonColor: `hsl(${styles.getPropertyValue("--danger")})`,
      confirmButtonText: t("confirm.delete"),
      cancelButtonText: t("confirm.cancel"),
    }).then(async (result) => {
      if (!result.isConfirmed) return;
      try {
        const response = await AdminService.deleteTemplate(template.id);
        if (response?.status !== 204) {
          throw new Error(t("toast.deleteError"));
        }
        toast.success(t("toast.deleted"));
        await loadTemplates();
      } catch (error) {
        console.error("Error deleting template:", error);
        toast.error(t("toast.deleteError"));
      }
    });
  };

  const reloadCatalogs = async () => {
    await Promise.all([loadCatalogs(), refreshCatalogs()]);
  };

  const handleAddCatalogItem = async (kind, item) => {
    try {
      const response = await AdminService.createCatalogItem({ kind, ...item });
      if (!response || response.status !== 201) {
        throw new Error(t("errors.create"));
      }
      toast.success(t("toast.created"));
      await reloadCatalogs();
      return { ok: true };
    } catch (error) {
      console.error("Error creating catalog item:", error);
      const message = isUniqueViolation(error)
        ? t("admin.duplicateError")
        : t("errors.create");
      toast.error(message);
      return { ok: false, message };
    }
  };

  const handleRenameCatalogItem = async (id, changes) => {
    try {
      const response = await AdminService.updateCatalogItem(id, changes);
      if (!response || response.status !== 204) {
        throw new Error(t("toast.updateError"));
      }
      toast.success(t("toast.updated"));
      await reloadCatalogs();
      return { ok: true };
    } catch (error) {
      console.error("Error updating catalog item:", error);
      toast.error(t("toast.updateError"));
      return { ok: false, message: t("toast.updateError") };
    }
  };

  const handleDeleteCatalogItem = (item) => {
    const styles = getComputedStyle(document.documentElement);
    Swal.fire({
      text: t("admin.confirmDeleteCatalog", {
        name: item.name,
        value: item.value,
      }),
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: `hsl(${styles.getPropertyValue("--success")})`,
      cancelButtonColor: `hsl(${styles.getPropertyValue("--danger")})`,
      confirmButtonText: t("confirm.delete"),
      cancelButtonText: t("confirm.cancel"),
    }).then(async (result) => {
      if (!result.isConfirmed) return;
      try {
        const response = await AdminService.deleteCatalogItem(item.id);
        if (response?.status !== 204) {
          throw new Error(t("toast.deleteError"));
        }
        toast.success(t("toast.deleted"));
        await reloadCatalogs();
      } catch (error) {
        console.error("Error deleting catalog item:", error);
        toast.error(t("toast.deleteError"));
      }
    });
  };

  return (
    <div className="flex size-full flex-col">
      <Header />
      <main className="mx-auto w-full max-w-[1180px] px-4 py-6">
        <Button
          variant="outline"
          size="sm"
          type="button"
          onClick={() => navigate("/dashboard")}
          className="rounded-full"
        >
          <FontAwesomeIcon
            icon={faArrowLeft}
            aria-hidden="true"
            style={{ fontSize: "14px" }}
          />
          {t("admin.backToDashboard")}
        </Button>
        <h1 className="mt-3 text-2xl font-semibold tracking-tight md:text-3xl">
          {t("admin.title")}
        </h1>

        <section aria-labelledby="admin-templates-title" className="mt-6">
          <div className="flex items-center justify-between gap-3">
            <h2
              id="admin-templates-title"
              className="text-xl font-semibold tracking-tight"
            >
              {t("admin.templatesTitle")}
            </h2>
            {!templateFormOpen && (
              <Button
                variant="accent"
                type="button"
                onClick={openCreateTemplate}
              >
                {t("admin.addTemplate")}
              </Button>
            )}
          </div>

          {templateFormOpen && (
            <TemplateForm
              form={templateForm}
              editing={Boolean(editingTemplate)}
              error={templateError}
              submitting={templateSubmitting}
              billNames={billNames}
              paymentMethods={paymentMethods}
              onSubmit={handleTemplateSubmit}
              onCancel={closeTemplateForm}
              onChange={handleTemplateChange}
            />
          )}

          {templatesLoading && templates.length === 0 ? (
            <p role="status" className="mt-4 text-sm text-muted-foreground">
              {t("admin.loadingTemplates")}
            </p>
          ) : templatesError ? (
            <div
              role="alert"
              className="mt-4 flex flex-col items-start gap-2 rounded-2xl border border-overdue bg-card p-4"
            >
              <p className="text-sm font-medium text-danger">
                {templatesError}
              </p>
              <Button variant="outline" type="button" onClick={loadTemplates}>
                {t("dashboard.retry")}
              </Button>
            </div>
          ) : templates.length === 0 ? (
            <p className="mt-4 rounded-2xl border border-dashed border-border bg-card p-6 text-center text-sm text-muted-foreground">
              {t("admin.noTemplates")}
            </p>
          ) : (
            <ul className="mt-4 flex flex-col gap-3">
              {templates.map((template) => (
                <li
                  key={template.id}
                  className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4 md:flex-row md:items-center md:justify-between"
                >
                  <div className="flex flex-col gap-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-base font-semibold tracking-tight">
                        {templateBillLabel(template)}
                      </span>
                      <span
                        className={`inline-flex h-6 items-center rounded-full px-2.5 text-xs font-semibold ${
                          template.isActive
                            ? "bg-paid text-status-ink"
                            : "bg-muted text-muted-foreground"
                        }`}
                      >
                        {template.isActive
                          ? t("admin.statusActive")
                          : t("admin.statusPaused")}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
                      <span className="tabular-nums">
                        {formatMoney(template.amount, locale)}
                      </span>
                      <span>
                        {t("admin.dueDayValue", { day: template.dueDay })}
                      </span>
                      {template.paymentMethod && (
                        <span>
                          {templateMethodLabel(template.paymentMethod)}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      type="button"
                      onClick={() => handleToggleTemplate(template)}
                    >
                      {template.isActive
                        ? t("admin.pause")
                        : t("admin.activate")}
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      type="button"
                      onClick={() => openEditTemplate(template)}
                    >
                      {t("admin.edit")}
                    </Button>
                    <Button
                      variant="danger"
                      size="sm"
                      type="button"
                      onClick={() => handleDeleteTemplate(template)}
                    >
                      {t("admin.delete")}
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section
          aria-labelledby="admin-lists-title"
          className="mt-12 border-t border-border pt-8"
        >
          <h2
            id="admin-lists-title"
            className="text-xl font-semibold tracking-tight"
          >
            {t("admin.listsTitle")}
          </h2>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <CatalogSection
              kind="billName"
              title={t("admin.billNamesTitle")}
              items={billCatalog}
              loading={catalogsLoading && catalogs === null}
              error={catalogsError}
              onRetry={loadCatalogs}
              onAdd={handleAddCatalogItem}
              onRename={handleRenameCatalogItem}
              onDelete={handleDeleteCatalogItem}
            />
            <CatalogSection
              kind="paymentMethod"
              title={t("admin.paymentMethodsTitle")}
              items={methodCatalog}
              loading={catalogsLoading && catalogs === null}
              error={catalogsError}
              onRetry={loadCatalogs}
              onAdd={handleAddCatalogItem}
              onRename={handleRenameCatalogItem}
              onDelete={handleDeleteCatalogItem}
            />
          </div>
        </section>
      </main>
    </div>
  );
};

export default Admin;
