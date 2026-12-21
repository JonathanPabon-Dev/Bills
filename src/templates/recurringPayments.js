import AdminService from "../api/AdminService";
import PaymentService from "../api/PaymentService";
import {
  generationPeriodFor,
  isoToday,
  pendingTemplateOccurrences,
} from "../utils/utils";

export const generateRecurringPayments = async (todayISO = isoToday()) => {
  const period = generationPeriodFor(todayISO);
  const templates = await AdminService.getTemplates();
  const activeTemplates = (templates || []).filter(
    (template) => template && template.isActive !== false,
  );
  if (activeTemplates.length === 0) return { period, created: 0 };

  const existingTemplateIds =
    await PaymentService.getGeneratedTemplateIds(period);
  const occurrences = pendingTemplateOccurrences(
    activeTemplates,
    existingTemplateIds,
    period,
  );
  if (occurrences.length === 0) return { period, created: 0 };

  await PaymentService.createGeneratedPayments(occurrences);
  return { period, created: occurrences.length };
};
