import { createClient } from "@supabase/supabase-js";
import type { BaleType, ZoneNumber } from "@/lib/delivery";

export interface DeliveryRequestInsert {
  name: string;
  phone: string;
  zip: string;
  bale_type: BaleType;
  bales: number;
  zone: ZoneNumber | null;
  fee: number | null;
  quote_status: "ok" | "custom_quote" | "unknown_zip";
}

// anon key on purpose, so RLS applies. don't use the service role key here.
export function createAnonSupabaseClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) {
    throw new Error(
      "Supabase is not configured: set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local",
    );
  }
  return createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
