/* eslint-disable @next/next/no-img-element */

import Link from "next/link";

import { FilterSortPopover } from "@/components/page/shared/filter-sort-popover";
import { MouseRatingDisplay } from "@/components/page/shared/mouse-rating-display";
import { PageIntro } from "@/components/page/shared/page-intro";
import { getAppMessages } from "@/i18n/get-app-messages";
import type { SupportedLocale } from "@/i18n/locale";
import { buildLegacyListPath } from "@/lib/legacy-route";
import {
  entityListConfig,
  formatDateLabel,
  hasBackendOrigin,
  LegacyEntity,
  resolveEntityCount,
  resolveEntityDate,
  resolveEntityId,
  resolveEntityImage,
  resolveEntityTitle,
} from "@/lib/stingy-mouse-api";

type ItemListPageProps = {
  items: LegacyEntity[];
  page: number;
  sort: string;
  totalCount: number | null;
  locale: SupportedLocale;
};

function readRatingCount(entity: LegacyEntity) {
  if (
    typeof entity.rating === "object" &&
    entity.rating &&
    "_count" in entity.rating &&
    typeof entity.rating._count === "number"
  ) {
    return entity.rating._count;
  }

  return null;
}

function readAverageRating(entity: LegacyEntity) {
  if (
    typeof entity.rating === "object" &&
    entity.rating &&
    "_avg" in entity.rating &&
    typeof entity.rating._avg === "object" &&
    entity.rating._avg &&
    "rating" in entity.rating._avg &&
    typeof entity.rating._avg.rating === "number"
  ) {
    return entity.rating._avg.rating / 2;
  }

  return null;
}

export function ItemListPage({
  items,
  page,
  sort,
  totalCount,
  locale,
}: ItemListPageProps) {
  const config = entityListConfig.item;
  const appMessages = getAppMessages(locale);
  const listingMessages = appMessages.listing;
  const messages = appMessages.itemList;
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
    <section className="space-y-8">
      <PageIntro
        eyebrow={messages.eyebrow}
        title={messages.title}
        aside={
          <FilterSortPopover
            options={sortOptions}
            buttonLabel={listingMessages.filterSortButton}
            groupLabel={appMessages.filterSort.sort}
          />
        }
        compact
      />

      <div className="border border-[#d9eeee] bg-white p-6 shadow-[0_20px_50px_rgba(15,23,42,0.07)]">
        {items.length === 0 ? (
          <div className="border border-dashed border-[#b8dddd] bg-[#f6fbfb] px-6 py-12 text-center text-sm leading-7 text-slate-600">
            {hasBackend
              ? messages.noData
              : messages.backendMissing}
          </div>
        ) : (
          <div className="grid gap-3 grid-cols-2 lg:grid-cols-4 xl:grid-cols-5">
            {items.map((item, index) => {
              const id = resolveEntityId(item, `item-${index + 1}`);
              const title = resolveEntityTitle(item, `Item ${index + 1}`);
              const image = resolveEntityImage(item);
              const rating = readAverageRating(item);
              const ratingCount = readRatingCount(item);
              const viewCount = resolveEntityCount(item);
              const date = formatDateLabel(resolveEntityDate(item));

              return (
                <Link
                  key={id}
                  href={`/item-detail/${encodeURIComponent(id)}`}
                  className="group border border-slate-200 bg-[linear-gradient(180deg,#ffffff,#fbffff)] transition hover:border-[#b1e7e7] hover:shadow-[0_18px_45px_rgba(0,179,179,0.12)]"
                >
                  <div className="aspect-[1.15/1] overflow-hidden bg-[linear-gradient(135deg,#d8f5f5,#f5fbfb)]">
                    {image ? (
                      <img
                        src={image}
                        alt={title}
                        className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-sm font-medium uppercase tracking-[0.2em] text-[#007c83]">
                        {listingMessages.noImageLabel}
                      </div>
                    )}
                  </div>

                  <div className="space-y-3 p-4">
                    <div>
                      <h2 className="text-base font-semibold leading-6 text-slate-900">
                        {title}
                      </h2>
                      <p className="mt-1.5 text-[0.8125rem] leading-5 text-slate-600">
                        {messages.openDescription}
                      </p>
                    </div>

                    <div className="grid gap-2">
                      <div className="border border-slate-100 bg-slate-50 px-3 py-3">
                        <p className="text-[11px] uppercase tracking-[0.16em] text-slate-400">
                          {messages.rating}
                        </p>
                        <div className="mt-1.5">
                          <MouseRatingDisplay
                            value={rating}
                            count={ratingCount}
                            simple
                          />
                        </div>
                      </div>

                      <div className="border border-slate-100 bg-slate-50 px-3 py-3">
                        <p className="text-[11px] uppercase tracking-[0.16em] text-slate-400">
                          {messages.activity}
                        </p>
                        <p className="mt-1.5 text-sm font-semibold text-slate-900">
                          {viewCount !== null ? viewCount.toLocaleString() : "N/A"}
                        </p>
                        {date ? (
                          <p className="mt-1 text-[11px] text-slate-500">{date}</p>
                        ) : null}
                      </div>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}

        <div className="mt-8 flex flex-col gap-4 border-t border-slate-100 pt-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-slate-500">
            {listingMessages.page} {page}
            {totalPages !== null ? ` ${listingMessages.of} ${totalPages}` : ""}
          </p>
          <div className="flex gap-3">
            {previousHref ? (
              <Link
                href={previousHref}
                className="border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 transition hover:border-[#9adede] hover:text-slate-900"
              >
                {listingMessages.previous}
              </Link>
            ) : null}
            {nextHref ? (
              <Link
                href={nextHref}
                className="border border-[#00b3b3] bg-[#00b3b3] px-4 py-2 text-sm font-medium text-white transition hover:bg-[#00989b]"
              >
                {listingMessages.next}
              </Link>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}
