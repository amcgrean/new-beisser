import literature from "@/app/data/pip/literature.json";
import { brandSlugForName } from "./brands";

// Public manufacturer documents from app/data/pip/literature.json, shared by
// /resources/literature and the brand pages.

export type LiteratureDoc = { title: string; type: string; url: string; appliesTo: string | null };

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

export function isPdf(url: string) {
  return /\.pdf(\?|$)/i.test(url) || url.includes("/is/content/") || url.includes("cloudinary") || url.includes("widen.net/view/pdf");
}

// What a builder needs for a submittal or on the job comes first.
const JOBSITE_ORDER = ["spec_sheet", "install_guide", "csi_spec", "cad_drawing", "warranty", "catalog"];

/** Documents for one brand page: one of each type first, so a short list still covers specs, install and warranty. */
export function getBrandLiterature(slug: string): { docs: LiteratureDoc[]; anchor: string } | null {
  const groups = literature.vendors.filter((v) => brandSlugForName(v.brand) === slug);
  const byType = new Map<string, LiteratureDoc[]>();
  for (const doc of groups.flatMap((g) => g.docs as LiteratureDoc[])) {
    if (!doc.url) continue;
    byType.set(doc.type, [...(byType.get(doc.type) ?? []), doc]);
  }
  if (!byType.size) return null;
  const rank = (t: string) => (JOBSITE_ORDER.indexOf(t) + 1 || JOBSITE_ORDER.length + 1);
  const queues = [...byType.entries()].sort(([a], [b]) => rank(a) - rank(b)).map(([, docs]) => docs);
  const docs: LiteratureDoc[] = [];
  for (let i = 0; queues.some((q) => i < q.length); i++) {
    for (const q of queues) if (q[i]) docs.push(q[i]);
  }
  return { docs, anchor: literatureAnchor(groups[0].category) };
}
