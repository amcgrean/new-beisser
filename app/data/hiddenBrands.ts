import { normalizeBrandName } from "../lib/brandNames";

// Brands we no longer show. The nightly PIP sync can still deliver their
// documents, so anything that builds a list from synced data filters on this.
// One brand per line; spelling, case and punctuation do not matter, and a longer
// name that starts with one of these ("JELD-WEN Pivot Doors") is hidden too.
export const hiddenBrands = [
  "Coffman",
  "Dexter",
  "Everlast",
  "HyLite",
  "JELD-WEN",
  "Masonite",
  "Midwest Iron Doors",
  "Ply Gem",
  "Stallion",
  "Weather Shield",
  "Wild Hog",
];

const hiddenKeys = hiddenBrands.map(normalizeBrandName);

export function isHiddenBrand(name: string | null | undefined): boolean {
  const key = normalizeBrandName(name ?? "");
  return hiddenKeys.some((hidden) => key.startsWith(hidden));
}
