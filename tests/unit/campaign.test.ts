import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

import {
  campaignPrice,
  NEW_YEAR_2027,
  realDiscountPercent,
  withCampaignPricing,
} from "../../apps/web/src/lib/campaign";
import type { Product } from "@liksha/types";

const root = process.cwd();
const catalog = JSON.parse(fs.readFileSync(path.join(root, "database/seeds/catalog.json"), "utf8")) as {
  products: Product[];
};

test("campaign price = MRP ka 30% (70% off), poore rupee me", () => {
  for (const mrp of [124_800, 199_667, 233_000, 459_900, 629_900]) {
    const price = campaignPrice(mrp, 70);
    assert.ok(price < mrp, `${mrp}: price MRP se kam nahi`);
    assert.equal(price % 100, 0, `${mrp}: poore rupee par round nahi hua`);
    assert.equal(realDiscountPercent(price, mrp), 70, `${mrp}: discount 70% nahi`);
  }
});

test("har catalogue product par asli discount exactly 70%", () => {
  let checked = 0;
  for (const product of catalog.products) {
    const mrp = product.compareAtPrice;
    if (!mrp || mrp <= product.price) continue;
    const price = campaignPrice(mrp, 70);
    assert.equal(
      realDiscountPercent(price, mrp),
      70,
      `${product.handle}: MRP ₹${mrp / 100} par discount 70% nahi aaya`,
    );
    checked += 1;
  }
  assert.ok(checked > 400, `kam se kam 400 products check hone chahiye (mila ${checked})`);
});

test("withCampaignPricing: price, MRP aur har size ka price sahi", () => {
  // imported product (jiski price abhi campaign ke bahar hai) — own products par
  // campaign dobara lagai jaaye to price wahi rehni chahiye (idempotent)
  const product = catalog.products.find((item) => (item as { source?: string }).source !== "own")!;
  const priced = withCampaignPricing(product, NEW_YEAR_2027);
  const mrp = product.compareAtPrice ?? product.price;
  assert.equal(priced.price, campaignPrice(mrp, 70), "campaign price 70% offer ke hisaab se honi chahiye");
  assert.equal(priced.compareAtPrice, product.compareAtPrice, "MRP chhedna nahi hai");
  assert.equal(realDiscountPercent(priced.price, mrp), 70);
  for (const [size, entry] of Object.entries(priced.sizePricing ?? {})) {
    assert.ok(entry.price <= product.sizePricing[size]!.price, `${size}: size price kam nahi hua`);
    assert.ok(entry.price < entry.compareAtPrice!, `${size}: size price MRP se kam nahi`);
  }
});

test("own product par campaign dobara lagane se price nahi badalti (idempotent)", (t) => {
  const own = catalog.products.find((item) => (item as { source?: string }).source === "own");
  if (!own) {
    t.skip("current seed catalogue me own-source product nahi hai");
    return;
  }
  const again = withCampaignPricing(own!, NEW_YEAR_2027);
  assert.equal(again.price, own!.price, "price same rehni chahiye");
  assert.equal(realDiscountPercent(again.price, again.compareAtPrice ?? 0), 70);
});

test("MRP na ho to campaign price nahi lagti (jhoothi discount nahi)", () => {
  const product = { ...catalog.products[0]!, compareAtPrice: null } as Product;
  const priced = withCampaignPricing(product, NEW_YEAR_2027);
  assert.equal(priced.price, product.price);
});

test("campaign window: New Year 2027 sale January tak", () => {
  const start = Date.parse(NEW_YEAR_2027.startAt);
  const end = Date.parse(NEW_YEAR_2027.endAt);
  assert.ok(end > start, "campaign end, start ke baad hona chahiye");
  assert.ok(Date.parse("2026-12-25T12:00:00+05:30") >= start);
  assert.ok(Date.parse("2026-12-25T12:00:00+05:30") <= end);
  assert.ok(Date.parse("2027-02-15T12:00:00+05:30") > end, "expired promotion nahi dikhni chahiye");
});

test("banner assets config me hain (teen breakpoints)", () => {
  for (const key of ["desktop", "tablet", "mobile"] as const) {
    assert.match(NEW_YEAR_2027.banners[key], /\/images\/banners\/new-year-sale-2027-hero\.webp$/);
    assert.ok(NEW_YEAR_2027.ratios[key] > 0);
  }
  assert.equal(NEW_YEAR_2027.discountPercent, 70);
});
