import test from "node:test";
import assert from "node:assert/strict";
import { formatPriceBand, formatResponseTime, parseTrustForm } from "../src/lib/marketplace/trust.ts";

const form = (values) => { const data = new FormData(); for (const [k, v] of Object.entries(values)) data.set(k, v); return data; };

test("response time buckets round up and hide when unknown", () => {
  assert.equal(formatResponseTime(null), null);
  assert.equal(formatResponseTime(10), "Genelde 15 dakika içinde yanıt verir");
  assert.equal(formatResponseTime(45), "Genelde 1 saat içinde yanıt verir");
  assert.equal(formatResponseTime(100), "Genelde 2 saat içinde yanıt verir");
  assert.equal(formatResponseTime(1500), "Genelde 2 gün içinde yanıt verir");
});

test("price band needs a minimum and keeps the discovery caveat", () => {
  assert.equal(formatPriceBand(null, 500), null);
  assert.equal(formatPriceBand(1500, 3000), "Başlangıç: ₺1.500 – ₺3.000, kesin fiyat keşiften sonra");
  assert.equal(formatPriceBand(800, null), "Başlangıç: ₺800 ve üzeri, kesin fiyat keşiften sonra");
});

test("trust form validates hours and price band", () => {
  assert.deepEqual(parseTrustForm(form({ hours: " Hafta içi 08:00–18:00 ", price_min: "1.500", price_max: "3000" })), { hours: "Hafta içi 08:00–18:00", min: 1500, max: 3000 });
  assert.deepEqual(parseTrustForm(form({})), { hours: null, min: null, max: null });
  assert.ok(parseTrustForm(form({ price_max: "500" })).error);
  assert.ok(parseTrustForm(form({ price_min: "500", price_max: "100" })).error);
  assert.ok(parseTrustForm(form({ price_min: "abc" })).error);
  assert.ok(parseTrustForm(form({ hours: "x".repeat(121) })).error);
});
