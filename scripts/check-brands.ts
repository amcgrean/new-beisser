// Checks the brand pages and everything that links to them.
//   npm run check:brands                         data checks, no server needed
//   npm run check:brands -- http://localhost:3000   also follows every brand link on the running site
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { doorHardwareBrandSlugs, exteriorDoorBrandSlugs, featuredBrandSlugs, interiorDoorBrandSlugs } from "../app/data/brandLists";
import { isHiddenBrand } from "../app/data/hiddenBrands";
import literature from "../app/data/pip/literature.json";
import catalog from "../app/data/pip/catalog.json";
import { buildBrandIndex, findBrandSlug, normalizeBrandName, type BrandNameEntry } from "../app/lib/brandNames";
import { brandSlugForName, getBrandEntries, getBrands, getBrandsBySlugs, getBrandsForCategory } from "../app/lib/brands";
import { getCategoryEntries } from "../app/lib/content";
import { getBrandDetails, jobNoteCitations } from "../app/lib/brandDetails";
import { getBrandLiterature, getLiteratureGroups } from "../app/lib/literature";

const root = path.resolve(__dirname, "..");

function mappingRules() {
  const entry = (slug: string, name: string, aliases: string[] = [], kind: BrandNameEntry["kind"] = "brand") => ({ slug, name, aliases, kind });
  const index = buildBrandIndex([entry("lj-smith-stair-parts", "L.J. Smith"), entry("kwikset", "Kwikset", ["Kwikset Safe Lock"]), entry("oak", "Oak", [], "material")]);
  assert.equal(normalizeBrandName("L.J. Smith"), normalizeBrandName("LJ  Smith"));
  assert.equal(findBrandSlug(index, "lj smith"), "lj-smith-stair-parts");
  assert.equal(findBrandSlug(index, "KWIKSET Safe Lock"), "kwikset");
  assert.equal(findBrandSlug(index, "Oak"), null, "materials never link");
  assert.equal(findBrandSlug(index, "Kwik"), null, "no partial matches");
  for (const empty of [null, undefined, "", " - "]) assert.equal(findBrandSlug(index, empty), null);
  assert.throws(() => buildBrandIndex([entry("a", "Same"), entry("b", "same")]), /claimed by both/);
}

function siteData() {
  assert.equal(brandSlugForName("Ferche"), "ferche");
  assert.equal(brandSlugForName("Therma-Tru"), "therma-tru");
  assert.equal(brandSlugForName("L.J. Smith"), "lj-smith-stair-parts");
  assert.equal(brandSlugForName("Plywood"), null);
  assert.equal(brandSlugForName("Not A Brand"), null);

  const categorySlugs = new Set(getCategoryEntries().map((c) => c.slug));
  const all = getBrandEntries();
  const slugs = new Set(all.map((b) => b.slug));
  for (const b of all) {
    assert.match(b.slug, /^[a-z0-9]+(-[a-z0-9]+){0,5}$/, `odd slug ${b.slug}`);
    assert.ok(!isHiddenBrand(b.name), `${b.slug} is in hiddenBrands.ts but still has a page`);
    assert.ok(b.categories.length, `${b.slug} has no category`);
    for (const c of b.categories) assert.ok(categorySlugs.has(c), `${b.slug}: unknown category ${c}`);
    const lines = [...b.stocked, ...b.specialOrder];
    if (b.kind === "brand") assert.ok(lines.length, `${b.slug} needs at least one line in stocked or specialOrder`);
    assert.equal(new Set(lines.map((l) => l.name.toLowerCase())).size, lines.length, `${b.slug} lists a product line twice`);
    if (b.coveredBy) assert.ok(slugs.has(b.coveredBy), `${b.slug}: coveredBy ${b.coveredBy} has no page`);
    if (b.logo) {
      const file = path.join(root, "public", b.logo);
      assert.ok(fs.existsSync(file) && fs.statSync(file).size > 500, `${b.slug}: logo ${b.logo} is missing or blank`);
    }
  }
  for (const list of [featuredBrandSlugs, interiorDoorBrandSlugs, exteriorDoorBrandSlugs, doorHardwareBrandSlugs]) {
    for (const b of getBrandsBySlugs(list)) assert.equal(b.kind, "brand", `${b.slug} is a material`);
  }
  for (const c of categorySlugs) assert.ok(getBrandsForCategory(c).length, `${c} shows no brands`);

  const names = new Set<string>([
    ...literature.vendors.map((v) => v.brand),
    ...catalog.categories.flatMap((c) => c.guides.flatMap((g) => g.sections.flatMap((s) => s.items.map((i) => i.brand as string | null)))).filter((b): b is string => !!b),
  ]);
  const unlinked = [...names].filter((n) => !brandSlugForName(n) && !isHiddenBrand(n));
  console.log(`${getBrands().length} brands, ${all.length - getBrands().length} materials. Published names with no page (shown unlinked): ${unlinked.join(", ") || "none"}`);
}

