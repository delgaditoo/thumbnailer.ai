export const ADMIN_EMAIL = "max.roesel.delgado@gmail.com";

export const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || "";
export const ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || "";
export const FUNCTION_URL = import.meta.env.VITE_FUNCTION_GENERATE_URL || ""; // https://xxx.supabase.co/functions/v1/generate
export const HISTORY_URL =
  import.meta.env.VITE_FUNCTION_HISTORY_URL ||
  (FUNCTION_URL ? FUNCTION_URL.replace(/\/generate$/, "/history") : "");

export const EXPECTED_ISS = SUPABASE_URL ? `${SUPABASE_URL}/auth/v1` : "";
