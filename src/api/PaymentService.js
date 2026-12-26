import { supabase, validateConnection } from "../supabase/supabaseClient";
import { isoToday } from "../utils/utils";

const applyPaymentFilters = (query, filters = {}) => {
  let filtered = query;
  if (filters.billName !== undefined && filters.billName !== "") {
    filtered = filtered.eq("billName", filters.billName);
  }
  if (filters.deadlineSince !== undefined && filters.deadlineSince !== "") {
    filtered = filtered.gte("paymentDeadline", filters.deadlineSince);
  }
  if (filters.deadlineUntil !== undefined && filters.deadlineUntil !== "") {
    filtered = filtered.lte("paymentDeadline", filters.deadlineUntil);
  }
  return filtered;
};

export const summarizeBills = (bills = [], today = new Date()) => {
  const todayISO = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
  return bills.reduce(
    (acc, bill) => {
      const amount = Number(bill.amount || 0);
      const paid = Number(bill.totalPaid || 0);
      const isPaid = amount > 0 && paid >= amount;
      const isOverdue =
        !isPaid &&
        Boolean(bill.paymentDeadline) &&
        String(bill.paymentDeadline).slice(0, 10) < todayISO;
      acc.totalAmount += amount;
      acc.totalPaid += paid;
      acc.remaining += Math.max(amount - paid, 0);
      acc.count += 1;
      const method = bill.paymentMethod || "";
      acc.methods[method] = (acc.methods[method] || 0) + amount;
      if (isOverdue) acc.overdueCount += 1;
      else if (!isPaid) acc.pendingCount += 1;
      return acc;
    },
    {
      totalAmount: 0,
      totalPaid: 0,
      remaining: 0,
      count: 0,
      pendingCount: 0,
      overdueCount: 0,
      methods: {},
    },
  );
};

