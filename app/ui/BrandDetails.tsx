import Image from "next/image";
import { getBrandDetails, jobNoteCitations, type BrandDetails as Details, type BrandLine, type BrandPhoto } from "@/app/lib/brandDetails";
import { isPdf } from "@/app/lib/literature";

function Photo({ photo, sizes, className = "" }: { photo: BrandPhoto; sizes: string; className?: string }) {
  return (
    <figure>
      <Image src={photo.src} alt={photo.alt} width={photo.width} height={photo.height} sizes={sizes} className={`h-auto w-full ${className}`} />
      <figcaption className="pt-2 text-xs text-ink-3">{photo.credit}</figcaption>
    </figure>
  );
}

function LineCard({ line }: { line: BrandLine }) {
  return (
    <li className="card flex flex-col p-4 sm:p-5">
      {line.photo ? (
        <div className="mb-4">
          <Photo photo={line.photo} sizes="(min-width: 1280px) 22rem, (min-width: 640px) 45vw, 90vw" className="rounded-md" />
        </div>
      ) : null}
      <h3 className="text-lg font-semibold text-ink-1">{line.name}</h3>
      <p className="mt-2 text-sm leading-relaxed text-ink-3">{line.summary}</p>
      {line.facts.length ? (
        <dl className="mt-4 space-y-3 border-t border-line-soft pt-4 text-sm">
          {line.facts.map((fact) => (
            <div key={fact.label}>
              <dt className="font-semibold text-ink-1">{fact.label}</dt>
              <dd className="mt-0.5 text-ink-3">{fact.value}</dd>
            </div>
          ))}
        </dl>
      ) : null}
    </li>
  );
}

function JobNotes({ slug, details }: { slug: string; details: Details }) {
  if (!details.jobNotes.length) return null;
  const citations = jobNoteCitations(slug, details);
  return (
    <section aria-labelledby="brand-job-notes">
      <h2 id="brand-job-notes" className="section-title">Good to know on the job</h2>
      <ul className="mt-5 grid gap-x-10 md:grid-cols-2">
        {details.jobNotes.map((note, i) => {
          const { label, url } = citations[i];
          return (
            <li key={note.title} className="border-t border-line-soft py-4">
              <h3 className="text-base font-semibold text-ink-1">{note.title}</h3>
              <p className="mt-1 text-sm leading-relaxed text-ink-3">{note.text}</p>
              <p className="mt-2 text-xs text-ink-3">
                Source:{" "}
                {url ? (
                  <a href={url} target="_blank" rel="noopener noreferrer" className="text-link">
                    {label}{isPdf(url) ? " (PDF)" : ""}<span className="sr-only"> (opens in a new tab)</span>
                  </a>
                ) : label}
              </p>
            </li>
          );
        })}
      </ul>
      <p className="mt-4 text-xs text-ink-3">
        Checked against the manufacturer&apos;s documents in {details.checked}. The instructions that come with your order and local code take priority. Each document is linked once, here or in the documents list below.
      </p>
    </section>
  );
}

/** Overview, product lines and job notes for brands with a content/brand-details file. Renders nothing for the rest. */
export function BrandDetails({ slug }: { slug: string }) {
  const details = getBrandDetails(slug);
  if (!details) return null;
  const { overview, photo } = details;
  return (
    <>
      <section aria-labelledby="brand-overview" className={photo ? "grid gap-8 lg:grid-cols-2 lg:items-center" : ""}>
        <div>
          <h2 id="brand-overview" className="section-title">{overview.title}</h2>
          <div className="mt-4 max-w-3xl space-y-4 text-ink-3">
            {overview.paragraphs.map((p) => <p key={p}>{p}</p>)}
          </div>
        </div>
        {photo ? <Photo photo={photo} sizes="(min-width: 1024px) 35rem, 100vw" className="rounded-lg" /> : null}
      </section>

      {details.sections.map((section) => (
        <section key={section.id} id={section.id} aria-labelledby={`${section.id}-title`} className="scroll-mt-28">
          <h2 id={`${section.id}-title`} className="section-title">{section.title}</h2>
          {section.intro ? <p className="mt-3 max-w-3xl text-ink-3">{section.intro}</p> : null}
          <ul className="mt-5 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {section.lines.map((line) => <LineCard key={line.name} line={line} />)}
          </ul>
        </section>
      ))}

      <JobNotes slug={slug} details={details} />
    </>
  );
}
