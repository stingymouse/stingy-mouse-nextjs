import Link from "next/link";

import { PageIntro } from "@/components/page/shared/page-intro";
import { LegacyEntity, resolveEntityCount, resolveEntityId, resolveEntityImage, resolveEntityTitle } from "@/lib/stingy-mouse-api";

type AnalyticsOverviewPageProps = {
  sites: LegacyEntity[];
  brands: LegacyEntity[];
};

function EntityPanel({
  title,
  hrefBase,
  items,
}: {
  title: string;
  hrefBase: string;
  items: LegacyEntity[];
}) {
  return (
    <div className="rounded-[1.5rem] border border-[#d9eeee] bg-white p-6 shadow-[0_20px_50px_rgba(15,23,42,0.07)]">
      <h2 className="text-xl font-semibold text-slate-900">{title}</h2>
      <div className="mt-6 grid gap-4 md:grid-cols-2">
        {items.slice(0, 8).map((item, index) => {
          const id = resolveEntityId(item, `${title}-${index + 1}`);
          const image = resolveEntityImage(item);
          const count = resolveEntityCount(item);
          return (
            <Link
              key={id}
              href={`${hrefBase}/${encodeURIComponent(id)}/analytics`}
              className="block rounded-[1.25rem] border border-slate-100 bg-[linear-gradient(180deg,#ffffff,#fbffff)] p-4 transition hover:border-[#b1e7e7] hover:shadow-[0_14px_34px_rgba(0,179,179,0.1)]"
            >
              <div className="flex gap-4">
                <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-[#eef7f7]">
                  {image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={image} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <span className="text-xs uppercase tracking-[0.18em] text-slate-400">
                      N/A
                    </span>
                  )}
                </div>
                <div className="min-w-0">
                  <h3 className="text-base font-semibold text-slate-900">
                    {resolveEntityTitle(item, `${title} ${index + 1}`)}
                  </h3>
                  {count !== null ? (
                    <p className="mt-2 text-sm font-medium text-[#007c83]">
                      {count.toLocaleString()} recent views
                    </p>
                  ) : null}
                  <p className="mt-2 text-sm leading-6 text-slate-500">
                    Open the full analytics view for detailed activity, sentiment, and related records.
                  </p>
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}

export function AnalyticsOverviewPage({
  sites,
  brands,
}: AnalyticsOverviewPageProps) {
  return (
    <section className="space-y-8">
      <PageIntro
        eyebrow="Analytics"
        title="Brand and site analytics"
        description="This footer route now lands on a real analytics index built from the restored StingyMouse dataset, with direct entry into the migrated site and brand analytics pages."
      />

      <div className="grid gap-6 xl:grid-cols-2">
        <EntityPanel title="Popular Sites" hrefBase="/site-detail" items={sites} />
        <EntityPanel title="Popular Brands" hrefBase="/brand-detail" items={brands} />
      </div>
    </section>
  );
}
