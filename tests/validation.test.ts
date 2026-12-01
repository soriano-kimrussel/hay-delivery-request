import { describe, expect, it } from "vitest";
import {
  formatUsPhone,
  MAX_BALES,
  normalizeUsPhone,
  quoteFromPartialInput,
  validateDeliveryRequest,
  type RawDeliveryRequest,
} from "@/lib/validation";

const valid: RawDeliveryRequest = {
  name: "  Jane Rider ",
  phone: "(352) 528-1255",
  zip: "32696",
  baleType: "3-string",
  bales: "10",
};

describe("validateDeliveryRequest", () => {
  it("accepts a valid request and normalises it", () => {
    expect(validateDeliveryRequest(valid)).toEqual({
      ok: true,
      data: {
        name: "Jane Rider",
        phone: "3525281255",
        zip: "32696",
        baleType: "3-string",
        bales: 10,
      },
    });
  });

  it("requires every field", () => {
    const result = validateDeliveryRequest({});
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(Object.keys(result.errors).sort()).toEqual(
        ["bales", "baleType", "name", "phone", "zip"].sort(),
      );
    }
  });

  it("treats whitespace-only name as missing", () => {
    const result = validateDeliveryRequest({ ...valid, name: "   " });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors.name).toBeDefined();
  });

  it.each(["3447", "344740", "3447a", "34474-1234", " "])("rejects ZIP %j", (zip) => {
    const result = validateDeliveryRequest({ ...valid, zip });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors.zip).toBeDefined();
  });

  it.each(["0", "-1", "10.5", "1e3", "abc", "", String(MAX_BALES + 1)])(
    "rejects bales %j",
    (bales) => {
      const result = validateDeliveryRequest({ ...valid, bales });
      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.errors.bales).toBeDefined();
    },
  );

  it("accepts bales as a number too", () => {
    expect(validateDeliveryRequest({ ...valid, bales: 15 }).ok).toBe(true);
  });

  it("rejects an unknown bale type", () => {
    const result = validateDeliveryRequest({ ...valid, baleType: "4-string" });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors.baleType).toBeDefined();
  });
});

describe("normalizeUsPhone", () => {
  it.each([
    ["(352) 528-1255", "3525281255"],
    ["352-528-1255", "3525281255"],
    ["352.528.1255", "3525281255"],
    ["3525281255", "3525281255"],
    ["+1 352 528 1255", "3525281255"],
    ["1-352-528-1255", "3525281255"],
  ])("accepts %j", (input, expected) => {
    expect(normalizeUsPhone(input)).toBe(expected);
  });

  it.each([
    "528-1255", // too short
    "352528125512", // too long
    "(052) 528-1255", // area code starts with 0
    "(352) 128-1255", // exchange starts with 1
    "352-528-1255 ext 4", // extensions / letters
    "352-CALL-HAY",
    "352+528+1255",
  ])("rejects %j", (input) => {
    expect(normalizeUsPhone(input)).toBeNull();
  });

  it("formats digits for display", () => {
    expect(formatUsPhone("3525281255")).toBe("(352) 528-1255");
  });
});

describe("quoteFromPartialInput", () => {
  it("returns null until ZIP, bale type and bales are all valid", () => {
    expect(quoteFromPartialInput({ zip: "344", baleType: "3-string", bales: "10" })).toBeNull();
    expect(quoteFromPartialInput({ zip: "32696", baleType: undefined, bales: "10" })).toBeNull();
    expect(quoteFromPartialInput({ zip: "32696", baleType: "3-string", bales: "" })).toBeNull();
    expect(quoteFromPartialInput({ zip: "32696", baleType: "3-string", bales: "0" })).toBeNull();
  });

  it("returns the rules-module quote once input is complete", () => {
    expect(quoteFromPartialInput({ zip: "32696", baleType: "3-string", bales: "9" })).toEqual({
      status: "below_minimum",
      zone: 1,
      fee: 40,
      minimum: 10,
      missing: 1,
    });
  });
});
