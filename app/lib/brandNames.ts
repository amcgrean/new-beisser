// Brand name to brand page, the one place that decides whether a name on a
// product, document or schedule links anywhere. Pure functions, so
// scripts/check-brands.ts can test them without Next.

export type BrandNameEntry = {
  slug: string;
  name: string;
  aliases: string[];
  kind: "brand" | "material";
};

/** "L.J. Smith", "LJ Smith" and "lj-smith" all compare equal. */
export function normalizeBrandName(name: string): string {
  return name
    .normalize("NFKD")
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]/g, "");
}

/**
 * Index of every spelling (slug, name, aliases) to a slug. Generic materials
 * (plywood, oak) are left out on purpose: they are not brands. Throws when two
 * brands claim the same spelling, so a bad alias fails the build.
 */
export function buildBrandIndex(entries: BrandNameEntry[]): Map<string, string> {
  const index = new Map<string, string>();
  for (const entry of entries) {
    if (entry.kind === "material") continue;
    for (const spelling of [entry.slug, entry.name, ...entry.aliases]) {
      const key = normalizeBrandName(spelling);
      if (!key) continue;
      const taken = index.get(key);
      if (taken && taken !== entry.slug) {
        throw new Error(`Brand spelling "${spelling}" is claimed by both ${taken} and ${entry.slug}`);
      }
      index.set(key, entry.slug);
    }
  }
  return index;
}

export function findBrandSlug(index: Map<string, string>, name: string | null | undefined): string | null {
  if (!name) return null;
  return index.get(normalizeBrandName(name)) ?? null;
}