const hostOf = (url: string) => new URL(url).hostname.replace(/^www\./, "");

/** Clicking a brand opens our page. The maker's site is linked once, from that page; its documents, and the sources cited in that brand's job notes, are the only other links out. */
function manufacturerLinks(page: string, html: string, hosts: Map<string, string>, documents: Set<string>) {
  let own = 0;
  const slug = page.startsWith("/brands/") ? page.slice("/brands/".length) : "";
  const details = slug ? getBrandDetails(slug) : null;
  const cited = new Set(details ? jobNoteCitations(slug, details).map((c) => c.url) : []);
  for (const [tag, href] of html.matchAll(/<a\b[^>]*\shref="(https?:[^"]+)"[^>]*>/g)) {
    const url = href.replace(/&amp;/g, "&");
    if (!hosts.has(hostOf(url)) || documents.has(url) || cited.has(url)) continue;
    assert.ok(tag.includes("data-manufacturer-link") && page.startsWith("/brands/"), `${page} links straight to ${url}: link to our brand page instead`);
    own++;
  }
  assert.ok(own <= 1, `${page} links to the manufacturer ${own} times`);
}

async function liveLinks(base: string) {
  const hosts = new Map(getBrandEntries().filter((b) => b.website).map((b) => [hostOf(b.website), b.slug]));
  const documents = new Set(getLiteratureGroups().flatMap((g) => g.docs.map((d) => d.url)));
  const sitemap = await (await fetch(`${base}/sitemap.xml`)).text();
  const listedPages = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
  const pages = [...new Set([...listedPages, ...getBrandEntries().map((b) => `/brands/${b.slug}`)])];
  const internal = new Map<string, string>();
  const images = new Map<string, string>();
  let withDocs = 0;
  for (const page of pages) {
    const res = await fetch(base + page, { redirect: "manual" });
    assert.equal(res.status, 200, `${page} -> ${res.status}`);
    const html = await res.text();
    manufacturerLinks(page, html, hosts, documents);
    const brandSlug = page.match(/^\/brands\/(.+)$/)?.[1];
    const firstDoc = brandSlug && getBrandLiterature(brandSlug)?.docs[0];
    if (firstDoc) {
      withDocs++;
      assert.ok(html.includes(firstDoc.url.replace(/&/g, "&amp;")), `${page} does not show its documents`);
    }
    for (const [, href] of html.matchAll(/href="(\/(?:brands|products|resources)[^"#?]*)/g)) if (!internal.has(href)) internal.set(href, page);
    for (const [, src] of html.matchAll(/<img[^>]*\ssrc="([^"]+)"/g)) {
      // Check the original file: the resized copies are slow to make and come from it.
      const url = new URL(src.replace(/&amp;/g, "&"), base);
      const original = url.pathname === "/_next/image" ? url.searchParams.get("url")! : decodeURI(url.pathname);
      if (original.startsWith("/") && !images.has(original)) images.set(original, page);
    }
  }
  for (const [href, from] of internal) {
    const res = await fetch(base + href, { redirect: "manual" });
    assert.equal(res.status, 200, `${href} (linked from ${from}) -> ${res.status}`);
  }
  const brokenImages: string[] = [];
  for (const [src, from] of images) {
    const res = await fetch(encodeURI(base + src));
    if (!res.ok || !(res.headers.get("content-type") ?? "").startsWith("image/")) brokenImages.push(`${src} on ${from}: ${res.status} ${res.headers.get("content-type")}`);
  }
  assert.deepEqual(brokenImages, []);
  const config = require("../next.config.js") as { redirects(): Promise<{ source: string; destination: string }[]> };
  for (const { source, destination } of (await config.redirects()).filter((r) => r.source.startsWith("/brands/"))) {
    const res = await fetch(base + source, { redirect: "manual" });
    assert.equal(res.status, 308, `${source} -> ${res.status}`);
    assert.equal(new URL(res.headers.get("location")!, base).pathname, destination);
    assert.equal((await fetch(base + destination, { redirect: "manual" })).status, 200, `${source} redirects to a dead page`);
  }
  const listed = [...sitemap.matchAll(/\/brands\/([a-z0-9-]+)</g)].map((m) => m[1]).sort();
  assert.deepEqual(listed, getBrands().map((b) => b.slug).sort());
  console.log(`${pages.length} pages, ${internal.size} internal links and ${images.size} images resolve; ${withDocs} brand pages show documents; redirects and sitemap match.`);
}

async function main() {
  mappingRules();
  siteData();
  const base = process.argv[2]?.replace(/\/$/, "");
  if (base) await liveLinks(base);
  console.log("Brand checks passed.");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
