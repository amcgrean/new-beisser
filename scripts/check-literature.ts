// Checks the document links on /resources/literature and the brand pages.
//   npm run check:literature             data checks, no network; safe for CI
//   npm run check:literature -- --live   also opens every link in app/data/literature-links.json
// PIP's own links are checked by scripts/sync-pip.mjs --check-docs.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { hiddenBrands, isHiddenBrand } from "../app/data/hiddenBrands";
import links from "../app/data/literature-links.json";
import { brandSlugForName, getBrands } from "../app/lib/brands";
import { SECTION_ORDER, TYPE_LABELS, documentKey, getBrandLiterature, getLiteratureGroups, isPdf, mergeLiterature, type LiteratureSource } from "../app/lib/literature";

const root = path.resolve(__dirname, "..");
const BRAND_PAGE_SHOWS = 8;

function mergeRules() {
  for (const name of ["JELD-WEN", "Jeld Wen - LMC", "jeldwen", "JELD-WEN Pivot Doors", "Masonite", "PlyGem", "Ply Gem Windows", "Weathershield", "Everlast Siding", "Wild Hog Railing"]) assert.ok(isHiddenBrand(name), `${name} should be hidden`);
  for (const name of [null, undefined, "", "Marvin", "Wolf", "Midwest", "Weyerhaeuser"]) assert.ok(!isHiddenBrand(name), `${name} should show`);

  const doc = (url: string, title = "Doc") => ({ title, type: "catalog", url });
  const source = (brand: string, docs: LiteratureSource["docs"], category = "Doors", vendor?: string): LiteratureSource => ({ category, brand, vendor, docs });
  const slugFor = (name: string) => (name.startsWith("Acme") ? "acme" : null);
  const merged = mergeLiterature(
    [source("Acme Doors", [doc("https://www.acme.com/a.pdf", "From PIP"), doc("")]), source("JELD-WEN", [doc("https://jw.example/x.pdf")]), source("Alias", [doc("https://jw.example/y.pdf")], "Doors", "Masonite Corp")],
    [source("Acme", [doc("https://acme.com/a.pdf#page=2", "By hand"), doc("https://acme.com/b.pdf"), doc("mailto:sales@acme.com")]), source("No Links", [doc("")])],
    slugFor,
  );
  assert.deepEqual(merged.map((g) => [g.brand, g.docs.map((d) => d.title)]), [["Acme Doors", ["From PIP", "Doc"]]], "one group per brand, a shared document once, nothing without a link, no hidden brand");
}

function linkFile() {
  const seen = new Map<string, string>();
  for (const { brand, category, docs } of links.brands) {
    assert.ok(brandSlugForName(brand), `${brand} has no brand page`);
    assert.ok(!isHiddenBrand(brand), `${brand} is hidden: remove its links`);
    assert.ok(SECTION_ORDER.includes(category), `${brand}: unknown section ${category}`);
    assert.ok(docs.length, `${brand} has no documents`);
    for (const d of docs) {
      const where = `${brand}, "${d.title}"`;
      assert.match(d.url, /^https:\/\/\S+$/, `${where}: needs an https link`);
      assert.ok(d.title.trim() && !/[\u2013\u2014]/.test(d.title), `${where}: bad title`);
      assert.ok(d.type in TYPE_LABELS, `${where}: unknown type ${d.type}`);
      assert.ok(d.format === "pdf" || d.format === "link", `${where}: format must be pdf or link`);
      assert.equal(isPdf(d.url), d.format === "pdf", `${where}: label does not match format`);
      const key = documentKey(d.url)!;
      assert.ok(!seen.has(key), `${where}: same link as ${seen.get(key)}`);
      seen.set(key, where);
    }
    assert.equal(new Set(docs.map((d) => d.title)).size, docs.length, `${brand} repeats a title`);
  }
}

