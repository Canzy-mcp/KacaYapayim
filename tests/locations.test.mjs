import test from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { allLocationPaths, buildLocationIndex, categoryLabel, displayPlace, locationPath, locationTitle, popularCombos, providerCount, resolvePlace, slugify } from "../src/lib/marketing/locations.ts";
import { clampBudget, parseRequestPrefill, requestHref } from "../src/lib/marketplace/prefill.ts";
const coreSource = new URL("../packages/core/src/marketplace.ts", import.meta.url).href;
registerHooks({ resolve: (specifier, context, nextResolve) => nextResolve(specifier === "@kacayapayim/core/marketplace" ? coreSource : specifier, context) });
const { requestReturnPath } = await import("../src/lib/account/home.ts");
const { guideMetaDescriptions, guideFaqs, guideRelatedSlugs } = await import("../src/lib/marketing/guides-data.ts");
const { guides } = await import("../src/lib/marketing/content.ts");

test("slugify folds Turkish letters", () => {
  assert.equal(slugify("İstanbul"), "istanbul");
  assert.equal(slugify("Kadıköy"), "kadikoy");
  assert.equal(slugify("Çanakkale Şişli Ğ Ö Ü"), "canakkale-sisli-g-o-u");
  assert.equal(slugify("  Afyonkarahisar / Merkez "), "afyonkarahisar-merkez");
  assert.equal(slugify("IĞDIR"), "igdir");
  assert.equal(slugify("***"), "");
});

const payload = {
  categories: [{ slug: "boya", name: "Boya ve badana" }, { slug: "elektrik", name: "Elektrik" }],
  rows: [
    { city: "istanbul", district: null, category: "boya", providers: 2 },
    { city: "İstanbul", district: "Kadıköy", category: "boya", providers: 2 },
    { city: "İstanbul", district: null, category: "elektrik", providers: 1 },
  ],
};

test("location index only yields combinations with providers", () => {
  const index = buildLocationIndex(payload);
  assert.equal(resolvePlace(index, "istanbul")?.city, "İstanbul");
  assert.equal(resolvePlace(index, "ankara"), null);
  assert.equal(resolvePlace(index, "istanbul", "uskudar"), null);
  assert.equal(providerCount(index, "istanbul", "boya"), 2);
  assert.equal(providerCount(index, "istanbul", "tesisat"), 0);
  assert.equal(providerCount(index, "istanbul", "elektrik", "kadikoy"), 0);
  assert.equal(providerCount(index, "istanbul", "boya", "kadikoy"), 2);
  assert.deepEqual(allLocationPaths(index).sort(), ["/usta-bul/sehir/istanbul", "/usta-bul/sehir/istanbul/boya", "/usta-bul/sehir/istanbul/elektrik", "/usta-bul/sehir/istanbul/kadikoy/boya"].sort());
  assert.equal(popularCombos(index, "boya")[0].label, "İstanbul Boyacı");
  assert.equal(locationPath("istanbul", "boya", "kadikoy"), "/usta-bul/sehir/istanbul/kadikoy/boya");
});

test("place names and titles stay tidy and short", () => {
  assert.equal(displayPlace(["istanbul", "İstanbul"]), "İstanbul");
  assert.equal(displayPlace(["ANKARA"]), "Ankara");
  assert.equal(categoryLabel("boya", "Boya ve badana"), "Boyacı");
  assert.equal(categoryLabel("cati", "Çatı ve yalıtım"), "Çatı ve yalıtım");
  assert.equal(locationTitle("Kadıköy", "Boyacı"), "Kadıköy Boyacı Ustaları");
  assert.ok(locationTitle("Kemalpaşa Mahallesi Uzunköprü", "Fayans ve seramik").length <= 47);
});

test("budget prefill is validated and clamped", () => {
  assert.equal(clampBudget("82200"), "82200");
  for (const bad of ["0", "-5", "1e9", "12.5", "99999999999", "", " 5", "abc", ["5"], undefined]) assert.equal(clampBudget(bad), "");
  assert.equal(parseRequestPrefill({ budget: "82200" }, []).budget, "82200");
  assert.equal("budget" in parseRequestPrefill({ budget: "x" }, []), false);
  assert.equal(requestHref({ category: "boya", budget: "82200" }), "/talepler/yeni?category=boya&budget=82200");
  const href = requestHref({ category: "elektrik", budget: "30000" });
  assert.equal(requestReturnPath(href), href);
  assert.equal(requestReturnPath("/talepler/yeni?budget=0"), undefined);
  assert.equal(requestReturnPath("/talepler/yeni?budget=1.5"), undefined);
});

test("guides have 120-155 char descriptions, FAQ and three related guides", () => {
  for (const g of guides) {
    const d = guideMetaDescriptions[g.slug];
    assert.ok(d.length >= 120 && d.length <= 155, `${g.slug} ${d.length}`);
    assert.ok(guideFaqs[g.slug]?.length >= 2, g.slug);
    assert.equal(guideRelatedSlugs[g.slug].length, 3);
  }
});
