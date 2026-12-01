import { describe, expect, it } from "vitest";
import {
  findZone,
  getDeliveryQuote,
  InvalidQuoteInputError,
  ZONE_UPPER_BOUNDS_ARE_INCLUSIVE,
  type BaleType,
} from "@/lib/delivery";

const ZONE1_ZIP = "34474"; // 18 miles
const ZONE1_BOUNDARY_ZIP = "34482"; // exactly 25 miles
const ZONE2_ZIP = "34470"; // 31 miles
const ZONE2_BOUNDARY_ZIP = "32609"; // exactly 40 miles
const BEYOND_ZIP = "32084"; // 95 miles
const UNKNOWN_ZIP = "90210";

const quote = (zip: string, baleType: BaleType, bales: number) =>
  getDeliveryQuote({ zip, baleType, bales });

describe("Zone 1 ($40)", () => {
  it("qualifies at exactly 10 three-string bales", () => {
    expect(quote(ZONE1_ZIP, "3-string", 10)).toEqual({
      status: "ok",
      zone: 1,
      fee: 40,
      miles: 18,
    });
  });

  it("qualifies at exactly 15 two-string bales", () => {
    expect(quote(ZONE1_ZIP, "2-string", 15)).toEqual({
      status: "ok",
      zone: 1,
      fee: 40,
      miles: 18,
    });
  });

  it("does not qualify at 9 three-string bales, 1 missing", () => {
    expect(quote(ZONE1_ZIP, "3-string", 9)).toEqual({
      status: "below_minimum",
      zone: 1,
      fee: 40,
      minimum: 10,
      missing: 1,
    });
  });

  it("does not qualify at 14 two-string bales, 1 missing", () => {
    expect(quote(ZONE1_ZIP, "2-string", 14)).toEqual({
      status: "below_minimum",
      zone: 1,
      fee: 40,
      minimum: 15,
      missing: 1,
    });
  });

  it("reports the full shortfall for a single bale", () => {
    expect(quote(ZONE1_ZIP, "2-string", 1)).toMatchObject({
      status: "below_minimum",
      missing: 14,
    });
  });

  it("applies the minimum to the chosen bale type only", () => {
    expect(quote(ZONE1_ZIP, "3-string", 12).status).toBe("ok");
    expect(quote(ZONE1_ZIP, "2-string", 12)).toMatchObject({
      status: "below_minimum",
      missing: 3,
    });
  });
});

describe("Zone 2 ($55)", () => {
  it("qualifies at exactly 25 three-string bales", () => {
    expect(quote(ZONE2_ZIP, "3-string", 25)).toEqual({
      status: "ok",
      zone: 2,
      fee: 55,
      miles: 31,
    });
  });

  it("qualifies at exactly 40 two-string bales", () => {
    expect(quote(ZONE2_ZIP, "2-string", 40)).toEqual({
      status: "ok",
      zone: 2,
      fee: 55,
      miles: 31,
    });
  });

  it("does not qualify at 24 three-string bales, 1 missing", () => {
    expect(quote(ZONE2_ZIP, "3-string", 24)).toEqual({
      status: "below_minimum",
      zone: 2,
      fee: 55,
      minimum: 25,
      missing: 1,
    });
  });

  it("does not qualify at 39 two-string bales, 1 missing", () => {
    expect(quote(ZONE2_ZIP, "2-string", 39)).toEqual({
      status: "below_minimum",
      zone: 2,
      fee: 55,
      minimum: 40,
      missing: 1,
    });
  });
});

describe("zone boundaries (decision pending client confirmation)", () => {
  it("uses inclusive upper bounds", () => {
    expect(ZONE_UPPER_BOUNDS_ARE_INCLUSIVE).toBe(true);
  });

  it("puts exactly 25.0 miles in Zone 1", () => {
    expect(findZone(25)?.zone).toBe(1);
    expect(quote(ZONE1_BOUNDARY_ZIP, "3-string", 10)).toEqual({
      status: "ok",
      zone: 1,
      fee: 40,
      miles: 25,
    });
  });

  it("puts just over 25 miles in Zone 2", () => {
    expect(findZone(25.1)?.zone).toBe(2);
  });

  it("puts exactly 40.0 miles in Zone 2", () => {
    expect(findZone(40)?.zone).toBe(2);
    expect(quote(ZONE2_BOUNDARY_ZIP, "3-string", 25)).toEqual({
      status: "ok",
      zone: 2,
      fee: 55,
      miles: 40,
    });
  });

  it("treats just over 40 miles as beyond the delivery zones", () => {
    expect(findZone(40.1)).toBeNull();
  });

  it("puts 0 miles in Zone 1", () => {
    expect(findZone(0)?.zone).toBe(1);
  });
});

describe("beyond 40 miles", () => {
  it("returns a custom quote with no fee, whatever the bale count", () => {
    expect(quote(BEYOND_ZIP, "3-string", 1)).toEqual({ status: "custom_quote", miles: 95 });
    expect(quote(BEYOND_ZIP, "2-string", 500)).toEqual({ status: "custom_quote", miles: 95 });
  });
});

describe("unknown ZIP", () => {
  it("returns unknown_zip instead of guessing a zone", () => {
    expect(quote(UNKNOWN_ZIP, "3-string", 100)).toEqual({ status: "unknown_zip" });
  });
});

describe("invalid input is rejected", () => {
  const cases: Array<[string, Parameters<typeof getDeliveryQuote>[0]]> = [
    ["0 bales", { zip: ZONE1_ZIP, baleType: "3-string", bales: 0 }],
    ["negative bales", { zip: ZONE1_ZIP, baleType: "3-string", bales: -5 }],
    ["fractional bales", { zip: ZONE1_ZIP, baleType: "3-string", bales: 10.5 }],
    ["NaN bales", { zip: ZONE1_ZIP, baleType: "3-string", bales: Number.NaN }],
    ["4-digit ZIP", { zip: "3447", baleType: "3-string", bales: 10 }],
    ["6-digit ZIP", { zip: "344740", baleType: "3-string", bales: 10 }],
    ["ZIP+4", { zip: "34474-1234", baleType: "3-string", bales: 10 }],
    ["letters in ZIP", { zip: "3447a", baleType: "3-string", bales: 10 }],
    ["empty ZIP", { zip: "", baleType: "3-string", bales: 10 }],
    ["unknown bale type", { zip: ZONE1_ZIP, baleType: "4-string" as BaleType, bales: 10 }],
  ];

  it.each(cases)("throws InvalidQuoteInputError for %s", (_label, input) => {
    expect(() => getDeliveryQuote(input)).toThrow(InvalidQuoteInputError);
  });

  it("names the offending field", () => {
    try {
      getDeliveryQuote({ zip: ZONE1_ZIP, baleType: "3-string", bales: 0 });
      expect.unreachable();
    } catch (error) {
      expect((error as InvalidQuoteInputError).field).toBe("bales");
    }
  });
});

describe("money", () => {
  it("returns whole-dollar integer fees", () => {
    for (const zip of [ZONE1_ZIP, ZONE2_ZIP]) {
      const result = quote(zip, "3-string", 100);
      expect(result.status).toBe("ok");
      if (result.status === "ok") expect(Number.isInteger(result.fee)).toBe(true);
    }
  });
});
