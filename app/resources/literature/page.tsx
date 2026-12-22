import type { Metadata } from "next";
import { PageHeader } from "@/app/ui/PageHeader";
import { ChevronDown } from "@/app/ui/icons";
import { SECTION_ORDER, TYPE_LABELS, docTypeLabel, getLiteratureGroups, isPdf, literatureAnchor as anchor, type LiteratureDoc, type LiteratureGroup } from "@/app/lib/literature";

export const metadata: Metadata = {
  title: "Product Literature & Spec Sheets | Beisser Lumber",
  description: "Download product brochures, spec sheets, installation guides, CAD drawings, and warranty references for brands carried by Beisser Lumber.",
};

// Documents come from app/lib/literature.ts, which merges PIP's nightly export
// with the hand-kept links and leaves out brands we no longer show.

type Section = { category: string; brands: LiteratureGroup[] };

const TYPE_ORDER = Object.keys(TYPE_LABELS);
const COLLAPSE_OVER = 8;

function typeRank(t: string) {
  const i = TYPE_ORDER.indexOf(t);
  return i < 0 ? TYPE_ORDER.length : i;
}

function buildSections(): Section[] {
  const byCategory = new Map<string, LiteratureGroup[]>();
  for (const g of getLiteratureGroups()) byCategory.set(g.category, [...(byCategory.get(g.category) ?? []), g]);
  const rank = (c: string) => {
    const i = SECTION_ORDER.indexOf(c);
    return i < 0 ? SECTION_ORDER.length : i;
  };
  return [...byCategory.entries()]
    .sort(([a], [b]) => rank(a) - rank(b) || a.localeCompare(b))
    .map(([category, brands]) => ({
      category,
      brands: brands
        .map((g) => ({ ...g, docs: [...g.docs].sort((a, b) => typeRank(a.type) - typeRank(b.type) || a.title.localeCompare(b.title)) }))
        .sort((a, b) => b.docs.length - a.docs.length || a.brand.localeCompare(b.brand)),
    }));
}

const sections = buildSections();

function DocRow({ doc }: { doc: LiteratureDoc }) {
  return (
    <li className="flex flex-wrap items-baseline gap-x-3 gap-y-1 border-b border-line-soft py-2 last:border-b-0">
      <span className="inline-flex shrink-0 rounded-sm bg-surface-2 px-2 py-0.5 text-xs font-semibold uppercase tracking-wide text-ink-3">
        {docTypeLabel(doc.type)}
      </span>
      <a href={doc.url} target="_blank" rel="noopener noreferrer" className="text-link font-medium">
        {doc.title}
        <span className="ml-1 text-xs font-normal text-ink-4">{isPdf(doc.url) ? "PDF" : "link"}</span>
      </a>
      {doc.appliesTo ? <span className="text-xs text-ink-4">{doc.appliesTo}</span> : null}
    </li>
  );
}

function BrandGroup({ brand }: { brand: LiteratureGroup }) {
  const heading = (
    <span className="flex items-baseline gap-2">
      <span className="text-base font-semibold text-ink-1">{brand.brand}</span>
      <span className="text-xs text-ink-4">{brand.docs.length} document{brand.docs.length === 1 ? "" : "s"}</span>
    </span>
  );
  const list = <ul className="mt-1">{brand.docs.map((doc) => <DocRow key={`${brand.brand}-${doc.title}-${doc.url}`} doc={doc} />)}</ul>;

  if (brand.docs.length > COLLAPSE_OVER) {
    return (
      <details className="group">
        <summary className="cursor-pointer list-none py-1 marker:content-none [&::-webkit-details-marker]:hidden">
          <span className="flex items-center justify-between gap-3">
            {heading}
            <ChevronDown size={18} className="shrink-0 text-brand-500 transition-transform group-open:rotate-180" />
          </span>
        </summary>
        {list}
      </details>
    );
  }
  return (
    <div>
      <h3 className="py-1">{heading}</h3>
      {list}
    </div>
  );
}

export default function LiteraturePage() {
  const totalDocs = sections.reduce((n, s) => n + s.brands.reduce((m, b) => m + b.docs.length, 0), 0);
  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: "https://beisserlumber.com/" },
      { "@type": "ListItem", position: 2, name: "Resources", item: "https://beisserlumber.com/resources" },
      { "@type": "ListItem", position: 3, name: "Product Literature & Spec Sheets", item: "https://beisserlumber.com/resources/literature" },
    ],
  };

  return (
    <div>
      <PageHeader
        eyebrow="Resources"
        title="Product Literature & Spec Sheets"
        lead={`${totalDocs} manufacturer documents for the products we carry: catalogs, spec sheets, installation guides, CAD drawings, and warranties.`}
        breadcrumbs={[{ label: "Home", href: "/" }, { label: "Resources", href: "/resources" }, { label: "Product Literature & Spec Sheets" }]}
      >
        <p className="text-sm text-ink-4">Every link opens the document itself or the manufacturer&apos;s page for it. Need something that isn&apos;t listed? Call your branch.</p>
      </PageHeader>

      <nav aria-label="Categories" className="mb-8 flex flex-wrap gap-2">
        {sections.map((s) => (
          <a key={s.category} href={`#${anchor(s.category)}`} className="chip">
            {s.category}
          </a>
        ))}
      </nav>

      <div className="space-y-5">
        {sections.map((section) => (
          <section key={section.category} id={anchor(section.category)} className="card scroll-mt-28 p-6">
            <h2 className="section-title">{section.category}</h2>
            <div className="mt-4 space-y-5">
              {section.brands.map((brand) => <BrandGroup key={brand.brand} brand={brand} />)}
            </div>
          </section>
        ))}
      </div>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }} />
    </div>
  );
}
