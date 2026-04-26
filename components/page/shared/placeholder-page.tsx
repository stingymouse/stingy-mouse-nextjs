import { AppButtonLink } from "@/components/page/shared/app-button-link";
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
            Page Status
          </h2>
          <p className="mt-3 text-sm leading-7 text-slate-600">
            This page is available, and more features will appear here over time.
          </p>
          {primaryHref && primaryLabel ? (
            <AppButtonLink
              href={primaryHref}
              type="primary"
              size="large"
              className="!mt-6 !rounded-full !border-[#00b3b3] !bg-[#00b3b3] !px-5 !text-sm !font-semibold !text-white !shadow-none hover:!border-[#00989b] hover:!bg-[#00989b]"
            >
              {primaryLabel}
            </AppButtonLink>
          ) : null}
        </div>
        <div className="rounded-[2rem] border border-dashed border-[#b7dfdf] bg-[#f5fbfb] p-6">
          <h2 className="text-xl font-semibold text-slate-900">Coming Up</h2>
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
