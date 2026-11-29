import assert from "node:assert/strict";
import test from "node:test";
import { districtsOf, provinces } from "../src/lib/marketplace/tr-locations.ts";

test("province suggestions cover 81 provinces and match typed names in any casing", () => {
  assert.equal(provinces.length, 81);
  assert.equal(districtsOf("istanbul").length, 39);
  assert.ok(districtsOf("İZMİR").includes("Konak"));
  assert.deepEqual(districtsOf("Atlantis"), []);
});
