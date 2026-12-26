import { createClient } from "@supabase/supabase-js";

function requiredEnv(value: string | undefined, name: string) {
  const normalized = value?.trim();

  if (!normalized) {
    throw new Error(`Missing ${name}. Copy .env.example to .env.local.`);
  }

  return normalized;
}

export const supabaseUrl = requiredEnv(
  import.meta.env.VITE_SUPABASE_URL,
  "VITE_SUPABASE_URL",
);
export const supabaseAnonKey = requiredEnv(
  import.meta.env.VITE_SUPABASE_ANON_KEY,
  "VITE_SUPABASE_ANON_KEY",
);

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
    flowType: "pkce",
  },
});
