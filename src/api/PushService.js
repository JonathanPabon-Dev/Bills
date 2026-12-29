import { supabase, validateConnection } from "../supabase/supabaseClient";

// Stage 6: storage for Web Push subscriptions (table push_subscriptions,
// unique endpoint, RLS by userId). The userId column is filled by the
// database default auth.uid(), so the client never sends it.
const PushService = {
  saveSubscription: async ({ endpoint, p256dh, auth, timezone, lang, userAgent }) => {
    try {
      if (!(await validateConnection())) {
        throw new Error("Connection error!");
      }
      const response = await supabase
        .from("push_subscriptions")
        .upsert({ endpoint, p256dh, auth, timezone, lang, userAgent }, {
          onConflict: "endpoint",
        });
      if (response.error) throw response.error;
      return response;
    } catch (error) {
      console.error("Error saving push subscription:", error);
      throw error;
    }
  },

  deleteSubscription: async (endpoint) => {
    try {
      if (!(await validateConnection())) {
        throw new Error("Connection error!");
      }
      const response = await supabase
        .from("push_subscriptions")
        .delete()
        .eq("endpoint", endpoint);
      if (response.error) throw response.error;
      return response;
    } catch (error) {
      console.error("Error deleting push subscription:", error);
      throw error;
    }
  },
};

export default PushService;
