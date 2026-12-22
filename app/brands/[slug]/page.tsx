import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import FAQSection, { FAQ } from "@/components/FAQSection";
import RelatedLinks from "@/components/RelatedLinks";
import BrandViewTracker from "@/components/BrandViewTracker";
import { PageHeader, CtaBand } from "@/app/ui/PageHeader";
import { BrandDetails } from "@/app/ui/BrandDetails";
import { BrandLogo } from "@/app/ui/BrandTiles";
import { ItemCard, getCatalogItemsForBrand } from "@/app/ui/ProductCatalog";
import { ArrowRight } from "@/app/ui/icons";
import { getBrandBySlug, getBrandEntries, type ProductLine } from "@/app/lib/brands";
import { getCategoryEntries } from "@/app/lib/content";
import { docTypeLabel, getBrandLiterature, isPdf } from "@/app/lib/literature";
import { generateBrandMetadata } from "@/app/lib/seo";

const waveOneSlugs = ["trex", "james-hardie", "lp-smartside", "andersen", "weyerhaeuser", "gerkin", "sierra-pacific"];

const brandNearestLocation: Record<string, string> = {
  trex: "/locations/grimes",
  "james-hardie": "/locations/grimes",
  "lp-smartside": "/locations/grimes",
  andersen: "/locations/birchwood-johnston",
  gerkin: "/locations/birchwood-johnston",
  "sierra-pacific": "/locations/birchwood-johnston",
  marvin: "/locations/birchwood-johnston",
  weyerhaeuser: "/locations/grimes",
  schlage: "/locations/birchwood-johnston",
};

const DOCS_SHOWN = 8;