function whatTheSiteShows() {
  const groups = getLiteratureGroups();
  for (const g of groups) {
    assert.ok(!isHiddenBrand(g.brand), `${g.brand} is hidden but still listed`);
    for (const d of g.docs) assert.ok(documentKey(d.url), `${g.brand}, "${d.title}" has no link`);
  }
  for (const b of links.brands) assert.ok(getBrandLiterature(brandSlugForName(b.brand)!), `${b.brand}: documents do not reach the brand page`);
  for (const file of ["app/resources/literature/page.tsx", "app/brands/[slug]/page.tsx", "app/lib/literature.ts"]) {
    assert.doesNotMatch(fs.readFileSync(path.join(root, file), "utf8"), /request from your branch/i, `${file} offers a document without a link`);
  }

  const none: string[] = [];
  const noCatalog: string[] = [];
  for (const b of getBrands().filter((brand) => !isHiddenBrand(brand.name))) {
    const docs = getBrandLiterature(b.slug)?.docs;
    if (!docs) { none.push(b.name); continue; }
    const isLead = (d: { type: string }) => d.type === "catalog" || d.type === "brochure";
    if (!docs.some(isLead)) noCatalog.push(b.name);
    else assert.ok(isLead(docs[0]), `${b.name}: a catalog or brochure should come first`);
    for (const type of ["install_guide", "spec_sheet", "warranty"]) {
      if (docs.some((d) => d.type === type)) assert.ok(docs.slice(0, BRAND_PAGE_SHOWS).some((d) => d.type === type), `${b.name}: ${type} is not among the first ${BRAND_PAGE_SHOWS}`);
    }
  }
  const byHand = links.brands.reduce((n, b) => n + b.docs.length, 0);
  console.log(`${groups.reduce((n, g) => n + g.docs.length, 0)} documents shown, ${byHand} from literature-links.json for ${new Set(links.brands.map((b) => b.brand)).size} brands. ${hiddenBrands.length} brands hidden.`);
  console.log(`Brands with no document: ${none.join(", ") || "none"}`);
  console.log(`Brands with documents but no catalog or brochure: ${noCatalog.join(", ") || "none"}`);
}

// These serve a PDF inside their own viewer page, so an HTML answer is fine.
const PDF_VIEWER = /(^|\.)(widen|widencdn)\.net$/;

async function openLink(url: string, format: string): Promise<{ ok: boolean; blocked?: boolean; detail: string }> {
  try {
    const res = await fetch(url, { headers: { "user-agent": "Mozilla/5.0 (compatible; link-check/1.0)", accept: "*/*" }, signal: AbortSignal.timeout(60_000) });
    const type = (res.headers.get("content-type") ?? "").split(";")[0];
    await res.body?.cancel();
    if (res.status === 401 || res.status === 403 || res.status === 429) return { ok: false, blocked: true, detail: `${res.status}` };
    const html = type === "text/html";
    const right = format === "link" ? html : type === "application/pdf" || (html && PDF_VIEWER.test(new URL(url).hostname));
    return { ok: res.ok && right, detail: `${res.status} ${type}` };
  } catch (error) {
    // A site that will not talk to scripts at all may still open in a browser.
    return { ok: false, blocked: true, detail: String((error as { cause?: { code?: string } }).cause?.code ?? error) };
  }
}

async function liveLinks() {
  const byHost = new Map<string, { brand: string; title: string; url: string; format: string }[]>();
  for (const b of links.brands) for (const d of b.docs) {
    const host = new URL(d.url).hostname;
    byHost.set(host, [...(byHost.get(host) ?? []), { brand: b.brand, ...d }]);
  }
  const broken: string[] = [];
  const blocked: string[] = [];
  let good = 0;
  // Hosts in parallel, one request at a time per host.
  await Promise.all([...byHost.values()].map(async (docs) => {
    for (const d of docs) {
      const result = await openLink(d.url, d.format);
      if (result.ok) good++;
      else (result.blocked ? blocked : broken).push(`${d.brand}, "${d.title}": ${result.detail} ${d.url}`);
    }
  }));
  console.log(`${good} links open with the right content type.`);
  if (blocked.length) console.log(`Refused the script, check in a browser:\n  ${blocked.sort().join("\n  ")}`);
  assert.deepEqual(broken.sort(), []);
}

async function main() {
  mergeRules();
  linkFile();
  whatTheSiteShows();
  if (process.argv.includes("--live")) await liveLinks();
  console.log("Literature checks passed.");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
