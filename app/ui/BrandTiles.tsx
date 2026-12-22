import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import type { Brand } from "@/app/lib/brands";
import { ArrowRight } from "./icons";

/** The brand's logo, or its name in type when we have no usable logo file. */
export function BrandLogo({ brand, sizes = "10rem", className = "" }: { brand: Brand; sizes?: string; className?: string }) {
  if (!brand.logo) {
    return <span className={`flex h-full w-full items-center text-balance text-lg font-bold leading-tight text-ink-2 ${className}`}>{brand.name}</span>;
  }
  return (
    <span className="relative block h-full w-full">
      <Image src={brand.logo} alt={`${brand.name} logo`} fill sizes={sizes} className={`object-contain ${className}`} />
    </span>
  );
}

function BrandTile({ brand }: { brand: Brand }) {
  return (
    <li>
      <Link
        href={`/brands/${brand.slug}`}
        className="group flex h-full flex-col items-center rounded-lg border border-line bg-canvas p-4 text-center transition hover:border-brand-500/50 hover:shadow-lift"
      >
        <span className="block h-14 w-full">
          <BrandLogo brand={brand} className={brand.logo ? "" : "justify-center"} />
        </span>
        <span className="mt-3 flex flex-1 items-center text-sm font-medium leading-snug text-ink-3 group-hover:text-brand-500">
          {brand.logo ? brand.name : "View brand"}
        </span>
      </Link>
    </li>
  );
}

/** Logo tiles for a set of brands, each linking to its Beisser brand page. */
export function BrandSection({
  id = "brands",
  title = "Brands we carry",
  lead,
  brands,
  allBrandsLink = true,
}: {
  id?: string;
  title?: string;
  lead?: ReactNode;
  brands: Brand[];
  allBrandsLink?: boolean;
}) {
  if (!brands.length) return null;
  return (
    <section aria-labelledby={id} className="scroll-mt-28">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 id={id} className="section-title scroll-mt-28">{title}</h2>
          {lead ? <p className="mt-2 max-w-3xl text-sm text-ink-3">{lead}</p> : null}
        </div>
        {allBrandsLink ? (
          <Link href="/brands" className="inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold text-brand-500 hover:text-brand-600">
            All brands <ArrowRight size={16} />
          </Link>
        ) : null}
      </div>
      <ul className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
        {brands.map((brand) => <BrandTile key={brand.slug} brand={brand} />)}
      </ul>
    </section>
  );
}
