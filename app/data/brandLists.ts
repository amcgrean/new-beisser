// Hand-picked brand lists, as brand page slugs. Category pages do not need one:
// they use the categories in content/brands/*.md.

/** Logo tiles on /products. */
export const featuredBrandSlugs = [
  "andersen",
  "gerkin",
  "sierra-pacific",
  "therma-tru",
  "schlage",
  "simpson-strong-tie",
  "trex",
  "timbertech",
  "westbury-railing",
  "james-hardie",
  "lp-smartside",
  "weyerhaeuser",
];

/** Shown first on their category page; the rest follow by name. */
export const leadBrandSlugs: Record<string, string[]> = {
  "windows-patio-doors": ["andersen", "gerkin", "marvin", "sierra-pacific"],
};

/** The doors subpages split one category, so each lists its own brands. */
export const interiorDoorBrandSlugs = ["lynden-doors", "masonite", "woodport", "bayer-built", "true-stile"];

export const exteriorDoorBrandSlugs = ["odl-glass", "therma-tru", "masonite", "andersen", "sierra-pacific", "endura"];

export const doorHardwareBrandSlugs = ["schlage", "kwikset", "dexter", "emtek", "trilennium-multi-point", "national-hardware", "andersen-hardware"];
