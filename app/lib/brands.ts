import fs from "fs";
import path from "path";
import matter from "gray-matter";
import { leadBrandSlugs } from "../data/brandLists";
import { buildBrandIndex, findBrandSlug } from "./brandNames";

/** A manufacturer line a builder would ask for by name, e.g. "Transcend decking". */
export type ProductLine = { name: string; detail?: string };

export type Brand = {
  slug: string;
  name: string;
  /** Other spellings that should link here, e.g. "Kwikset Safe Lock". */
  aliases: string[];
  /** "material" is a generic product (plywood, oak): it keeps its page but is never shown as a brand. */
  kind: "brand" | "material";
  /** Slug of a brand that already covers this one; hidden from a list when that brand is in it. */
  coveredBy?: string;
  summary: string;
  description: string;
  categories: string[];
  website: string;
  heroImage: string;
  /** Empty when there is no usable logo: show the name instead. */
  logo: string;
  /** Lines with at least one item in stock at a branch today. */
  stocked: ProductLine[];
  /** Lines we have sold or bought to order in the last two years. */
  specialOrder: ProductLine[];
  /** Material pages only. */
  bullets: string[];
  teamWorkflow?: Record<string, any>;
  updated?: string;
};

const BRANDS_DIR = path.join(process.cwd(), "content", "brands");

const HERO_PLACEHOLDER = "/images/resources-article.png";

// The CMS placeholder is a blank pixel, so it counts as no logo.
const usableLogo = (logo: string) => (logo.includes("resources-article") ? "" : logo);

const ensurePath = (path: string) => {
  if (!path || path.startsWith("/") || path.startsWith("http")) return path;
  return `/uploads/${path}`;
};

const toLines = (value: unknown): ProductLine[] =>
  Array.isArray(value)
    ? value.filter((v) => v?.name).map((v) => ({ name: String(v.name), detail: v.detail ? String(v.detail) : undefined }))
    : [];

function normalizeBrand(data: any, slug: string): Brand {
  return {
    slug,
    name: String(data.name ?? data.title ?? slug),
    aliases: Array.isArray(data.aliases) ? data.aliases.map(String) : [],
    kind: data.kind === "material" ? "material" : "brand",
    coveredBy: data.coveredBy ? String(data.coveredBy) : undefined,
    summary: String(data.summary ?? ""),
    description: String(data.description ?? data.summary ?? ""),
    categories: Array.isArray(data.categories) ? data.categories.map(String) : [],
    website: String(data.website ?? ""),
    heroImage: ensurePath(String(data.heroImage ?? HERO_PLACEHOLDER)),
    logo: ensurePath(usableLogo(String(data.logo ?? ""))),
    stocked: toLines(data.stocked),
    specialOrder: toLines(data.specialOrder),
    bullets: Array.isArray(data.bullets) ? data.bullets.map(String) : [],
    teamWorkflow: data.teamWorkflow ?? undefined,
    updated: data.updated ? String(data.updated) : undefined,
  };
}

export function getBrandEntries(): Brand[] {
  if (!fs.existsSync(BRANDS_DIR)) return [];

  const files = fs
    .readdirSync(BRANDS_DIR)
    .filter((f) => f.endsWith(".md") || f.endsWith(".mdx"));

  return files
    .map((filename) => {
      const slug = filename.replace(/\.(md|mdx)$/, "");
      const fullPath = path.join(BRANDS_DIR, filename);
      const raw = fs.readFileSync(fullPath, "utf8");
      const { data } = matter(raw);
      return normalizeBrand(data, slug);
    })
    .sort((a, b) => a.name.localeCompare(b.name));
}

/** Consumer-facing brands only, without generic materials. Use this for anything shown as a brand. */
export function getBrands(): Brand[] {
  return getBrandEntries().filter((b) => b.kind === "brand");
}

export function getBrandsForCategory(categorySlug: string): Brand[] {
  const list = getBrands().filter((b) => b.categories.includes(categorySlug));
  const slugs = new Set(list.map((b) => b.slug));
  const lead = leadBrandSlugs[categorySlug] ?? [];
  const rank = (b: Brand) => (lead.includes(b.slug) ? lead.indexOf(b.slug) : lead.length);
  return list.filter((b) => !b.coveredBy || !slugs.has(b.coveredBy)).sort((a, b) => rank(a) - rank(b));
}

/** Brands in the order given. An unknown slug throws, so a renamed page fails the build. */
export function getBrandsBySlugs(slugs: string[]): Brand[] {
  return slugs.map((slug) => {
    const brand = getBrandBySlug(slug);
    if (!brand) throw new Error(`No brand page for "${slug}"`);
    return brand;
  });
}

let brandIndex: Map<string, string> | null = null;

/** Slug of the brand page for a brand name, or null when we have no page for it. */
export function brandSlugForName(name: string | null | undefined): string | null {
  brandIndex ??= buildBrandIndex(getBrandEntries());
  return findBrandSlug(brandIndex, name);
}

export function getBrandBySlug(slug: string): Brand | null {
  const md = path.join(BRANDS_DIR, `${slug}.md`);
  const mdx = path.join(BRANDS_DIR, `${slug}.mdx`);
  const fullPath = fs.existsSync(md) ? md : fs.existsSync(mdx) ? mdx : null;
  if (!fullPath) return null;

  const raw = fs.readFileSync(fullPath, "utf8");
  const { data } = matter(raw);
  return normalizeBrand(data, slug);
}
