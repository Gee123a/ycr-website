import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { registerHooks } from "node:module";
import { test } from "node:test";

// Node doesn't know the "@/" alias from tsconfig.json.
registerHooks({
  resolve: (specifier, context, next) =>
    specifier.startsWith("@/")
      ? next(new URL(`../${specifier.slice(2)}.ts`, import.meta.url).href, context)
      : next(specifier, context),
});
const { isValidCallbackSignature, transactionSignature, newOrderCode, ticketPrice, registrationModeAt } =
  await import("./payments.service.ts");
const { YCR_OPENS_AT } = await import("../lib/constants.ts");

const KEY = "test-private-key";
const body = JSON.stringify({ reference: "T0001", merchant_ref: "YCR-2026-ABCD1234", status: "PAID" });
const signed = createHmac("sha256", KEY).update(body).digest("hex");

test("accepts a callback signed with the private key", () => {
  assert.equal(isValidCallbackSignature(body, signed, KEY), true);
});

test("rejects a wrong key, a changed body, an empty or a short signature", () => {
  assert.equal(isValidCallbackSignature(body, signed, "other-key"), false);
  assert.equal(isValidCallbackSignature(body.replace("PAID", "PAID "), signed, KEY), false);
  assert.equal(isValidCallbackSignature(body, "", KEY), false);
  assert.equal(isValidCallbackSignature(body, signed.slice(0, 10), KEY), false);
});

test("signs a transaction as merchant code + order code + amount", () => {
  const expected = createHmac("sha256", KEY).update("T1234YCR-2026-ABCD1234150000").digest("hex");
  assert.equal(transactionSignature("T1234", "YCR-2026-ABCD1234", 150000, KEY), expected);
});

test("order codes look like YCR-<year>-<8 hex>", () => {
  assert.match(newOrderCode(new Date("2026-12-15")), /^YCR-2026-[0-9A-F]{8}$/);
});

test("prices tickets from the shared constants", () => {
  assert.equal(ticketPrice("webinar", 1).totalIdr, 50_000);
  assert.deepEqual(ticketPrice("ycr", 4), { subtotalIdr: 600_000, discountIdr: 0, perPersonIdr: 150_000, totalIdr: 600_000 });
  assert.equal(ticketPrice("ycr", 5).perPersonIdr, 135_000);
  assert.equal(ticketPrice("ycr", 9).totalIdr, 1_215_000);
  assert.deepEqual(ticketPrice("ycr", 10), { subtotalIdr: 1_500_000, discountIdr: 300_000, perPersonIdr: 120_000, totalIdr: 1_200_000 });
});

test("switches from webinar to YCR at YCR_OPENS_AT", () => {
  assert.equal(registrationModeAt(YCR_OPENS_AT - 1), "webinar");
  assert.equal(registrationModeAt(YCR_OPENS_AT), "ycr");
});
