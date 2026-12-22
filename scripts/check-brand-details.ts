// Checks the longer brand page content and its photos.
//   npx tsx scripts/check-brand-details.ts
// The build runs the same rules, so a photo without a credit cannot ship.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { brandPhotos, getBrandDetails, getBrandDetailSlugs, jobNoteCitations, parseBrandDetails, type BrandDetails } from "../app/lib/brandDetails";
import { getBrandBySlug } from "../app/lib/brands";
import { documentKey, getBrandLiterature } from "../app/lib/literature";

const root = path.resolve(__dirname, "..");
const photoRoot = path.join(root, "public", "images", "brands");
const MAX_PHOTO_BYTES = 200 * 1024;

/** Width and height from a WebP header. */
function webpSize(file: string) {
  const b = fs.readFileSync(file);
  assert.ok(b.toString("latin1", 0, 4) === "RIFF" && b.toString("latin1", 8, 12) === "WEBP", `${file} is not WebP`);
  const kind = b.toString("latin1", 12, 16);
  if (kind === "VP8 ") return { width: b.readUInt16LE(26) & 0x3fff, height: b.readUInt16LE(28) & 0x3fff };
  if (kind === "VP8X") return { width: b.readUIntLE(24, 3) + 1, height: b.readUIntLE(27, 3) + 1 };
  throw new Error(`${file}: unexpected WebP type ${kind}`);
}

const used = new Set<string>();
const slugs = getBrandDetailSlugs();
assert.ok(slugs.length, "no brand detail files");
for (const slug of slugs) {
  assert.ok(getBrandBySlug(slug), `${slug} has details but no brand page`);
  const details = getBrandDetails(slug)!;
  const noteLinks = jobNoteCitations(slug, details).flatMap((c) => (c.url ? [documentKey(c.url)] : []));
  const listLinks = (getBrandLiterature(slug)?.docs ?? []).map((d) => documentKey(d.url));
  const links = [...noteLinks, ...listLinks];
  assert.equal(new Set(links).size, links.length, `${slug} lists a document twice`);
  const photos = brandPhotos(details);
  for (const photo of photos) {
    const file = path.join(root, "public", photo.src);
    assert.ok(fs.existsSync(file), `${photo.src} is missing`);
    assert.ok(fs.statSync(file).size <= MAX_PHOTO_BYTES, `${photo.src} is over 200 KB`);
    assert.deepEqual(webpSize(file), { width: photo.width, height: photo.height }, `${photo.src} size does not match`);
    used.add(path.normalize(file));
  }
  console.log(`${slug}: ${photos.length} photos`);
}
for (const file of fs.readdirSync(photoRoot, { recursive: true, withFileTypes: true })) {
  if (file.isFile()) assert.ok(used.has(path.join(file.path, file.name)), `${file.name} is in public/images/brands without a credit entry`);
}

// The rules themselves: each missing piece has to be caught.
const photo = { src: "/images/brands/x/a.webp", alt: "A wall", width: 1, height: 1, credit: "Photo: X", sourcePage: "https://x.example/a" };
const sample = (over: object = {}): BrandDetails => ({
  checked: "December 2026",
  overview: { title: "T", paragraphs: ["P"], sources: ["s"] },
  sections: [{ id: "lines", title: "L", lines: [{ name: "N", summary: "S", facts: [], photo: { ...photo, ...over }, sources: ["s"] }] }],
  jobNotes: [],
  sources: { s: { title: "S", url: "https://x.example" } },
});
parseBrandDetails("x", sample());
for (const credit of ["", undefined, "X", "Photo: "]) assert.throws(() => parseBrandDetails("x", sample({ credit })), /has no credit/);
assert.throws(() => parseBrandDetails("x", sample({ sourcePage: "" })), /no source page/);
assert.throws(() => parseBrandDetails("x", sample({ alt: " " })), /no alt text/);
assert.throws(() => parseBrandDetails("x", { ...sample(), overview: { title: "T", paragraphs: ["P"], sources: [] } }), /no source/);
console.log("Brand detail checks passed.");
