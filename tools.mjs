import { z } from "zod";

const query = z
  .string()
  .trim()
  .min(1)
  .max(150)
  // Keep Unicode validation local. JSON Schema can't express the Unicode flag.
  .refine(
    (text) => /[\p{L}\p{N}℮]/u.test(text),
    "Include a letter, number or ℮ symbol.",
  );
const market = z
  .string()
  .trim()
  .min(1)
  .max(64)
  .describe("Market name, for example Canada, India, Australia, UK or EU.");
const product = z
  .string()
  .trim()
  .min(1)
  .max(64)
  .describe(
    "Product category, for example food, cosmetics, chemicals, supplements, electronics or packaging.",
  );
const scope = { market, product };
const search = {
  query,
  market: market.optional(),
  limit: z.number().int().min(1).max(10).optional(),
};
export const tools = {
  search_packaging_symbols: [
    "Look up packaging symbols by name, material code, issuer or short phrase. Cite the returned source and review date.",
    z.strictObject(search),
  ],
  identify_mark: [
    "Find candidates from a short visual description in words. No image input. Never treat a match as proof of identity.",
    z.strictObject({ description: query, market: market.optional() }),
  ],
  get_market_regulations: [
    "List relevant rule guides and authorities for a market. Optional product category. Missing coverage does not mean no rules apply.",
    z.strictObject({ market, product: product.optional() }),
  ],
  compare_markets: [
    "Compare source coverage for one product in two to four distinct markets. Does not determine legal equivalence.",
    z.strictObject({ markets: z.array(market).min(2).max(4), product }),
  ],
  find_artwork: [
    "Find the issuer, licensing route and reference terms by symbol name or ID. Never grants usage rights or returns artwork files.",
    z.strictObject(search),
  ],
  generate_checklist: [
    "Build a research checklist with traceable sources for a product and destination market. Never certifies compliance.",
    z.strictObject(scope),
  ],
};
