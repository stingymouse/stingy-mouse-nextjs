import Link from "next/link";

import { PageIntro } from "@/components/page/shared/page-intro";
import {
  formatDateLabel,
  getHomeCollections,
  hasBackendOrigin,
  resolveEntityCount,
  resolveEntityDate,
  resolveEntityDescription,
  resolveEntityId,
  resolveEntityTitle,
} from "@/lib/stingy-mouse-api";

function HomeSection({
  title,
  description,
  href,
  items,
}: {
  title: string;
  description: string;
  href: string;
  items: Array<Record<string, unknown>>;
}) {
  return (
    <div className="rounded-[2rem] border border-[#d9eeee] bg-white p-6 shadow-[0_20px_50px_rgba(15,23,42,0.07)]">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold text-slate-900">{title}</h2>
          <p className="mt-2 text-sm leading-7 text-slate-600">{description}</p>
        </div>
        <Link
          href={href}
          className="rounded-full border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 transition hover:border-[#9adede] hover:text-slate-900"
        >
          Open
        </Link>
      </div>

      <div className="mt-6 space-y-4">
        {items.length > 0 ? (
          items.slice(0, 4).map((item, index) => {
            const itemTitle = resolveEntityTitle(item, `${title} ${index + 1}`);
            const itemId = resolveEntityId(item, `${title}-${index + 1}`);
            const summary =
              resolveEntityDescription(item) ??
              "Detailed widgets from the legacy app can be layered back onto this section next.";
            const chips = [
              resolveEntityCount(item) !== null
                ? `${resolveEntityCount(item)?.toLocaleString()} interactions`
                : null,
              formatDateLabel(resolveEntityDate(item)),
            ].filter((chip): chip is string => Boolean(chip));

            return (
              <Link
                key={itemId}
                href={`${href.replace("-list", "-detail")}/${encodeURIComponent(itemId)}`}
                className="block rounded-[1.25rem] border border-slate-100 bg-[linear-gradient(180deg,#ffffff,#fbffff)] px-5 py-4 transition hover:border-[#b1e7e7] hover:shadow-[0_14px_34px_rgba(0,179,179,0.1)]"
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h3 className="text-base font-semibold text-slate-900">
                      {itemTitle}
                    </h3>
                    <p className="mt-2 line-clamp-2 text-sm leading-6 text-slate-600">
                      {summary}
                    </p>
                  </div>
                  <span className="text-xs font-semibold uppercase tracking-[0.16em] text-[#007c83]">
                    View
                  </span>
                </div>
                {chips.length > 0 ? (
                  <div className="mt-3 flex flex-wrap gap-2 text-xs font-medium uppercase tracking-[0.16em] text-[#007c83]">
                    {chips.map((chip) => (
                      <span key={chip} className="rounded-full bg-[#eaf9f8] px-3 py-1">
                        {chip}
                      </span>
                    ))}
                  </div>
                ) : null}
              </Link>
            );
          })
        ) : (
          <div className="rounded-[1.5rem] border border-dashed border-[#b8dddd] bg-[#f6fbfb] px-5 py-10 text-sm leading-7 text-slate-600">
            This section is wired up. Once `NEXT_PUBLIC_BACKEND_ORIGIN` is set in
            the Next.js app, the legacy backend data can flow into it.
          </div>
        )}
      </div>
    </div>
  );
}

export default async function HomePage() {
  const { news, items, sites, brands } = await getHomeCollections();
  const backendReady = hasBackendOrigin();

  return (
    <section className="space-y-8">
      <PageIntro
        eyebrow="StingyMouse • Next.js Migration"
        title="The legacy React app now has a real home inside Next.js."
        description="The app shell, route compatibility, public static pages, and the first data-backed list/detail pages are now set up so we can keep porting features without losing existing URLs."
      />

      <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="rounded-[2rem] border border-[#d9eeee] bg-[linear-gradient(135deg,#ffffff,#f4fbfb)] p-6 shadow-[0_20px_50px_rgba(15,23,42,0.07)]">
          <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[#007c83]">
            Migration Foundation
          </p>
          <h2 className="mt-3 text-3xl font-semibold tracking-tight text-slate-900">
            Route-compatible App Router pages are in place.
          </h2>
          <p className="mt-4 max-w-2xl text-base leading-7 text-slate-600">
            We preserved the old URL conventions like `/news-list/page/2/sort/popular`
            so the new codebase can take over incrementally instead of forcing a
            full rewrite all at once.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href="/news-list"
              className="rounded-full bg-[#00b3b3] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#00989b]"
            >
              Explore migrated routes
            </Link>
            <Link
              href="/about-us"
              className="rounded-full border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-700 transition hover:border-[#9adede] hover:text-slate-900"
            >
              View static pages
            </Link>
          </div>
        </div>

        <div className="grid gap-6">
          <div className="rounded-[2rem] border border-[#d9eeee] bg-white p-6 shadow-[0_20px_50px_rgba(15,23,42,0.07)]">
            <h2 className="text-xl font-semibold text-slate-900">
              Backend Connection
            </h2>
            <p className="mt-3 text-sm leading-7 text-slate-600">
              {backendReady
                ? "The Next.js app can already talk to the existing backend origin for public list and detail routes."
                : "Public pages are wired for the old backend contract. Add NEXT_PUBLIC_BACKEND_ORIGIN to this project to populate them with live data."}
            </p>
          </div>
          <div className="rounded-[2rem] border border-[#d9eeee] bg-white p-6 shadow-[0_20px_50px_rgba(15,23,42,0.07)]">
            <h2 className="text-xl font-semibold text-slate-900">
              Next Migration Targets
            </h2>
            <div className="mt-3 space-y-2 text-sm leading-7 text-slate-600">
              <p>Auth and Firebase session wiring</p>
              <p>Search, settings, and admin workflows</p>
              <p>Rich detail widgets like ratings, charts, and comments</p>
            </div>
          </div>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <HomeSection
          title="Popular News"
          description="First public list route moved over with legacy path compatibility."
          href="/news-list"
          items={news}
        />
        <HomeSection
          title="Popular Items"
          description="Grid-style browsing is now ready for item migration."
          href="/item-list"
          items={items}
        />
        <HomeSection
          title="Popular Sites"
          description="Site discovery can already use the new shared list shell."
          href="/site-list"
          items={sites}
        />
        <HomeSection
          title="Popular Brands"
          description="Brand routes are in place so we can layer in analytics next."
          href="/brand-list"
          items={brands}
        />
      </div>
    </section>
  );
}
