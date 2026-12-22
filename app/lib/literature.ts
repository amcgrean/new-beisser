import literature from "@/app/data/pip/literature.json";
import links from "@/app/data/literature-links.json";
import { isHiddenBrand } from "@/app/data/hiddenBrands";
import { brandSlugForName } from "./brands";

// Public manufacturer documents, shared by /resources/literature and the brand
// pages. Two sources: app/data/pip/literature.json, which the nightly PIP sync
// rewrites, and app/data/literature-links.json, kept by hand for documents PIP
// does not carry. A document without a web link is never listed.

export type LiteratureDoc = { title: string; type: string; url: string; appliesTo: string | null };
export type LiteratureGroup = { category: string; brand: string; slug: string | null; docs: LiteratureDoc[] };
export type LiteratureSource = { category: string; brand: string; vendor?: string; docs: { title: string; type: string; url: string; appliesTo?: string | null }[] };

/** Page sections in display order. A category not listed here goes last. */
export const SECTION_ORDER = ["Windows & Patio Doors", "Doors", "Door Hardware", "Decking & Railing", "Siding", "Lumber & Panels", "Engineered Wood Products", "Building Envelope & Accessories", "Hardware & Screws", "Millwork", "Stair Parts"];

export const TYPE_LABELS: Record<string, string> = {
  catalog: "Catalog",
  brochure: "Brochure",
  spec_sheet: "Spec sheet",
  install_guide: "Install guide",
  cad_drawing: "CAD / line drawing",
  csi_spec: "CSI spec",
  tech_manual: "Technical manual",
  tech_bulletin: "Technical bulletin",
  test_report: "Test report",
  care_guide: "Care guide",
  sds: "Safety data sheet",
  warranty: "Warranty",
};

export const docTypeLabel = (type: string) => TYPE_LABELS[type] ?? type.replace(/_/g, " ");

export function literatureAnchor(category: string) {
  return category.toLowerCase().replace(/[^a-z0-9]+/g, "-");
}

// Many official PDF links do not end in .pdf, so the hand-kept file says what each one opens.
const knownFormats = new Map(links.brands.flatMap((b) => b.docs.map((d) => [d.url, d.format] as const)));

export function isPdf(url: string) {
  const format = knownFormats.get(url);
  if (format) return format === "pdf";
  return /\.pdf(\?|$)/i.test(url) || url.includes("/is/content/") || url.includes("cloudinary") || url.includes("widen.net/view/pdf");
}

/** Same document, same key: ignores http/https, www, a trailing slash and any #fragment. Null when it is not a web link. */
export function documentKey(url: string): string | null {
  try {
    const u = new URL(url);
    if (u.protocol !== "https:" && u.protocol !== "http:") return null;
    return u.hostname.replace(/^www\./, "") + u.pathname.replace(/\/$/, "") + u.search;
  } catch {
    return null;
  }
}

/**
 * One list per brand and category. PIP comes first, so when it starts carrying
 * a document from the hand-kept file, that document is still listed once.
 */
export function mergeLiterature(pip: LiteratureSource[], extra: LiteratureSource[], slugFor: (name: string) => string | null): LiteratureGroup[] {
  const groups: LiteratureGroup[] = [];
  const seen = new Set<string>();
  const add = (source: LiteratureSource, sameGroup: (g: LiteratureGroup, slug: string | null) => boolean) => {
    if (isHiddenBrand(source.brand) || isHiddenBrand(source.vendor)) return;
    const slug = slugFor(source.brand);
    const docs = source.docs.flatMap((d) => {
      const key = documentKey(d.url);
      const id = `${slug ?? source.brand} ${key}`;
      if (!key || seen.has(id)) return [];
      seen.add(id);
      return [{ title: d.title, type: d.type, url: d.url, appliesTo: d.appliesTo ?? null }];
    });
    if (!docs.length) return;
    const group = groups.find((g) => g.category === source.category && sameGroup(g, slug));
    if (group) group.docs.push(...docs);
    else groups.push({ category: source.category, brand: source.brand, slug, docs });
  };
  for (const v of pip) add(v, (g) => g.brand === v.brand);
  for (const b of extra) add(b, (g, slug) => g.brand === b.brand || (slug !== null && g.slug === slug));
  return groups;
}

let groups: LiteratureGroup[] | null = null;

/** Every document the site may show, grouped by category and brand. */
export function getLiteratureGroups(): LiteratureGroup[] {
  groups ??= mergeLiterature(literature.vendors, links.brands, brandSlugForName);
  return groups;
}

const LEAD_TYPES = ["catalog", "brochure"];
const LEAD_COUNT = 4;
// What a builder needs on the job or for a submittal, after the catalogs.
const JOBSITE_ORDER = ["install_guide", "spec_sheet", "warranty", "csi_spec", "cad_drawing"];

/**
 * Documents for one brand page. Catalogs and brochures lead, up to four, then
 * one of each other type in turn, so a short list still covers install, spec and
 * warranty.
 */
export function getBrandLiterature(slug: string): { docs: LiteratureDoc[]; anchor: string } | null {
  const own = getLiteratureGroups().filter((g) => g.slug === slug);
  if (!own.length) return null;
  const all = own.flatMap((g) => g.docs);
  const lead = LEAD_TYPES.flatMap((type) => all.filter((d) => d.type === type));
  const docs = lead.splice(0, LEAD_COUNT);
  const byType = new Map<string, LiteratureDoc[]>();
  for (const doc of [...all.filter((d) => !LEAD_TYPES.includes(d.type)), ...lead]) {
    byType.set(doc.type, [...(byType.get(doc.type) ?? []), doc]);
  }
  const rank = (t: string) => (JOBSITE_ORDER.indexOf(t) + 1 || JOBSITE_ORDER.length + 1);
  const queues = [...byType.entries()].sort(([a], [b]) => rank(a) - rank(b)).map(([, queue]) => queue);
  for (let i = 0; queues.some((q) => i < q.length); i++) {
    for (const q of queues) if (q[i]) docs.push(q[i]);
  }
  return { docs, anchor: literatureAnchor(own[0].category) };
}
