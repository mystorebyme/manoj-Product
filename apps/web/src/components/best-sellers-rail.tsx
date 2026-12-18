"use client";

import { useEffect, useState } from "react";
import { readJson } from "@/lib/http-json";
import { ProductCard } from "@/components/product-card";
import type { Product } from "@/types/catalog";

/**
 * Best sellers rail — server par orders se ranked list aati hai (SEO + instant paint),
 * phir client `/api/best-sellers` se taaza ranking le leta hai.
 *
 * Static preview (GitHub Pages) par API nahi hota → server wali list hi rehti hai,
 * isliye kuch toota nahi dikhta.
 */
export function BestSellersRail({
  initial,
  initiallyBasedOnOrders,
}: {
  initial: Product[];
  initiallyBasedOnOrders: boolean;
}) {
  const [products, setProducts] = useState<Product[]>(initial);
  const [basedOnOrders, setBasedOnOrders] = useState(initiallyBasedOnOrders);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const response = await fetch("/api/best-sellers?limit=8", { cache: "no-store" });
        if (!response.ok) throw new Error(String(response.status));
        const parsed = await readJson<{ products?: Product[]; basedOnOrders?: number }>(response);
        const next = parsed.data?.products;
        if (!cancelled && Array.isArray(next) && next.length) {
          setProducts(next);
          setBasedOnOrders((parsed.data?.basedOnOrders ?? 0) > 0);
        }
      } catch {
        // offline/preview — server list hi dikhti rahegi
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  if (!products.length) return null;

  return (
    <section className="container-liksha py-10 lg:py-14" data-testid="best-sellers">
      <div className="flex flex-col items-center text-center">
        <h2 className="font-display text-[26px] leading-tight font-medium tracking-[.03em] text-[#14100e] sm:text-[32px]">
          {basedOnOrders ? "Best sellers" : "Featured picks"}
        </h2>
        <p className="mt-1 text-[11.5px] tracking-[.14em] text-[#a3948a] uppercase">
          {basedOnOrders
            ? "Ranked by recorded orders; refreshed as sales are saved"
            : "A curated edit — not ranked by sales"}
        </p>
      </div>
      <div className="mt-7 grid grid-cols-2 gap-x-2.5 gap-y-7 sm:gap-x-5 lg:grid-cols-4">
        {products.slice(0, 8).map((product) => (
          <ProductCard key={product.handle} product={product} />
        ))}
      </div>
    </section>
  );
}
