import fs from "node:fs";
import path from "node:path";
import { documentKey, getBrandLiterature } from "./literature";

// Longer brand page content: content/brand-details/<brand slug>.json.
// A brand without a file keeps the standard page. Every fact names the
// manufacturer page it came from, and every photo carries a visible credit;
// parseBrandDetails throws when either is missing, so the build fails.

export type BrandSource = { title: string; url: string; page?: number };

export type BrandPhoto = {
  /** Path under /public. */
  src: string;
  alt: string;
  width: number;
  height: number;
  /** Shown under the photo, for example "Photo: James Hardie". */
  credit: string;
  /** Manufacturer page the photo came from. */
  sourcePage: string;
};

export type BrandLine = {
  name: string;
  summary: string;
  facts: { label: string; value: string }[];
  photo?: BrandPhoto;
  sources: string[];
};

export type BrandLineSection = { id: string; title: string; intro?: string; lines: BrandLine[]; sources?: string[] };

export type BrandJobNote = { title: string; text: string; source: string };

export type BrandDetails = {
  overview: { title: string; paragraphs: string[]; sources: string[] };
  photo?: BrandPhoto;
  sections: BrandLineSection[];
  jobNotes: BrandJobNote[];
  /** Month the facts were checked, for example "December 2026". */
  checked: string;
  sources: Record<string, BrandSource>;
};

const detailsDir = path.join(process.cwd(), "content", "brand-details");

const isText = (value: unknown): value is string => typeof value === "string" && value.trim().length > 0;
const isHttps = (value: unknown) => isText(value) && /^https:\/\/\S+$/.test(value);

export function brandPhotos(details: BrandDetails): BrandPhoto[] {
  return [details.photo, ...details.sections.flatMap((s) => s.lines.map((l) => l.photo))].filter((p): p is BrandPhoto => !!p);
}

export function parseBrandDetails(slug: string, raw: unknown): BrandDetails {
  const need = (ok: unknown, message: string) => {
    if (!ok) throw new Error(`brand-details/${slug}.json: ${message}`);
  };
  const details = raw as BrandDetails;
  need(isText(details.checked), "missing checked month");
  need(isText(details.overview?.title) && details.overview.paragraphs?.length && details.overview.paragraphs.every(isText), "missing overview");
  need(details.sections?.length, "no product lines");

  const cited = new Set<string>();
  const cite = (ids: string[] | undefined, where: string) => {
    need(ids?.length, `${where} has no source`);
    for (const id of ids!) {
      need(details.sources?.[id], `${where} cites unknown source "${id}"`);
      cited.add(id);
    }
  };
  cite(details.overview.sources, "overview");
  for (const section of details.sections) {
    need(/^[a-z0-9-]+$/.test(section.id) && isText(section.title) && section.lines.length, `bad section ${section.id}`);
    if (section.intro) cite(section.sources, section.id);
    for (const line of section.lines) {
      need(isText(line.name) && isText(line.summary) && line.facts.every((f) => isText(f.label) && isText(f.value)), `incomplete line ${line.name}`);
      cite(line.sources, line.name);
    }
  }
  for (const note of details.jobNotes) {
    need(isText(note.title) && isText(note.text), "incomplete job note");
    cite([note.source], note.title);
  }
  for (const [id, source] of Object.entries(details.sources)) {
    need(isText(source.title) && isHttps(source.url), `bad source ${id}`);
    need(cited.has(id), `source ${id} is never used`);
  }
  for (const photo of brandPhotos(details)) {
    need(photo.src?.startsWith(`/images/brands/${slug}/`), `photo ${photo.src} is outside this brand's folder`);
    need(isText(photo.credit) && /^Photo: \S/.test(photo.credit), `photo ${photo.src} has no credit`);
    need(isHttps(photo.sourcePage), `photo ${photo.src} has no source page`);
    need(isText(photo.alt), `photo ${photo.src} has no alt text`);
    need(photo.width > 0 && photo.height > 0, `photo ${photo.src} has no size`);
  }
  return details;
}

export function getBrandDetailSlugs(): string[] {
  if (!fs.existsSync(detailsDir)) return [];
  return fs.readdirSync(detailsDir).filter((f) => f.endsWith(".json")).map((f) => f.slice(0, -5)).sort();
}

export type JobNoteCitation = { label: string; url: string | null };

/**
 * What each job note cites. A document already in the brand's literature list is
 * named without a link, and any other document is linked once, so the page never
 * lists the same document twice.
 */
export function jobNoteCitations(slug: string, details: BrandDetails): JobNoteCitation[] {
  const listed = new Map((getBrandLiterature(slug)?.docs ?? []).map((d) => [documentKey(d.url), d.title]));
  const linked = new Set<string | null>();
  return details.jobNotes.map((note) => {
    const source = details.sources[note.source];
    const key = documentKey(source.url);
    const label = `${listed.get(key) ?? source.title}${source.page ? `, page ${source.page}` : ""}`;
    const url = listed.has(key) || linked.has(key) ? null : source.url;
    linked.add(key);
    return { label, url };
  });
}

export function getBrandDetails(slug: string): BrandDetails | null {
  if (!getBrandDetailSlugs().includes(slug)) return null;
  return parseBrandDetails(slug, JSON.parse(fs.readFileSync(path.join(detailsDir, `${slug}.json`), "utf8")));
}
