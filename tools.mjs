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
const context = {
  subtype: z
    .string()
    .trim()
    .min(1)
    .max(64)
    .optional()
    .describe(
      "For example beer or alcoholic beverages. Unknown subtypes are flagged.",
    ),
  packLevel: z
    .enum(["single", "individual", "outer"])
    .optional()
    .describe(
      "Single layer, individual unit in a multipack, or outer package.",
    ),
  volumeMl: z
    .number()
    .positive()
    .max(10000000)
    .optional()
    .describe(
      "Net volume in millilitres of this unit, never the multipack total.",
    ),
  abvPercent: z
    .number()
    .min(0)
    .max(100)
    .optional()
    .describe("Alcohol by volume at 20 °C. Supply 4.8 for 4.8%."),
  salesChannel: z.enum(["retail", "catering", "other"]).optional(),
  effectiveDate: z
    .string()
    .trim()
    .length(10)
    .refine(
      (value) => z.iso.date().safeParse(value).success,
      "Use a valid calendar date.",
    )
    .optional()
    .describe(
      "Date to review in YYYY-MM-DD. Confirm transition and stock dates separately.",
    ),
  state: z
    .string()
    .trim()
    .min(1)
    .max(64)
    .optional()
    .describe("Australian state or territory for container schemes, e.g. NSW."),
};
const search = z
  .strictObject({
    query: query
      .optional()
      .describe(
        "Name, public code or description. GHS4 means GHS04. Omit when using id.",
      ),
    id: z
      .string()
      .trim()
      .min(1)
      .max(96)
      .optional()
      .describe("Exact saved record ID or legacy key only. Omit query."),
    market: market.optional(),
    limit: z.number().int().min(1).max(10).optional(),
  })
  .refine((x) => !!x.id !== !!x.query, "Provide either query or id.");
export const tools = {
  search_packaging_symbols: [
    "Look up packaging symbols by name, material code, issuer or short phrase. Cite the returned source and review date.",
    search,
  ],
  identify_mark: [
    "Find candidates from a short visual description in words. No image input. Never treat a match as proof of identity.",
    z.strictObject({ description: query, market: market.optional() }),
  ],
  get_market_regulations: [
    "List relevant rule guides and authorities for a market. Use section for a specific US citation, e.g. 21 CFR 101.9. Missing coverage does not mean no rules apply.",
    z.strictObject({
      market,
      product: product.optional(),
      section: z
        .string()
        .trim()
        .min(1)
        .max(40)
        .optional()
        .describe("Exact US citation, for example 21 CFR 101.9"),
      ...context,
    }),
  ],
  compare_markets: [
    "Compare source coverage for one product in two to four distinct markets. Does not determine legal equivalence.",
    z.strictObject({
      markets: z.array(market).min(2).max(4),
      product,
      ...context,
    }),
  ],
  find_artwork: [
    "Find the issuer, licensing route and reference terms by symbol name or ID. Never grants usage rights or returns artwork files.",
    search,
  ],
  generate_checklist: [
    "For AU/NZ alcohol supply subtype, packLevel, volumeMl, abvPercent, salesChannel and effectiveDate when known. Build a research checklist with traceable sources for a product and destination market. Never certifies compliance.",
    z.strictObject({
      market,
      product,
      section: z
        .string()
        .trim()
        .min(1)
        .max(40)
        .optional()
        .describe("Exact US citation, for example 21 CFR 101.9"),
      ...context,
    }),
  ],
};
