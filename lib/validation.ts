// Used by both the form and the server action.
import { getDeliveryQuote, isBaleType, type BaleType, type QuoteResult } from "./delivery";

export const NAME_MAX_LENGTH = 100;
export const MAX_BALES = 10_000;

export interface DeliveryRequestData {
  name: string;
  phone: string; // 10 digits only
  zip: string;
  baleType: BaleType;
  bales: number;
}

export type FieldName = keyof DeliveryRequestData;
export type FieldErrors = Partial<Record<FieldName, string>>;

export type ValidationResult =
  | { ok: true; data: DeliveryRequestData }
  | { ok: false; errors: FieldErrors };

export type RawDeliveryRequest = Partial<Record<FieldName, unknown>>;

type Field<T> = { value: T; error?: undefined } | { value?: undefined; error: string };

const asTrimmedString = (value: unknown): string =>
  typeof value === "string" ? value.trim() : typeof value === "number" ? String(value) : "";

export function normalizeUsPhone(value: string): string | null {
  if (!/^\+?[\d\s().-]+$/.test(value)) return null;
  let digits = value.replace(/\D/g, "");
  if (digits.length === 11 && digits.startsWith("1")) digits = digits.slice(1);
  if (!/^[2-9]\d{2}[2-9]\d{6}$/.test(digits)) return null;
  return digits;
}

export function formatUsPhone(digits: string): string {
  return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`;
}

function validateName(raw: unknown): Field<string> {
  const name = asTrimmedString(raw);
  if (!name) return { error: "Please enter your name." };
  if (name.length > NAME_MAX_LENGTH) return { error: `Name must be ${NAME_MAX_LENGTH} characters or fewer.` };
  return { value: name };
}

function validatePhone(raw: unknown): Field<string> {
  const text = asTrimmedString(raw);
  if (!text) return { error: "Please enter a phone number." };
  const phone = normalizeUsPhone(text);
  if (!phone) return { error: "Enter a 10-digit US phone number, e.g. (352) 555-0123." };
  return { value: phone };
}

function validateZip(raw: unknown): Field<string> {
  const zip = asTrimmedString(raw);
  if (!zip) return { error: "Please enter your ZIP code." };
  if (!/^\d{5}$/.test(zip)) return { error: "ZIP code must be 5 digits." };
  return { value: zip };
}

function validateBaleType(raw: unknown): Field<BaleType> {
  return isBaleType(raw) ? { value: raw } : { error: "Choose 2-string or 3-string bales." };
}

function validateBales(raw: unknown): Field<number> {
  const text = asTrimmedString(raw);
  if (!text) return { error: "Please enter the number of bales." };
  // digits only, so "10.5" or "1e3" don't sneak through Number()
  const bales = /^\d+$/.test(text) ? Number(text) : Number.NaN;
  if (!Number.isSafeInteger(bales) || bales < 1) {
    return { error: "Number of bales must be a whole number of at least 1." };
  }
  if (bales > MAX_BALES) {
    return { error: `For more than ${MAX_BALES.toLocaleString("en-US")} bales, please call the store.` };
  }
  return { value: bales };
}

export function validateDeliveryRequest(raw: RawDeliveryRequest): ValidationResult {
  const name = validateName(raw.name);
  const phone = validatePhone(raw.phone);
  const zip = validateZip(raw.zip);
  const baleType = validateBaleType(raw.baleType);
  const bales = validateBales(raw.bales);

  if (
    name.error === undefined &&
    phone.error === undefined &&
    zip.error === undefined &&
    baleType.error === undefined &&
    bales.error === undefined
  ) {
    return {
      ok: true,
      data: { name: name.value, phone: phone.value, zip: zip.value, baleType: baleType.value, bales: bales.value },
    };
  }

  const errors: FieldErrors = {};
  if (name.error) errors.name = name.error;
  if (phone.error) errors.phone = phone.error;
  if (zip.error) errors.zip = zip.error;
  if (baleType.error) errors.baleType = baleType.error;
  if (bales.error) errors.bales = bales.error;
  return { ok: false, errors };
}

// For the live quote. Returns null until zip, type and bales are all filled in.
export function quoteFromPartialInput(raw: { zip: unknown; baleType: unknown; bales: unknown }): QuoteResult | null {
  const zip = validateZip(raw.zip);
  const baleType = validateBaleType(raw.baleType);
  const bales = validateBales(raw.bales);
  if (zip.error !== undefined || baleType.error !== undefined || bales.error !== undefined) {
    return null;
  }
  return getDeliveryQuote({ zip: zip.value, baleType: baleType.value, bales: bales.value });
}
