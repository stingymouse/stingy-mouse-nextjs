import Link from "next/link";

import { PageIntro } from "@/components/page/shared/page-intro";

type PlaceholderPageProps = {
  title: string;
  description: string;
  breadcrumbs?: string;
  primaryHref?: string;
  primaryLabel?: string;
  notes?: string[];
};

export function PlaceholderPage({
  title,
  description,
  breadcrumbs,
  primaryHref,
  primaryLabel,
  notes = [],
}: PlaceholderPageProps) {
  return (
    <section data-component="PlaceholderPage" className="space-y-8">
      <PageIntro eyebrow={breadcrumbs} title={title} description={description} />
      <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="rounded-[2rem] border border-[#d9eeee] bg-white p-6 shadow-[0_20px_50px_rgba(15,23,42,0.07)]">
          <h2 className="text-xl font-semibold text-slate-900">
            Migration Status
          </h2>
          <p className="mt-3 text-sm leading-7 text-slate-600">
            This route is now registered in the Next.js app so deep links keep
            working while we move the data layer, authenticated actions, and the
            remaining page widgets over from the legacy React codebase.
          </p>
          {primaryHref && primaryLabel ? (
            <Link
              href={primaryHref}
              className="mt-6 inline-flex rounded-full bg-[#00b3b3] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#00989b]"
            >
              {primaryLabel}
            </Link>
          ) : null}
        </div>
        <div className="rounded-[2rem] border border-dashed border-[#b7dfdf] bg-[#f5fbfb] p-6">
          <h2 className="text-xl font-semibold text-slate-900">Next Slice</h2>
          <div className="mt-4 space-y-3 text-sm leading-7 text-slate-600">
            {notes.length > 0 ? (
              notes.map((note) => <p key={note}>{note}</p>)
            ) : (
              <>
                <p>Data fetching</p>
                <p>Authenticated controls</p>
                <p>Route-specific widgets and forms</p>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
