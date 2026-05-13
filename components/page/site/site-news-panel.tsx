import Image from "next/image";
import Link from "next/link";

import { NewsListControls } from "@/components/page/news/news-list-controls";
import { AppButtonLink } from "@/components/page/shared/app-button-link";
import { MouseRatingDisplay } from "@/components/page/shared/mouse-rating-display";
import {
  formatPrice,
  formatRelativeDate,
} from "@/components/page/shared/entity-detail-format";
import {
  EntityRecord,
  SiteNewsListBundle,
  resolveEntityId,
} from "@/lib/stingy-mouse-api";

type SiteNewsPanelProps = {
  entityId: string;
  newsList: SiteNewsListBundle | null;
  currentNewsPage: number;
};

function readNestedName(value: unknown) {
  return typeof value === "object" &&
    value &&
    "name" in value &&
    typeof value.name === "string"
    ? value.name
    : null;
}

function readNewsAverageRating(entity: EntityRecord) {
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

function readNewsRatingCount(entity: EntityRecord) {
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

function buildNewsPath(
  entityId: string,
  page: number,
  sort: string,
  includeCrawled: boolean,
) {
  const params = new URLSearchParams();
  if (page > 1) {
    params.set("page", String(page));
  }
  if (sort && sort !== "created_at") {
    params.set("sort", sort);
  }
  if (includeCrawled) {
    params.set("includeCrawled", "1");
  }

  const query = params.toString();
  return `/site-detail/${encodeURIComponent(entityId)}${query ? `?${query}` : ""}`;
}

export function SiteNewsPanel({
  entityId,
  newsList,
  currentNewsPage,
}: SiteNewsPanelProps) {
  const items = newsList?.items ?? [];
  const sort = newsList?.sort ?? "created_at";
  const includeCrawled = newsList?.includeCrawled ?? false;
  const totalCount = newsList?.totalCount ?? null;
  const sortOptions = [
    { label: "Newest First", value: "created_at" },
    { label: "Most Popular", value: "popular" },
  ].map((option) => ({
    label: option.label,
    href: buildNewsPath(entityId, 1, option.value, includeCrawled),
    active: option.value === sort,
  }));
  const pageSize = 10;
  const totalPages =
    totalCount && totalCount > 0 ? Math.max(Math.ceil(totalCount / pageSize), 1) : null;
  const previousHref =
    currentNewsPage > 1
      ? buildNewsPath(entityId, currentNewsPage - 1, sort, includeCrawled)
      : null;
  const nextHref =
    totalPages !== null
      ? currentNewsPage < totalPages
        ? buildNewsPath(entityId, currentNewsPage + 1, sort, includeCrawled)
        : null
      : items.length === pageSize
        ? buildNewsPath(entityId, currentNewsPage + 1, sort, includeCrawled)
        : null;

  return (
    <div className="space-y-6">
      <NewsListControls
        sortOptions={sortOptions}
        groupLabel="Sort"
        updatesLabel="Auto posted"
        onLabel="Shown"
        offLabel="Hidden"
        includeCrawled={includeCrawled}
        toggleHref={buildNewsPath(entityId, 1, sort, !includeCrawled)}
      />

      {items.length === 0 ? (
        <div className="rounded-[1.5rem] border border-dashed border-[#b8dddd] bg-[#f6fbfb] px-6 py-12 text-center text-sm leading-7 text-slate-600">
          No site news is available for this view yet.
        </div>
      ) : (
        <div className="divide-y divide-slate-100">
          {items.map((item) => {
            const id = resolveEntityId(item);
            const siteId =
              typeof item.Site === "object" && item.Site
                ? resolveEntityId(item.Site as EntityRecord, "")
                : "";
            const itemId =
              typeof item.Item === "object" && item.Item
                ? resolveEntityId(item.Item as EntityRecord, "")
                : "";
            const image =
              Array.isArray(item.media) && typeof item.media[0] === "string"
                ? item.media[0]
                : null;
            const title = typeof item.title === "string" ? item.title : "News";
            const siteName = readNestedName(item.Site);
            const itemName = readNestedName(item.Item);
            const created = formatRelativeDate(
              typeof item.created_at === "string" ? item.created_at : null,
            );
            const averageRating = readNewsAverageRating(item);
            const ratingCount = readNewsRatingCount(item);
            const popularity =
              ratingCount === null &&
              (typeof item.count === "string" || typeof item.count === "number")
                ? `${item.count} views`
                : null;
            const price = formatPrice(item.price);
            const shipping = formatPrice(item.shipping);

            return (
              <article
                key={id}
                className="group relative grid gap-4 py-3 transition hover:bg-[#fbffff] lg:grid-cols-[7.5rem_1fr_auto]"
              >
                <Link
                  href={`/news-detail/${encodeURIComponent(id)}`}
                  aria-label={`Open ${title}`}
                  title={title}
                  className="absolute inset-0 z-10"
                />

                <div className="relative h-20 overflow-hidden border border-slate-100 bg-slate-50">
                  {image ? (
                    <Image
                      src={image}
                      alt={title}
                      width={120}
                      height={80}
                      unoptimized
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-xs uppercase tracking-[0.18em] text-slate-400">
                      No image
                    </div>
                  )}
                </div>

                <div className="relative min-w-0">
                  <h3 className="text-base font-semibold leading-6 text-slate-900">
                    <span
                      className="block break-words overflow-hidden"
                      style={{
                        display: "-webkit-box",
                        WebkitBoxOrient: "vertical",
                        WebkitLineClamp: 2,
                      }}
                    >
                      {title}
                    </span>
                  </h3>
                  <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-[0.8125rem] text-slate-600">
                    {created ? <span>{created}</span> : null}
                    {siteName ? (
                      siteId ? (
                        <Link
                          href={`/site-detail/${encodeURIComponent(siteId)}`}
                          className="relative z-20 transition hover:text-[#007c83]"
                          style={{ cursor: "alias" }}
                        >
                          {siteName}
                        </Link>
                      ) : (
                        <span>{siteName}</span>
                      )
                    ) : null}
                    {itemName ? (
                      itemId ? (
                        <Link
                          href={`/item-detail/${encodeURIComponent(itemId)}`}
                          className="relative z-20 transition hover:text-[#007c83]"
                          style={{ cursor: "alias" }}
                        >
                          {itemName}
                        </Link>
                      ) : (
                        <span>{itemName}</span>
                      )
                    ) : null}
                    {ratingCount !== null ? (
                      <MouseRatingDisplay
                        value={averageRating}
                        count={ratingCount}
                        simple
                        className="text-[0.8125rem]"
                      />
                    ) : popularity ? (
                      <span>{popularity}</span>
                    ) : null}
                  </div>
                </div>

                <div className="relative flex flex-col items-start gap-1 text-sm lg:items-end">
                  {price ? (
                    <span className="font-semibold text-slate-900">{price}</span>
                  ) : null}
                  {shipping ? (
                    <span className="text-slate-500">Shipping {shipping}</span>
                  ) : null}
                </div>
              </article>
            );
          })}
        </div>
      )}

      <div className="flex flex-col gap-4 border-t border-slate-100 pt-6 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-slate-500">
          Page {currentNewsPage}
          {totalPages !== null ? ` of ${totalPages}` : ""}
        </p>
        <div className="flex gap-3">
          {previousHref ? (
            <AppButtonLink
              href={previousHref}
              className="!border-slate-200 !px-4 !text-sm !font-medium !text-slate-700 !shadow-none hover:!border-[#9adede] hover:!text-slate-900"
            >
              Previous
            </AppButtonLink>
          ) : null}
          {nextHref ? (
            <AppButtonLink
              href={nextHref}
              type="primary"
              className="!border-[#00b3b3] !bg-[#00b3b3] !px-4 !text-sm !font-medium !text-white !shadow-none hover:!border-[#00989b] hover:!bg-[#00989b]"
            >
              Next
            </AppButtonLink>
          ) : null}
        </div>
      </div>
    </div>
  );
}
