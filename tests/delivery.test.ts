import { describe, expect, it } from "vitest";
import {
  findZone,
  getDeliveryQuote,
  InvalidQuoteInputError,
  ZIP_ROAD_MILES,
  type BaleType,
} from "@/lib/delivery";
import { CUSTOM_QUOTE_MESSAGE } from "@/lib/store";

// sample zips from the brief
const ZIP_3_0 = "32696";
const ZIP_25_0 = "32621";
const ZIP_25_1 = "32669";
const ZIP_40_0 = "34470";
const ZIP_40_1 = "32601";
const UNKNOWN_ZIP = "90210";

const quote = (zip: string, baleType: BaleType, bales: number) =>
  getDeliveryQuote({ zip, baleType, bales });

describe("zip list", () => {
  it("has exactly the brief's sample data", () => {
    expect(ZIP_ROAD_MILES).toEqual({
      "32696": 3.0,
      "32621": 25.0,
      "32669": 25.1,
      "34470": 40.0,
      "32601": 40.1,
    });
  });
});

describe("Zone 1 ($40)", () => {
  it("qualifies at exactly 10 three-string bales", () => {
    expect(quote(ZIP_3_0, "3-string", 10)).toEqual({ status: "ok", zone: 1, fee: 40, miles: 3.0 });
  });

  it("qualifies at exactly 15 two-string bales", () => {
    expect(quote(ZIP_3_0, "2-string", 15)).toEqual({ status: "ok", zone: 1, fee: 40, miles: 3.0 });
  });

  it("9 three-string bales is 1 short", () => {
    expect(quote(ZIP_3_0, "3-string", 9)).toEqual({
      status: "below_minimum",
      zone: 1,
      fee: 40,
      minimum: 10,
      missing: 1,
    });
  });

  it("14 two-string bales is 1 short", () => {
    expect(quote(ZIP_3_0, "2-string", 14)).toEqual({
      status: "below_minimum",
      zone: 1,
      fee: 40,
      minimum: 15,
      missing: 1,
    });
  });

  it("1 bale reports the full shortfall", () => {
    expect(quote(ZIP_3_0, "2-string", 1)).toMatchObject({ status: "below_minimum", missing: 14 });
  });

  it("only counts the bale type picked", () => {
    expect(quote(ZIP_3_0, "3-string", 12).status).toBe("ok");
    expect(quote(ZIP_3_0, "2-string", 12)).toMatchObject({ status: "below_minimum", missing: 3 });
  });
});

describe("Zone 2 ($55)", () => {
  it("qualifies at exactly 25 three-string bales", () => {
    expect(quote(ZIP_25_1, "3-string", 25)).toEqual({ status: "ok", zone: 2, fee: 55, miles: 25.1 });
  });

  it("qualifies at exactly 40 two-string bales", () => {
    expect(quote(ZIP_25_1, "2-string", 40)).toEqual({ status: "ok", zone: 2, fee: 55, miles: 25.1 });
  });

  it("24 three-string bales is 1 short", () => {
    expect(quote(ZIP_25_1, "3-string", 24)).toEqual({
      status: "below_minimum",
      zone: 2,
      fee: 55,
      minimum: 25,
      missing: 1,
    });
  });

  it("39 two-string bales is 1 short", () => {
    expect(quote(ZIP_25_1, "2-string", 39)).toEqual({
      status: "below_minimum",
      zone: 2,
      fee: 55,
      minimum: 40,
      missing: 1,
    });
  });
});

describe("boundaries", () => {
  it("25.0 miles is zone 1", () => {
    expect(quote(ZIP_25_0, "3-string", 10)).toEqual({ status: "ok", zone: 1, fee: 40, miles: 25.0 });
  });

  it("25.1 miles is zone 2", () => {
    expect(quote(ZIP_25_1, "3-string", 25)).toMatchObject({ status: "ok", zone: 2, fee: 55 });
    // zone 1 minimum isn't enough anymore
    expect(quote(ZIP_25_1, "3-string", 10)).toMatchObject({ status: "below_minimum", zone: 2, missing: 15 });
  });

  it("40.0 miles is zone 2", () => {
    expect(quote(ZIP_40_0, "3-string", 25)).toEqual({ status: "ok", zone: 2, fee: 55, miles: 40.0 });
  });

  it("40.1 miles is a custom quote", () => {
    expect(quote(ZIP_40_1, "3-string", 25)).toEqual({ status: "custom_quote", miles: 40.1 });
  });

  it("findZone handles the edges", () => {
    expect(findZone(0)?.zone).toBe(1);
    expect(findZone(25.0)?.zone).toBe(1);
    expect(findZone(25.1)?.zone).toBe(2);
    expect(findZone(40.0)?.zone).toBe(2);
    expect(findZone(40.1)).toBeNull();
  });
});

describe("custom quote", () => {
  it("has no fee or minimum, whatever the bale count", () => {
    expect(quote(ZIP_40_1, "3-string", 1)).toEqual({ status: "custom_quote", miles: 40.1 });
    expect(quote(ZIP_40_1, "2-string", 500)).toEqual({ status: "custom_quote", miles: 40.1 });
  });

  it("message matches the brief exactly", () => {
    expect(CUSTOM_QUOTE_MESSAGE).toBe("Call for a custom quote: (352) 528-1255");
  });
});

describe("unknown zip", () => {
  it("returns unknown_zip, no guessing", () => {
    expect(quote(UNKNOWN_ZIP, "3-string", 100)).toEqual({ status: "unknown_zip" });
  });

  it("old zips that aren't in the brief are unknown", () => {
    expect(quote("34474", "3-string", 10)).toEqual({ status: "unknown_zip" });
  });
});

describe("bad input throws", () => {
  const cases: Array<[string, Parameters<typeof getDeliveryQuote>[0]]> = [
    ["0 bales", { zip: ZIP_3_0, baleType: "3-string", bales: 0 }],
    ["negative bales", { zip: ZIP_3_0, baleType: "3-string", bales: -5 }],
    ["fractional bales", { zip: ZIP_3_0, baleType: "3-string", bales: 10.5 }],
    ["NaN bales", { zip: ZIP_3_0, baleType: "3-string", bales: Number.NaN }],
    ["4-digit zip", { zip: "3269", baleType: "3-string", bales: 10 }],
    ["6-digit zip", { zip: "326960", baleType: "3-string", bales: 10 }],
    ["zip+4", { zip: "32696-1234", baleType: "3-string", bales: 10 }],
    ["letters in zip", { zip: "3269a", baleType: "3-string", bales: 10 }],
    ["empty zip", { zip: "", baleType: "3-string", bales: 10 }],
    ["unknown bale type", { zip: ZIP_3_0, baleType: "4-string" as BaleType, bales: 10 }],
  ];

  it.each(cases)("%s", (_label, input) => {
    expect(() => getDeliveryQuote(input)).toThrow(InvalidQuoteInputError);
  });

  it("says which field is wrong", () => {
    try {
      getDeliveryQuote({ zip: ZIP_3_0, baleType: "3-string", bales: 0 });
      expect.unreachable();
    } catch (error) {
      expect((error as InvalidQuoteInputError).field).toBe("bales");
    }
  });
});

describe("money", () => {
  it("fees are whole dollars", () => {
    for (const zip of [ZIP_3_0, ZIP_40_0]) {
      const result = quote(zip, "3-string", 100);
      expect(result.status).toBe("ok");
      if (result.status === "ok") expect(Number.isInteger(result.fee)).toBe(true);
    }
  });
});
