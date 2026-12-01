// Delivery rules from https://farmersdirecthay.com/delivery
// Keep this file pure (no React / Next / Supabase). Money is whole dollars.

export const BALE_TYPES = ["2-string", "3-string"] as const;
export type BaleType = (typeof BALE_TYPES)[number];

export type ZoneNumber = 1 | 2;

// 25.0 mi = zone 1, 40.0 mi = zone 2. Waiting on the client to confirm.
export const ZONE_UPPER_BOUNDS_ARE_INCLUSIVE = true;

export interface ZoneRule {
  zone: ZoneNumber;
  maxMiles: number;
  fee: number;
  minimumBales: Readonly<Record<BaleType, number>>;
}

export const ZONES: readonly ZoneRule[] = [
  { zone: 1, maxMiles: 25, fee: 40, minimumBales: { "3-string": 10, "2-string": 15 } },
  { zone: 2, maxMiles: 40, fee: 55, minimumBales: { "3-string": 25, "2-string": 40 } },
];

// Real ZIPs from the client's page, but the miles are made up (INVENTED).
export const ZIP_ROAD_MILES: Readonly<Record<string, number>> = {
  "34474": 18, // Ocala, $40 zip
  "34482": 25, // Ocala, $40 zip - boundary
  "34470": 31, // Ocala, $55 zip
  "32609": 40, // Gainesville, $55 zip - boundary
  "32084": 95, // St. Augustine, too far
};

export interface QuoteInput {
  zip: string;
  baleType: BaleType;
  bales: number;
}

export type QuoteResult =
  | { status: "ok"; zone: ZoneNumber; fee: number; miles: number }
  | { status: "below_minimum"; zone: ZoneNumber; fee: number; minimum: number; missing: number }
  | { status: "custom_quote"; miles: number }
  | { status: "unknown_zip" };

export class InvalidQuoteInputError extends Error {
  constructor(
    public readonly field: keyof QuoteInput,
    message: string,
  ) {
    super(message);
    this.name = "InvalidQuoteInputError";
  }
}

export function isBaleType(value: unknown): value is BaleType {
  return (BALE_TYPES as readonly unknown[]).includes(value);
}

export function findZone(miles: number): ZoneRule | null {
  for (const rule of ZONES) {
    const inside = ZONE_UPPER_BOUNDS_ARE_INCLUSIVE ? miles <= rule.maxMiles : miles < rule.maxMiles;
    if (inside) return rule;
  }
  return null;
}

export function getDeliveryQuote({ zip, baleType, bales }: QuoteInput): QuoteResult {
  if (typeof zip !== "string" || !/^\d{5}$/.test(zip)) {
    throw new InvalidQuoteInputError("zip", "ZIP code must be exactly 5 digits.");
  }
  if (!isBaleType(baleType)) {
    throw new InvalidQuoteInputError("baleType", "Bale type must be '2-string' or '3-string'.");
  }
  if (!Number.isSafeInteger(bales) || bales < 1) {
    throw new InvalidQuoteInputError("bales", "Number of bales must be a whole number of at least 1.");
  }

  // don't guess, the store will call
  if (!Object.hasOwn(ZIP_ROAD_MILES, zip)) {
    return { status: "unknown_zip" };
  }
  const miles = ZIP_ROAD_MILES[zip];

  const rule = findZone(miles);
  if (!rule) {
    return { status: "custom_quote", miles };
  }

  const minimum = rule.minimumBales[baleType];
  if (bales < minimum) {
    return { status: "below_minimum", zone: rule.zone, fee: rule.fee, minimum, missing: minimum - bales };
  }

  return { status: "ok", zone: rule.zone, fee: rule.fee, miles };
}