const PaymentService = {
  getPaymentsSummary: async (filters = {}) => {
    try {
      if (!(await validateConnection())) {
        throw new Error("Connection error!");
      }
      const query = applyPaymentFilters(
        supabase
          .from("bills")
          .select("amount, totalPaid, paymentDeadline, paymentMethod"),
        filters,
      );
      const { data, error } = await query;
      if (error) throw error;
      return summarizeBills(data || []);
    } catch (error) {
      console.error("Error fetching payments summary:", error);
      throw error;
    }
  },

  getPayments: async (filters = {}, page = 1, pageSize = 10) => {
    try {
      if (!(await validateConnection())) {
        throw new Error("Connection error!");
      }

      if (filters.status) {
        const { data, error } = await supabase.rpc("get_bills_page", {
          p_status: filters.status,
          p_bill_name: filters.billName || null,
          p_deadline_since: filters.deadlineSince || null,
          p_deadline_until: filters.deadlineUntil || null,
          p_today: isoToday(),
          p_page: page,
          p_page_size: pageSize,
        });
        if (error) throw error;
        const payload = Array.isArray(data) ? data[0] : data;
        const rows = Array.isArray(payload?.data) ? payload.data : [];
        const totalItems = Number(payload?.count) || 0;
        return {
          data: rows,
          page,
          pageSize,
          totalItems,
          totalPages: Math.ceil(totalItems / pageSize),
        };
      }

      const from = (page - 1) * pageSize;
      const to = from + pageSize - 1;

      // First, get the total count for pagination
      const countQuery = supabase
        .from('bills')
        .select('*', { count: 'exact', head: true });

      // Apply filters to count query
      if (filters.billName !== undefined && filters.billName !== "") {
        countQuery.eq("billName", filters.billName);
      }
      if (filters.deadlineSince !== undefined && filters.deadlineSince !== "") {
        countQuery.gte("paymentDeadline", filters.deadlineSince);
      }
      if (filters.deadlineUntil !== undefined && filters.deadlineUntil !== "") {
        countQuery.lte("paymentDeadline", filters.deadlineUntil);
      }

      const { count } = await countQuery;

      // Then get the paginated data
      let query = supabase
        .from("bills")
        .select()
        .order("paymentDeadline", { ascending: false })
        .range(from, to);

      // Apply filters to main query
      if (filters.billName !== undefined && filters.billName !== "") {
        query = query.eq("billName", filters.billName);
      }
      if (filters.deadlineSince !== undefined && filters.deadlineSince !== "") {
        query = query.gte("paymentDeadline", filters.deadlineSince);
      }
      if (filters.deadlineUntil !== undefined && filters.deadlineUntil !== "") {
        query = query.lte("paymentDeadline", filters.deadlineUntil);
      }

      const { data, error } = await query;
      
      if (error) throw error;
      
      return {
        data,
        page,
        pageSize,
        totalItems: count || 0,
        totalPages: Math.ceil((count || 0) / pageSize)
      };
    } catch (error) {
      console.error('Error fetching payments:', error);
      throw error;
    }
  },

  getUpcomingBills: async ({ from, until }) => {
    try {
      if (!(await validateConnection())) {
        throw new Error("Connection error!");
      }
      const { data, error } = await supabase
        .from("bills")
        .select(
          "id, billName, description, amount, totalPaid, paymentDeadline, paymentMethod",
        )
        .gte("paymentDeadline", from)
        .lte("paymentDeadline", until)
        .order("paymentDeadline", { ascending: true });
      if (error) throw error;
      return data || [];
    } catch (error) {
      console.error("Error fetching upcoming bills:", error);
      throw error;
    }
  },

  getGeneratedTemplateIds: async (period) => {
    try {
      if (!(await validateConnection())) {
        throw new Error("Connection error!");
      }
      const { data, error } = await supabase
        .from("bills")
        .select("templateId")
        .eq("period", period)
        .not("templateId", "is", null);
      if (error) throw error;
      return (data || []).map((row) => row.templateId);
    } catch (error) {
      console.error("Error fetching generated templates:", error);
      throw error;
    }
  },

  createGeneratedPayments: async (payments = []) => {
    try {
      if (!(await validateConnection())) {
        throw new Error("Connection error!");
      }
      // ignoreDuplicates: when a manual bill with the same name already exists
      // in the period, the manual record wins and the template insert is
      // skipped (backed by the bills_user_period_name_unique index).
      const response = await supabase.from("bills").upsert(payments, {
        ignoreDuplicates: true,
        onConflict: "user_id,period,billName",
      });
      if (response.error) throw response.error;
      return response;
    } catch (error) {
      console.error("Error creating generated payments:", error);
      throw error;
    }
  },

  // Whether a record was created by hand or from a template, every bill gets a
  // period (YYYY-MM from its deadline) so the month uniqueness rule applies.
  periodFromPayment: (payment = {}) => {
    if (payment.period) return String(payment.period).slice(0, 7);
    if (!payment.paymentDeadline) return null;
    return String(payment.paymentDeadline).slice(0, 7);
  },

  // "Otro" records keep their real name in the description (legacy rows and
  // the fallback name when the description is empty), so uniqueness must
  // compare the effective name, not the stored placeholder.
  effectivePaymentName: (row = {}) => {
    const name = String(row.billName || "").trim();
    if (name.toLowerCase() !== "otro") return name;
    const description = String(row.description || "").trim();
    return description || name;
  },

  findDuplicatePayment: async (payment = {}) => {
    const period = PaymentService.periodFromPayment(payment);
    const name = PaymentService.effectivePaymentName(payment)
      .trim()
      .toLowerCase();
    if (!period || !name) return null;
    try {
      const { data, error } = await supabase
        .from("bills")
        .select("id,billName,description,paymentDeadline")
        .eq("period", period);
      if (error) throw error;
      const duplicate = (data || []).find(
        (row) =>
          row.id !== payment.id &&
          PaymentService.effectivePaymentName(row).trim().toLowerCase() === name,
      );
      if (!duplicate) return null;
      return {
        ...duplicate,
        effectiveName: PaymentService.effectivePaymentName(duplicate),
      };
    } catch (error) {
      console.error("Error finding duplicate payment:", error);
      throw error;
    }
  },

  createPayment: async (payment) => {
    try {
      if (!(await validateConnection())) {
        throw new Error("Connection error!");
      }
      const response = await supabase.from("bills").insert({
        ...payment,
        period: PaymentService.periodFromPayment(payment),
      });
      if (response.error) throw response.error;
      return response;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },

  updatePayment: async (payment) => {
    try {
      if (!(await validateConnection())) {
        throw new Error("Connection error!");
      }
      const response = await supabase
        .from("bills")
        .update({ ...payment })
        .eq("id", payment.id);
      if (response.error) throw response.error;
      return response;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },

  deletePayment: async (paymentId) => {
    try {
      if (!(await validateConnection())) {
        throw new Error("Connection error!");
      }
      const response = await supabase
        .from("bills")
        .delete()
        .eq("id", paymentId);
      if (response.error) throw response.error;
      return response;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },
};

export default PaymentService;
