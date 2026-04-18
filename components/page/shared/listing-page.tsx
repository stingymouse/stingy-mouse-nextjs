/* eslint-disable @next/next/no-img-element */

import Link from "next/link";

import { PageIntro } from "@/components/page/shared/page-intro";
import { buildLegacyListPath } from "@/lib/legacy-route";
import {
  entityListConfig,
  EntityKind,
  formatDateLabel,
  hasBackendOrigin,
  LegacyEntity,
  resolveEntityCount,
  resolveEntityDate,
  resolveEntityDescription,
  resolveEntityId,
  resolveEntityImage,
  resolveEntityTitle,
} from "@/lib/stingy-mouse-api";

type ListingPageProps = {
  kind: EntityKind;
  items: LegacyEntity[];
  page: number;
  sort: string;
  totalCount: number | null;
};

function buildSummary(entity: LegacyEntity) {
  const bits: string[] = [];
  const count = resolveEntityCount(entity);
  const dateLabel = formatDateLabel(resolveEntityDate(entity));

  if (count !== null) {
    bits.push(`${count.toLocaleString()} interactions`);
  }

  if (dateLabel) {
    bits.push(dateLabel);
  }

  return bits;
}

export function ListingPage({
  kind,
  items,
  page,
  sort,
  totalCount,
}: ListingPageProps) {
  const config = entityListConfig[kind];
  const hasBackend = hasBackendOrigin();
  const totalPages =
    totalCount && totalCount > 0
      ? Math.max(Math.ceil(totalCount / config.pageSize), 1)
      : null;
  const previousHref =
    page > 1 ? buildLegacyListPath(config.basePath, page - 1, sort) : null;
  const shouldShowNext =
    totalPages !== null ? page < totalPages : items.length === config.pageSize;
  const nextHref = shouldShowNext
    ? buildLegacyListPath(config.basePath, page + 1, sort)
    : null;

  return (
    <section className="space-y-8">
      <PageIntro
        eyebrow={`Legacy Route Compatibility • ${config.basePath}`}
        title={config.title}
        description={`This page keeps the old URL shape while moving the ${config.plural} experience into the Next.js App Router.`}
      />

      <div className="rounded-[2rem] border border-[#d9eeee] bg-white p-6 shadow-[0_20px_50px_rgba(15,23,42,0.07)]">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-sm font-medium text-slate-500">
              {totalCount !== null
                ? `${totalCount.toLocaleString()} ${config.plural} total`
                : `${items.length.toLocaleString()} ${config.plural} loaded`}
            </p>
            {!hasBackend ? (
              <p className="mt-2 text-sm text-[#007c83]">
                Add `NEXT_PUBLIC_BACKEND_ORIGIN` to reconnect the real backend
                data in this Next.js app.
              </p>
            ) : null}
          </div>
          <div className="flex flex-wrap gap-2">
            {config.sortOptions.map((option) => {
              const active = option.value === sort;

              return (
                <Link
                  key={option.label}
                  href={buildLegacyListPath(config.basePath, 1, option.value)}
                  className={[
                    "rounded-full border px-4 py-2 text-sm font-medium transition",
                    active
                      ? "border-[#00b3b3] bg-[#00b3b3] text-white"
                      : "border-slate-200 text-slate-600 hover:border-[#9adede] hover:text-slate-900",
                  ].join(" ")}
                >
                  {option.label}
                </Link>
              );
            })}
          </div>
        </div>

        {items.length === 0 ? (
          <div className="mt-8 rounded-[1.5rem] border border-dashed border-[#b8dddd] bg-[#f6fbfb] px-6 py-12 text-center text-sm leading-7 text-slate-600">
            {hasBackend
              ? `No ${config.plural} came back from the backend for this view yet.`
              : `The route is migrated, but the backend origin is not configured in this project yet.`}
          </div>
        ) : (
          <div className="mt-8 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {items.map((entity, index) => {
              const entityId = resolveEntityId(entity, `${kind}-${index + 1}`);
              const title = resolveEntityTitle(
                entity,
                `${config.title} ${index + 1}`,
              );
              const description =
                resolveEntityDescription(entity) ??
                `This ${config.singular} is now rendering through the new Next.js page shell.`;
              const image = resolveEntityImage(entity);
              const summary = buildSummary(entity);

              return (
                <Link
                  key={entityId}
                  href={`${config.detailBasePath}/${encodeURIComponent(entityId)}`}
                  className="group overflow-hidden rounded-[1.5rem] border border-slate-200 bg-[linear-gradient(180deg,#ffffff,#fbffff)] transition hover:-translate-y-1 hover:border-[#b1e7e7] hover:shadow-[0_18px_45px_rgba(0,179,179,0.12)]"
                >
                  <div className="relative h-48 bg-[linear-gradient(135deg,#d8f5f5,#f5fbfb)]">
                    {image ? (
                      <img
                        src={image}
                        alt={title}
                        className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-sm font-medium uppercase tracking-[0.25em] text-[#007c83]">
                        StingyMouse
                      </div>
                    )}
                  </div>
                  <div className="space-y-4 p-5">
                    <div>
                      <h2 className="text-lg font-semibold text-slate-900">
                        {title}
                      </h2>
                      <p className="mt-2 line-clamp-3 text-sm leading-6 text-slate-600">
                        {description}
                      </p>
                    </div>
                    {summary.length > 0 ? (
                      <div className="flex flex-wrap gap-2 text-xs font-medium uppercase tracking-[0.16em] text-[#007c83]">
                        {summary.map((bit) => (
                          <span
                            key={bit}
                            className="rounded-full bg-[#eaf9f8] px-3 py-1"
                          >
                            {bit}
                          </span>
                        ))}
                      </div>
                    ) : null}
                  </div>
                </Link>
              );
            })}
          </div>
        )}

        <div className="mt-8 flex flex-col gap-4 border-t border-slate-100 pt-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-slate-500">
            Page {page}
            {totalPages !== null ? ` of ${totalPages}` : ""}
          </p>
          <div className="flex gap-3">
            {previousHref ? (
              <Link
                href={previousHref}
                className="rounded-full border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 transition hover:border-[#9adede] hover:text-slate-900"
              >
                Previous
              </Link>
            ) : null}
            {nextHref ? (
              <Link
                href={nextHref}
                className="rounded-full bg-[#00b3b3] px-4 py-2 text-sm font-medium text-white transition hover:bg-[#00989b]"
              >
                Next
              </Link>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}
