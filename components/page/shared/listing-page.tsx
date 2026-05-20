import Link from "next/link";

import { AppButtonLink } from "@/components/page/shared/app-button-link";
import { EmptyStateCard } from "@/components/page/shared/empty-state-card";
import { EntityImage } from "@/components/page/shared/entity-image";
import { FilterSortPopover } from "@/components/page/shared/filter-sort-popover";
import { PageIntro } from "@/components/page/shared/page-intro";
import { buildLegacyListPath } from "@/lib/legacy-route";
import {
  entityListConfig,
  EntityKind,
  formatDateLabel,
  hasBackendOrigin,
  EntityRecord,
  resolveEntityCount,
  resolveEntityDate,
  resolveEntityDescription,
  resolveEntityId,
  resolveEntityImage,
  resolveEntityTitle,
} from "@/lib/stingy-mouse-api";

type ListingPageProps = {
  kind: EntityKind;
  items: EntityRecord[];
  page: number;
  sort: string;
  totalCount: number | null;
};

function buildSummary(entity: EntityRecord) {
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
  const sortOptions = config.sortOptions.map((option) => ({
    label: option.label,
    href: buildLegacyListPath(config.basePath, 1, option.value),
    active: option.value === sort,
  }));

  return (
    <section data-component="ListingPage" className="space-y-8">
      <PageIntro
        eyebrow={`Legacy Route Compatibility • ${config.basePath}`}
        title={config.title}
        description={`Browse the latest ${config.plural} in one place.`}
        aside={<FilterSortPopover options={sortOptions} />}
      />

      <div className="rounded-[2rem] border border-[#d9eeee] bg-white p-6 shadow-[0_20px_50px_rgba(15,23,42,0.07)]">
        {items.length === 0 ? (
          <EmptyStateCard className="rounded-[1.5rem] px-6 py-12 text-center">
            {hasBackend
              ? `No ${config.plural} are available for this view yet.`
              : `This page is temporarily unavailable right now.`}
          </EmptyStateCard>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {items.map((entity, index) => {
              const entityId = resolveEntityId(entity, `${kind}-${index + 1}`);
              const title = resolveEntityTitle(
                entity,
                `${config.title} ${index + 1}`,
              );
              const description =
                resolveEntityDescription(entity) ??
                `Explore details and recent activity for this ${config.singular}.`;
              const image = resolveEntityImage(entity);
              const summary = buildSummary(entity);
              const shouldContainImage = kind === "site";

              return (
                <Link
                  key={entityId}
                  href={`${config.detailBasePath}/${encodeURIComponent(entityId)}`}
                  className="group overflow-hidden rounded-[1.5rem] border border-slate-200 bg-[linear-gradient(180deg,#ffffff,#fbffff)] transition hover:-translate-y-1 hover:border-[#b1e7e7] hover:shadow-[0_18px_45px_rgba(0,179,179,0.12)]"
                >
                  <div
                    className={[
                      "relative h-48 bg-[linear-gradient(135deg,#d8f5f5,#f5fbfb)]",
                      shouldContainImage ? "flex items-center justify-center p-5" : "",
                    ].join(" ")}
                  >
                    {image ? (
                      <EntityImage
                        src={image}
                        alt={title}
                        width={420}
                        height={320}
                        sizes="(max-width: 768px) 100vw, (max-width: 1280px) 50vw, 33vw"
                        className={[
                          "h-full w-full transition duration-500 group-hover:scale-105",
                          shouldContainImage
                            ? "object-contain"
                            : "object-cover",
                        ].join(" ")}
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
              <AppButtonLink
                href={previousHref}
                className="!rounded-full !border-slate-200 !px-4 !text-sm !font-medium !text-slate-700 !shadow-none hover:!border-[#9adede] hover:!text-slate-900"
              >
                Previous
              </AppButtonLink>
            ) : null}
            {nextHref ? (
              <AppButtonLink
                href={nextHref}
                type="primary"
                className="!rounded-full !border-[#00b3b3] !bg-[#00b3b3] !px-4 !text-sm !font-medium !text-white !shadow-none hover:!border-[#00989b] hover:!bg-[#00989b]"
              >
                Next
              </AppButtonLink>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}
