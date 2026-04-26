import Link from "next/link";

import { PageIntro } from "@/components/page/shared/page-intro";
import { getAppMessages } from "@/i18n/get-app-messages";
import type { SupportedLocale } from "@/i18n/locale";
import { EntityRecord, resolveEntityCount, resolveEntityId, resolveEntityImage, resolveEntityTitle } from "@/lib/stingy-mouse-api";

type AnalyticsOverviewPageProps = {
  sites: EntityRecord[];
  brands: EntityRecord[];
  locale: SupportedLocale;
};

function EntityPanel({
  title,
  hrefBase,
  items,
  recentViewsLabel,
  description,
  noImageLabel,
}: {
  title: string;
  hrefBase: string;
  items: EntityRecord[];
  recentViewsLabel: string;
  description: string;
  noImageLabel: string;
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
                      {noImageLabel}
                    </span>
                  )}
                </div>
                <div className="min-w-0">
                  <h3 className="text-base font-semibold text-slate-900">
                    {resolveEntityTitle(item, `${title} ${index + 1}`)}
                  </h3>
                  {count !== null ? (
                    <p className="mt-2 text-sm font-medium text-[#007c83]">
                      {count.toLocaleString()} {recentViewsLabel}
                    </p>
                  ) : null}
                  <p className="mt-2 text-sm leading-6 text-slate-500">
                    {description}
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
  locale,
}: AnalyticsOverviewPageProps) {
  const messages = getAppMessages(locale).analyticsOverview;

  return (
    <section className="space-y-8">
      <PageIntro
        eyebrow={messages.eyebrow}
        title={messages.title}
        description={messages.description}
      />

      <div className="grid gap-6 xl:grid-cols-2">
        <EntityPanel
          title={messages.popularSites}
          hrefBase="/site-detail"
          items={sites}
          recentViewsLabel={messages.recentViews}
          description={messages.panelDescription}
          noImageLabel={messages.noImage}
        />
        <EntityPanel
          title={messages.popularBrands}
          hrefBase="/brand-detail"
          items={brands}
          recentViewsLabel={messages.recentViews}
          description={messages.panelDescription}
          noImageLabel={messages.noImage}
        />
      </div>
    </section>
  );
}