function ProductLines({ title, lines }: { title: string; lines: ProductLine[] }) {
  if (!lines.length) return null;
  return (
    <div className="card p-5">
      <h3 className="text-base font-semibold text-ink-1">{title}</h3>
      <ul className="mt-2 divide-y divide-line-soft">
        {lines.map((line) => (
          <li key={line.name} className="py-2.5">
            <span className="font-medium text-ink-1">{line.name}</span>
            {line.detail ? <span className="mt-0.5 block text-sm text-ink-3">{line.detail}</span> : null}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function generateStaticParams() {
  const all = getBrandEntries().map((b) => b.slug);
  const merged = Array.from(new Set([...all, ...waveOneSlugs]));
  return merged.map((slug) => ({ slug }));
}

export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
  return generateBrandMetadata(params.slug);
}

export default function BrandPage({ params }: { params: { slug: string } }) {
  const brand = getBrandBySlug(params.slug);
  if (!brand) return notFound();

  const isMaterial = brand.kind === "material";
  const faqs: FAQ[] = [
    ...(isMaterial
      ? []
      : [
          {
            question: `Do all Beisser locations stock ${brand.name}?`,
            answer: brand.stocked.length
              ? `No. Stock differs by branch, and not every branch carries every ${brand.name} line. Lines listed as special order are ordered for your job.`
              : `No. ${brand.name} is special order, so we order it for your job.`,
          },
        ]),
    { question: `How do I get ${brand.name} pricing?`, answer: `Request a quote online or call your branch. Include the sizes, quantities, and jobsite town so we can price it the first time.` },
    { question: `Can your team help with ${brand.name} takeoffs?`, answer: `Yes. Send your plans or a material list and we will price ${brand.name} with the rest of the package.` },
  ];

  const categories = getCategoryEntries().filter((c) => brand.categories.includes(c.slug));
  const catalogGroups = getCatalogItemsForBrand(brand.slug);
  const literature = getBrandLiterature(brand.slug);
  const locationLink = brandNearestLocation[brand.slug] ?? "/locations";
  const retailerLabel = brand.slug === "andersen"
    ? "Official Andersen Retailer"
    : brand.slug === "sierra-pacific"
      ? "Official Sierra Pacific Retailer"
      : brand.slug === "gerkin"
        ? "Iowa-Based Manufacturer Partner"
        : brand.slug === "james-hardie"
          ? "Authorized James Hardie Dealer"
          : brand.slug === "schlage"
            ? "Preferred Schlage Dealer"
            : isMaterial
              ? "Materials"
              : "Brands we carry";

  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: "https://beisserlumber.com/" },
      isMaterial
        ? { "@type": "ListItem", position: 2, name: "Products", item: "https://beisserlumber.com/products" }
        : { "@type": "ListItem", position: 2, name: "Brands", item: "https://beisserlumber.com/brands" },
      { "@type": "ListItem", position: 3, name: brand.name, item: `https://beisserlumber.com/brands/${brand.slug}` },
    ],
  };

  return (
    <div>
      <BrandViewTracker brandName={brand.name} />
      <PageHeader
        eyebrow={retailerLabel}
        title={`${brand.name} at Beisser Lumber`}
        breadcrumbs={[{ label: "Home", href: "/" }, isMaterial ? { label: "Products", href: "/products" } : { label: "Brands", href: "/brands" }, { label: brand.name }]}
        lead={
          brand.slug === "andersen"
            ? "Beisser Lumber is an official Andersen retailer with access to Andersen product lines, parts, and custom design support for Iowa projects."
            : brand.description
        }
        actions={
          <>
            <Link href={`/quote?brand=${brand.slug}`} className="btn-primary">Request {brand.name} Pricing</Link>
            <Link href="/locations" className="btn-secondary">Find a Location</Link>
          </>
        }
      />

      <div className="space-y-16">
        <section className={isMaterial ? "" : "grid gap-8 lg:grid-cols-[14rem_1fr] lg:items-start"}>
          {isMaterial ? null : (
            <div>
              <div className="card flex h-40 items-center justify-center p-6 text-center">
                <BrandLogo brand={brand} sizes="16rem" className={brand.logo ? "" : "justify-center"} />
              </div>
              <p className="mt-3 text-sm text-ink-3">{brand.summary}</p>
              {brand.website ? (
                <a href={brand.website} target="_blank" rel="noopener noreferrer" data-manufacturer-link className="text-link mt-2 inline-block text-xs">
                  {brand.name} website<span className="sr-only"> (opens in a new tab)</span>
                </a>
              ) : null}
            </div>
          )}
          <div>
            {isMaterial ? (
              <>
                <h2 className="section-title">Products we carry</h2>
                <ul className="bullets mt-4 text-ink-3">{brand.bullets.map((bullet) => <li key={bullet}>{bullet}</li>)}</ul>
              </>
            ) : (
              <>
                <h2 className="section-title">Product lines</h2>
                <p className="mt-2 text-ink-3">Ask your branch for current stock{brand.specialOrder.length ? " and special order lead times" : ""}.</p>
                <div className={`mt-5 grid gap-5 ${brand.stocked.length && brand.specialOrder.length ? "md:grid-cols-2" : ""}`}>
                  <ProductLines title="In stock" lines={brand.stocked} />
                  <ProductLines title="Special order" lines={brand.specialOrder} />
                </div>
              </>
            )}
            {categories.length ? (
              <div className="mt-6">
                <h3 className="text-base font-semibold text-ink-1">Product categories</h3>
                <ul className="mt-3 flex flex-wrap gap-2">
                  {categories.map((c) => (
                    <li key={c.slug}><Link href={`/products/${c.slug}`} className="chip">{c.name}</Link></li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        </section>

        <BrandDetails slug={brand.slug} />

        {literature ? (
          <section aria-labelledby="brand-literature">
            <h2 id="brand-literature" className="section-title">Catalogs and literature</h2>
            <ul className="mt-4 border-t border-line-soft">
              {literature.docs.slice(0, DOCS_SHOWN).map((doc) => (
                <li key={`${doc.title}-${doc.url}`} className="flex flex-wrap items-baseline gap-x-3 gap-y-1 border-b border-line-soft py-2">
                  <span className="inline-flex shrink-0 rounded-sm bg-surface-2 px-2 py-0.5 text-xs font-semibold uppercase tracking-wide text-ink-3">{docTypeLabel(doc.type)}</span>
                  <a href={doc.url} target="_blank" rel="noopener noreferrer" className="text-link font-medium">
                    {doc.title}
                    <span className="ml-1 text-xs font-normal text-ink-4">{isPdf(doc.url) ? "PDF" : "link"}</span>
                  </a>
                </li>
              ))}
            </ul>
            {literature.docs.length > DOCS_SHOWN ? (
              <Link href={`/resources/literature#${literature.anchor}`} className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-500 hover:text-brand-600">
                All {literature.docs.length} {brand.name} documents <ArrowRight size={16} />
              </Link>
            ) : null}
          </section>
        ) : null}

        {catalogGroups.map(({ categorySlug, items }) => (
          <section key={categorySlug} aria-labelledby={`stock-${categorySlug}`}>
            <h2 id={`stock-${categorySlug}`} className="section-title">{brand.name} on our stock list</h2>
            <ul className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {items.map((item) => <ItemCard key={item.catalogId} item={item} linkBrand={false} />)}
            </ul>
            <Link href={`/products/${categorySlug}#catalog-${categorySlug}`} className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-500 hover:text-brand-600">
              See the full stock list <ArrowRight size={16} />
            </Link>
          </section>
        ))}

        <RelatedLinks
          links={[
            isMaterial
              ? { href: "/products", label: "All product categories", description: "Browse everything we carry by category." }
              : { href: "/brands", label: "All brands we carry", description: "Browse every brand by name or category." },
            { href: locationLink, label: "Visit our nearest showroom", description: "Connect with a local Beisser branch for product support." },
            { href: "/quote", label: "Request a material quote", description: "Get branch-routed pricing and lead-time guidance." },
          ]}
        />

        <FAQSection title={`${brand.name} FAQs`} faqs={faqs} category={brand.slug} />
      </div>

      <CtaBand primary={{ href: `/quote?brand=${brand.slug}`, label: `Request ${brand.name} Pricing` }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }} />
    </div>
  );
}
