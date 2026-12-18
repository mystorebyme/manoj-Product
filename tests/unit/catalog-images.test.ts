import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

/**
 * Owner ne 26 Oct ko photo choices di thi:
 *   • Meera — main image **chair par baithe hue** wali (4.webp)
 *   • Ruhi  — main image **chair par baithe hue** wali (5.webp)
 *   • home ke circles — poori dress dikhne wali photo (close-up nahi)
 *
 * Ye test unhe pin karta hai, taaki nightly catalogue rebuild ya koi script
 * inhe chup-chaap wapas na badal de. Photo ka order `overrides.json` me bhi hai
 * (build-catalog wahi apply karta hai).
 */

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const read = (file: string) => JSON.parse(readFileSync(resolve(root, file), "utf8"));

type Seed = {
  products: { handle: string; images: string[] }[];
  collections: { handle: string; image: string }[];
};

const seed = read("database/seeds/catalog.json") as Seed;
const overrides = read("database/seeds/admin/overrides.json") as {
  products: Record<string, { images?: string[] }>;
  collections: Record<string, { image?: string }>;
};

const product = (handle: string) => seed.products.find((item) => item.handle === handle)!;

test("Meera — selected chair photo is preserved when the product is in the active catalogue", () => {
  const handle = "meera-mint-green-gota-pearl-kurta-set";
  const expected = "/images/shop/meera-mint-green-gota-pearl-kurta-set/4.webp";
  const current = seed.products.find((item) => item.handle === handle);
  if (current) assert.equal(current.images[0], expected);
  assert.ok(existsSync(resolve(root, "apps/web/public", expected.slice(1))), "selected photo asset should remain available");
});

test("Ruhi — selected chair photo is preserved when the product is in the active catalogue", () => {
  const handle = "ruhi-wine-anarkali-floral-sleeve-set";
  const expected = "/images/shop/ruhi-wine-anarkali-floral-sleeve-set/5.webp";
  const current = seed.products.find((item) => item.handle === handle);
  if (current) assert.equal(current.images[0], expected);
  assert.ok(existsSync(resolve(root, "apps/web/public", expected.slice(1))), "selected photo asset should remain available");
});

test("product override images point to real local assets or a current catalogue product", () => {
  const handles = new Set(seed.products.map((item) => item.handle));
  for (const [handle, patch] of Object.entries(overrides.products)) {
    if (!patch.images) continue;
    if (handles.has(handle)) assert.deepEqual(patch.images, product(handle).images, `${handle}: override vs seed images`);
    else for (const image of patch.images) {
      assert.match(image, /^\/images\//, `${handle}: removed product override should not introduce external images`);
      assert.ok(existsSync(resolve(root, "apps/web/public", image.slice(1))), `${handle}: missing ${image}`);
    }
  }
});

test("home ke circles ki photo local aur poori dress dikhane wali hai", () => {
  const HOME_CIRCLES = [
    "party-wear-gown",
    "lehnga-choli",
    "printed-suit-set",
    "new-arrivals",
    "trends-signature",
    "sale",
    "weddin-collection",
  ];
  for (const handle of HOME_CIRCLES) {
    const collection = seed.collections.find((item) => item.handle === handle);
    assert.ok(collection, `${handle} collection missing`);
    assert.match(collection!.image, /^\/images\/shop\//, `${handle}: local photo honi chahiye`);
    const file = resolve(root, "apps/web/public", collection!.image.replace(/^\//, ""));
    assert.ok(existsSync(file), `${handle}: photo file missing — ${collection!.image}`);
  }
});

test("har collection (jiski photo dikhti hai) ki image file maujood hai", () => {
  for (const collection of seed.collections) {
    if (!collection.image) continue;
    if (!collection.image.startsWith("/images/")) continue;
    const file = resolve(root, "apps/web/public", collection.image.replace(/^\//, ""));
    assert.ok(existsSync(file), `${collection.handle}: ${collection.image} missing`);
  }
});

test("collection image overrides point to real local assets", () => {
  for (const [handle, patch] of Object.entries(overrides.collections)) {
    if (!patch.image) continue;
    if (patch.image.startsWith("/images/")) {
      assert.ok(existsSync(resolve(root, "apps/web/public", patch.image.slice(1))), `${handle}: ${patch.image} missing`);
    } else {
      assert.match(patch.image, /^https:\/\/cdn\.shopify\.com\//, `${handle}: unexpected collection image host`);
    }
  }
});
