import { supabase, validateConnection } from "../supabase/supabaseClient";

const AdminService = {
  getTemplates: async () => {
    try {
      if (!(await validateConnection())) {
        throw new Error("Connection error!");
      }
      const { data, error } = await supabase
        .from("bill_templates")
        .select("*")
        .order("dueDay", { ascending: true });
      if (error) throw error;
      return data || [];
    } catch (error) {
      console.error("Error fetching templates:", error);
      throw error;
    }
  },

  createTemplate: async (template) => {
    try {
      if (!(await validateConnection())) {
        throw new Error("Connection error!");
      }
      const {
        billName,
        description = null,
        amount,
        dueDay,
        paymentMethod = null,
        isActive = true,
      } = template;
      const response = await supabase.from("bill_templates").insert({
        billName,
        description,
        amount,
        dueDay,
        paymentMethod,
        isActive,
      });
      if (response.error) throw response.error;
      return response;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },

  updateTemplate: async (id, changes) => {
    try {
      if (!(await validateConnection())) {
        throw new Error("Connection error!");
      }
      const response = await supabase
        .from("bill_templates")
        .update(changes)
        .eq("id", id);
      if (response.error) throw response.error;
      return response;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },

  deleteTemplate: async (id) => {
    try {
      if (!(await validateConnection())) {
        throw new Error("Connection error!");
      }
      const response = await supabase
        .from("bill_templates")
        .delete()
        .eq("id", id);
      if (response.error) throw response.error;
      return response;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },

  getCatalogs: async () => {
    try {
      if (!(await validateConnection())) {
        throw new Error("Connection error!");
      }
      const { data, error } = await supabase
        .from("catalogs")
        .select("id, kind, value, name")
        .order("kind", { ascending: true })
        .order("name", { ascending: true });
      if (error) throw error;
      return data || [];
    } catch (error) {
      console.error("Error fetching catalogs:", error);
      throw error;
    }
  },

  createCatalogItem: async ({ kind, value, name }) => {
    try {
      if (!(await validateConnection())) {
        throw new Error("Connection error!");
      }
      const response = await supabase
        .from("catalogs")
        .insert({ kind, value, name });
      if (response.error) throw response.error;
      return response;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },

  updateCatalogItem: async (id, { name }) => {
    try {
      if (!(await validateConnection())) {
        throw new Error("Connection error!");
      }
      const response = await supabase
        .from("catalogs")
        .update({ name })
        .eq("id", id);
      if (response.error) throw response.error;
      return response;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },

  seedDefaultCatalogs: async (items = []) => {
    try {
      if (!(await validateConnection())) {
        throw new Error("Connection error!");
      }
      const response = await supabase.from("catalogs").insert(items);
      if (response.error) throw response.error;
      return response;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },

  deleteCatalogItem: async (id) => {
    try {
      if (!(await validateConnection())) {
        throw new Error("Connection error!");
      }
      const response = await supabase
        .from("catalogs")
        .delete()
        .eq("id", id);
      if (response.error) throw response.error;
      return response;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },
};

export default AdminService;
