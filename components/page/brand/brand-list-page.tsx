/* eslint-disable @next/next/no-img-element */

import Link from "next/link";

import { BrandListControls } from "@/components/page/brand/brand-list-controls";
import { AppButtonLink } from "@/components/page/shared/app-button-link";
import { PageIntro } from "@/components/page/shared/page-intro";
import { getAppMessages } from "@/i18n/get-app-messages";
import type { SupportedLocale } from "@/i18n/locale";
import { buildLegacyListPath } from "@/lib/legacy-route";
import {
  entityListConfig,
  hasBackendOrigin,
  EntityRecord,
  resolveEntityId,
  resolveEntityImage,
  resolveEntityTitle,
} from "@/lib/stingy-mouse-api";

type BrandListPageProps = {
  items: EntityRecord[];
  page: number;
  sort: string;
  totalCount: number | null;
  locale: SupportedLocale;
};

function readAverageRating(entity: EntityRecord) {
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

function readLikeCount(entity: EntityRecord) {
  if (typeof entity.likecount === "number" && Number.isFinite(entity.likecount)) {
    return entity.likecount;
  }

  if (typeof entity.likecount === "string") {
    const parsed = Number(entity.likecount);
    return Number.isFinite(parsed) ? parsed : 0;
  }

  if (
    typeof entity.social === "object" &&
    entity.social &&
    "likecount" in entity.social &&
    typeof entity.social.likecount === "number" &&
    Number.isFinite(entity.social.likecount)
  ) {
    return entity.social.likecount;
  }

  if (
    typeof entity.social === "object" &&
    entity.social &&
    "likecount" in entity.social &&
    typeof entity.social.likecount === "string"
  ) {
    const parsed = Number(entity.social.likecount);
    return Number.isFinite(parsed) ? parsed : 0;
  }

  return 0;
}

function formatCompactRating(rating: number | null, ratingCount: number | null) {
  if (rating === null) {
    return "N/A";
  }

  if (typeof ratingCount === "number" && Number.isFinite(ratingCount)) {
    return `${rating.toFixed(1)} (${ratingCount})`;
  }

  return rating.toFixed(1);
}

function readRatingCount(entity: EntityRecord) {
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

export function BrandListPage({
  items,
  page,
  sort,
  totalCount,
  locale,
}: BrandListPageProps) {
  const config = entityListConfig.brand;
  const appMessages = getAppMessages(locale);
  const listingMessages = appMessages.listing;
  const messages = appMessages.brandList;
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
          <BrandListControls
            sortOptions={sortOptions}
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
            {items.map((brand, index) => {
              const id = resolveEntityId(brand, `brand-${index + 1}`);
              const title = resolveEntityTitle(brand, `Brand ${index + 1}`);
              const image = resolveEntityImage(brand);
              const rating = readAverageRating(brand);
              const ratingCount = readRatingCount(brand);
              const likeCount = readLikeCount(brand);

              return (
                <Link
                  key={id}
                  href={`/brand-detail/${encodeURIComponent(id)}`}
                  data-nav-link="true"
                  className="group flex h-full flex-col border border-slate-200 bg-[linear-gradient(180deg,#ffffff,#fbffff)] no-underline transition hover:border-[#b1e7e7] hover:shadow-[0_18px_45px_rgba(0,179,179,0.12)]"
                >
                  <div className="aspect-[1.15/1] overflow-hidden bg-[linear-gradient(135deg,#d8f5f5,#f5fbfb)]">
                    {image ? (
                      <div className="flex h-full w-full items-center justify-center p-4">
                        <img
                          src={image}
                          alt={title}
                          className="max-h-full max-w-full object-contain transition duration-500 group-hover:scale-105"
                        />
                      </div>
                    ) : (
                      <div className="flex h-full items-center justify-center text-sm font-medium uppercase tracking-[0.2em] text-[#007c83]">
                        {messages.brand}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-1 flex-col gap-3 p-4">
                    <div>
                      <h2 className="text-base font-semibold leading-6 text-slate-900">
                        {title}
                      </h2>
                    </div>

                    <div className="mt-auto border border-slate-100 bg-slate-50 px-2.5 py-2">
                      <div className="flex min-w-0 items-center justify-between gap-2 text-[12px] leading-4 text-[#4a6d73]">
                        <div className="flex min-w-0 items-center gap-1.5">
                          <img
                            src="/assets/theme-mouse/score/c3.svg"
                            alt=""
                            aria-hidden="true"
                            className="h-[18px] w-auto shrink-0"
                          />
                          <span className="truncate font-semibold text-[#0a3940]">
                            {formatCompactRating(rating, ratingCount)}
                          </span>
                        </div>
                        <div className="flex shrink-0 items-center gap-1.5">
                          <svg
                            viewBox="0 0 24 24"
                            aria-hidden="true"
                            className="h-[14px] w-[14px] text-[#74a4aa]"
                            fill="currentColor"
                          >
                            <path d="M12 21.35 10.55 20C5.4 15.24 2 12.09 2 8.25 2 5.1 4.42 2.75 7.5 2.75c1.74 0 3.41.81 4.5 2.09 1.09-1.28 2.76-2.09 4.5-2.09 3.08 0 5.5 2.35 5.5 5.5 0 3.84-3.4 6.99-8.55 11.76L12 21.35Z" />
                          </svg>
                          <span className="font-semibold text-[#0a3940]">
                            {likeCount.toLocaleString()}
                          </span>
                        </div>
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
              <AppButtonLink
                href={previousHref}
                className="!border-slate-200 !px-4 !text-sm !font-medium !text-slate-700 !shadow-none hover:!border-[#9adede] hover:!text-slate-900"
              >
                {listingMessages.previous}
              </AppButtonLink>
            ) : null}
            {nextHref ? (
              <AppButtonLink
                href={nextHref}
                type="primary"
                className="!border-[#00b3b3] !bg-[#00b3b3] !px-4 !text-sm !font-medium !text-white !shadow-none hover:!border-[#00989b] hover:!bg-[#00989b]"
              >
                {listingMessages.next}
              </AppButtonLink>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}
