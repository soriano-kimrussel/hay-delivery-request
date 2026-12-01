"use server";

import { getDeliveryQuote, type QuoteResult } from "@/lib/delivery";
import { createAnonSupabaseClient, type DeliveryRequestInsert } from "@/lib/supabase/server";
import { validateDeliveryRequest, type FieldErrors } from "@/lib/validation";

export type SavedQuote = Exclude<QuoteResult, { status: "below_minimum" }>;

export type SubmitState =
  | { status: "idle" }
  | { status: "invalid"; errors: FieldErrors }
  | { status: "below_minimum"; quote: Extract<QuoteResult, { status: "below_minimum" }> }
  | { status: "error"; message: string }
  | { status: "success"; name: string; phone: string; quote: SavedQuote };

// Never trust the client's fee. Re-check and recalculate everything here.
export async function submitDeliveryRequest(_previous: SubmitState, formData: FormData): Promise<SubmitState> {
  const validation = validateDeliveryRequest({
    name: formData.get("name"),
    phone: formData.get("phone"),
    zip: formData.get("zip"),
    baleType: formData.get("baleType"),
    bales: formData.get("bales"),
  });
  if (!validation.ok) {
    return { status: "invalid", errors: validation.errors };
  }
  const data = validation.data;
  const quote = getDeliveryQuote(data);

  if (quote.status === "below_minimum") {
    return { status: "below_minimum", quote };
  }

  const row: DeliveryRequestInsert = {
    name: data.name,
    phone: data.phone,
    zip: data.zip,
    bale_type: data.baleType,
    bales: data.bales,
    zone: quote.status === "ok" ? quote.zone : null,
    fee: quote.status === "ok" ? quote.fee : null,
    quote_status: quote.status,
  };

  try {
    const supabase = createAnonSupabaseClient();
    // no .select() here, anon can't read rows back
    const { error } = await supabase.from("delivery_requests").insert(row);
    if (error) {
      console.error("delivery_requests insert failed", { code: error.code, message: error.message });
      return { status: "error", message: "We couldn't save your request." };
    }
  } catch (error) {
    console.error("delivery_requests insert threw", error);
    return { status: "error", message: "We couldn't save your request." };
  }

  return { status: "success", name: data.name, phone: data.phone, quote };
}
