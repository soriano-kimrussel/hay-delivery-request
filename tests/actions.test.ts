import { beforeEach, describe, expect, it, vi } from "vitest";

// fake supabase, select should never get called
const insert = vi.fn();
const select = vi.fn();
const from = vi.fn(() => ({ insert, select }));
vi.mock("@/lib/supabase/server", () => ({
  createAnonSupabaseClient: () => ({ from }),
}));

const { submitDeliveryRequest } = await import("@/app/actions");

function form(fields: Record<string, string>) {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) data.set(key, value);
  return data;
}

const VALID = {
  name: "Jane Rider",
  phone: "(352) 528-1255",
  zip: "34474",
  baleType: "3-string",
  bales: "10",
};

beforeEach(() => {
  vi.clearAllMocks();
  insert.mockResolvedValue({ error: null });
});

describe("submitDeliveryRequest", () => {
  it("recalculates the quote on the server and ignores client-sent fee/zone", async () => {
    const state = await submitDeliveryRequest(
      { status: "idle" },
      form({ ...VALID, fee: "0", zone: "1", quote_status: "ok" }),
    );
    expect(state).toMatchObject({ status: "success", quote: { status: "ok", zone: 1, fee: 40 } });
    expect(from).toHaveBeenCalledWith("delivery_requests");
    expect(insert).toHaveBeenCalledWith({
      name: "Jane Rider",
      phone: "3525281255",
      zip: "34474",
      bale_type: "3-string",
      bales: 10,
      zone: 1,
      fee: 40,
      quote_status: "ok",
    });
    expect(select).not.toHaveBeenCalled();
  });

  it("saves Zone 2 with the Zone 2 fee", async () => {
    await submitDeliveryRequest({ status: "idle" }, form({ ...VALID, zip: "34470", bales: "25" }));
    expect(insert).toHaveBeenCalledWith(expect.objectContaining({ zone: 2, fee: 55 }));
  });

  it.each([
    ["custom_quote", "32084"],
    ["unknown_zip", "90210"],
  ])("saves %s as a call-back with no zone or fee", async (status, zip) => {
    const state = await submitDeliveryRequest({ status: "idle" }, form({ ...VALID, zip }));
    expect(state.status).toBe("success");
    expect(insert).toHaveBeenCalledWith(
      expect.objectContaining({ zip, zone: null, fee: null, quote_status: status }),
    );
  });

  it("does not save an order below the minimum", async () => {
    const state = await submitDeliveryRequest({ status: "idle" }, form({ ...VALID, bales: "9" }));
    expect(state).toMatchObject({ status: "below_minimum", quote: { missing: 1 } });
    expect(insert).not.toHaveBeenCalled();
  });

  it("does not save invalid input and returns field errors", async () => {
    const state = await submitDeliveryRequest(
      { status: "idle" },
      form({ ...VALID, zip: "123", bales: "0", phone: "nope" }),
    );
    expect(state.status).toBe("invalid");
    if (state.status === "invalid") {
      expect(Object.keys(state.errors).sort()).toEqual(["bales", "phone", "zip"]);
    }
    expect(insert).not.toHaveBeenCalled();
  });

  it("returns a generic error when the insert fails", async () => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
    insert.mockResolvedValue({ error: { code: "42501", message: "permission denied" } });
    const state = await submitDeliveryRequest({ status: "idle" }, form(VALID));
    expect(state).toEqual({ status: "error", message: "We couldn't save your request." });
    consoleError.mockRestore();
  });
});
