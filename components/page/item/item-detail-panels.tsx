import Image from "next/image";
import Link from "next/link";

import { NewsListControls } from "@/components/page/news/news-list-controls";
import { AppButtonLink } from "@/components/page/shared/app-button-link";
import { MouseRatingDisplay } from "@/components/page/shared/mouse-rating-display";
import {
  formatPrice,
  formatRelativeDate,
  readAverageRating,
} from "@/components/page/shared/entity-detail-format";
import {
  EntityRecord,
  ItemNewsListBundle,
  resolveEntityId,
  resolveEntityImage,
  resolveEntityTitle,
} from "@/lib/stingy-mouse-api";

type ItemResourcesPanelProps = {
  entityId: string;
  latestNews: EntityRecord | null;
  latestNewsId: string;
  latestNewsPrice: string | null;
  latestNewsUpdated: string | null;
  resources: Array<{ title: string; link: string }>;
  ebayCards: EntityRecord[];
};

type ItemNewsPanelProps = {
  entityId: string;
  newsList: ItemNewsListBundle | null;
  currentNewsPage: number;
};

function readNestedEntity(entity: EntityRecord | null, key: string) {
  if (!entity) {
    return null;
  }

  const value = entity[key];
  return typeof value === "object" && value ? (value as EntityRecord) : null;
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

function readRecommendationImage(item: EntityRecord) {
  if (
    typeof item.image === "object" &&
    item.image &&
    "imageUrl" in item.image &&
    typeof item.image.imageUrl === "string" &&
    item.image.imageUrl.trim()
  ) {
    return item.image.imageUrl.trim();
  }

  return resolveEntityImage(item);
}

function readRecommendationPriceLabel(item: EntityRecord) {
  const price =
    typeof item.price === "object" &&
    item.price &&
    "value" in item.price &&
    (typeof item.price.value === "string" || typeof item.price.value === "number")
      ? String(item.price.value)
      : typeof item.price === "string" || typeof item.price === "number"
        ? String(item.price)
        : null;

  const shippingCost =
    Array.isArray(item.shippingOptions) &&
    item.shippingOptions[0] &&
    typeof item.shippingOptions[0] === "object" &&
    item.shippingOptions[0] &&
    "shippingCost" in item.shippingOptions[0] &&
    typeof item.shippingOptions[0].shippingCost === "object" &&
    item.shippingOptions[0].shippingCost &&
    "value" in item.shippingOptions[0].shippingCost &&
    (typeof item.shippingOptions[0].shippingCost.value === "string" ||
      typeof item.shippingOptions[0].shippingCost.value === "number")
      ? String(item.shippingOptions[0].shippingCost.value)
      : null;

  if (!price) {
    return null;
  }

  if (!shippingCost) {
    return price;
  }

  const shippingValue = Number(shippingCost);
  const shippingLabel =
    Number.isFinite(shippingValue) && shippingValue === 0
      ? "Free Shipping"
      : shippingCost;

  return `${price} + ${shippingLabel}`;
}

export function buildItemPath(
  entityId: string,
  view: "overview" | "discussion" | "analytics" | "news" | "resources",
  page = 1,
  sort = "created_at",
  includeCrawled = false,
) {
  const normalizedView = view === "discussion" ? "overview" : view;
  const pathname =
    normalizedView === "overview"
      ? `/item-detail/${encodeURIComponent(entityId)}`
      : `/item-detail/${encodeURIComponent(entityId)}/${normalizedView}`;

  if (normalizedView !== "news") {
    return pathname;
  }

  const params = new URLSearchParams();
  if (page > 1) {
    params.set("page", String(page));
  }
  if (sort !== "created_at") {
    params.set("sort", sort);
  }
  if (includeCrawled) {
    params.set("includeCrawled", "1");
  }

  const query = params.toString();
  return query ? `${pathname}?${query}` : pathname;
}

export function ItemResourcesPanel({
  entityId,
  latestNews,
  latestNewsId,
  latestNewsPrice,
  latestNewsUpdated,
  resources,
  ebayCards,
}: ItemResourcesPanelProps) {
  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <div className="space-y-6">
          {latestNews && latestNewsId ? (
            <div className="border border-[#d4f1f1] bg-[linear-gradient(180deg,#fbffff,#f1fbfb)] p-5">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#5f99a0]">
                Latest News
              </p>
              <Link
                href={`/news-detail/${encodeURIComponent(latestNewsId)}`}
                className="mt-3 block text-base font-semibold leading-6 text-slate-900 transition hover:text-[#007c83]"
              >
                {resolveEntityTitle(latestNews, "Latest news")}
              </Link>
              <div className="mt-3 space-y-1 text-sm leading-6 text-[#3d7177]">
                {latestNewsUpdated ? <p>{latestNewsUpdated}</p> : null}
                {latestNewsPrice ? <p>{latestNewsPrice}</p> : null}
              </div>
              <AppButtonLink
                href={buildItemPath(entityId, "news")}
                type="primary"
                className="!mt-4 !border-[#00b3b3] !bg-[#00b3b3] !px-4 !py-3 !text-sm !font-semibold !text-white !shadow-none hover:!border-[#00989b] hover:!bg-[#00989b]"
              >
                More Related News...
              </AppButtonLink>
            </div>
          ) : null}

          {resources.length > 0 ? (
            <div className="border border-[#d4f1f1] bg-[linear-gradient(180deg,#fbffff,#f1fbfb)] p-5">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#5f99a0]">
                Useful Links
              </p>
              <div className="mt-3 space-y-3 text-sm leading-6">
                {resources.map((resource) => (
                  <a
                    key={resource.link}
                    href={resource.link}
                    target="_blank"
                    rel="noreferrer"
                    className="block text-[#007f88] underline decoration-[#7cd7d5] underline-offset-4 transition hover:text-[#00a3a8]"
                  >
                    {resource.title}
                  </a>
                ))}
              </div>
            </div>
          ) : null}

          {!latestNews && resources.length === 0 ? (
            <div className="border border-dashed border-[#cde8e6] bg-[#f7fcfc] px-5 py-10 text-sm leading-6 text-slate-500">
              No additional resources are attached to this item yet.
            </div>
          ) : null}
        </div>

        <div className="border border-[#d4f1f1] bg-[linear-gradient(180deg,#fdffff,#f2fbfb)] p-5">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#5f99a0]">
            Real-time eBay Listing
          </p>
          {ebayCards.length > 0 ? (
            <div className="mt-4 grid grid-cols-2 gap-4 xl:grid-cols-3">
              {ebayCards.map((item, index) => {
                const image = readRecommendationImage(item);
                const titleText =
                  typeof item.title === "string"
                    ? item.title
                    : resolveEntityTitle(item, `Listing ${index + 1}`);
                const href =
                  typeof item.itemWebUrl === "string" ? item.itemWebUrl : null;
                const priceLabel = readRecommendationPriceLabel(item);

                return (
                  <a
                    key={href ?? `${titleText}-${index}`}
                    href={href ?? "#"}
                    target="_blank"
                    rel="noreferrer"
                    className="border border-[#d7e8e8] bg-white text-center transition hover:border-[#b1e7e7] hover:bg-[#fbffff]"
                    title={titleText}
                  >
                    <div className="relative aspect-square overflow-hidden border-b border-[#d7e8e8] bg-slate-50">
                      {image ? (
                        <Image
                          src={image}
                          alt={titleText}
                          fill
                          sizes="(max-width: 640px) 50vw, 280px"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-xs uppercase tracking-[0.18em] text-slate-400">
                          No image
                        </div>
                      )}
                    </div>
                    {priceLabel ? (
                      <p className="px-3 py-2 text-[0.95rem] font-medium text-slate-900">
                        {priceLabel}
                      </p>
                    ) : null}
                  </a>
                );
              })}
            </div>
          ) : (
            <div className="mt-4 border border-dashed border-[#cde8e6] bg-[#f7fcfc] px-4 py-8 text-sm leading-6 text-slate-500">
              Similar listings are not available right now.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function ItemNewsPanel({
  entityId,
  newsList,
  currentNewsPage,
}: ItemNewsPanelProps) {
  const items = newsList?.items ?? [];
  const sort = newsList?.sort ?? "created_at";
  const includeCrawled = newsList?.includeCrawled ?? false;
  const totalCount = newsList?.totalCount ?? null;
  const sortOptions = [
    { label: "Newest First", value: "created_at" },
    { label: "Most Popular", value: "popular" },
  ].map((option) => ({
    label: option.label,
    href: buildItemPath(entityId, "news", 1, option.value, includeCrawled),
    active: option.value === sort,
  }));
  const pageSize = 10;
  const totalPages =
    totalCount && totalCount > 0 ? Math.max(Math.ceil(totalCount / pageSize), 1) : null;
  const previousHref =
    currentNewsPage > 1
      ? buildItemPath(entityId, "news", currentNewsPage - 1, sort, includeCrawled)
      : null;
  const nextHref =
    totalPages !== null
      ? currentNewsPage < totalPages
        ? buildItemPath(entityId, "news", currentNewsPage + 1, sort, includeCrawled)
        : null
      : items.length === pageSize
        ? buildItemPath(entityId, "news", currentNewsPage + 1, sort, includeCrawled)
        : null;

  return (
    <div className="space-y-6">
      <NewsListControls
        sortOptions={sortOptions}
        groupLabel="Sort"
        updatesLabel="Auto posted"
        onLabel="Shown"
        offLabel="Hidden"
        toggleHref={buildItemPath(entityId, "news", 1, sort, !includeCrawled)}
        includeCrawled={includeCrawled}
      />

      {items.length === 0 ? (
        <div className="rounded-[1.5rem] border border-dashed border-[#b8dddd] bg-[#f6fbfb] px-6 py-12 text-center text-sm leading-7 text-slate-600">
          No related news is available for this item right now.
        </div>
      ) : (
        <div className="divide-y divide-slate-100">
          {items.map((item, index) => {
            const id = resolveEntityId(item, `news-${index + 1}`);
            const site = readNestedEntity(item, "Site");
            const siteId = site ? resolveEntityId(site, "") : "";
            const image =
              Array.isArray(item.media) && typeof item.media[0] === "string"
                ? item.media[0]
                : null;
            const title = typeof item.title === "string" ? item.title : "News";
            const siteName = site ? resolveEntityTitle(site, "Site") : null;
            const created = formatRelativeDate(
              typeof item.created_at === "string" ? item.created_at : null,
            );
            const averageRating = readAverageRating(item);
            const ratingCount = readRatingCount(item);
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
                      fill
                      sizes="112px"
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
                    {ratingCount !== null ? (
                      <MouseRatingDisplay
                        value={averageRating}
                        count={ratingCount}
                        simple
                        className="text-[0.8125rem]"
                      />
                    ) : null}
                    {popularity ? <span>{popularity}</span> : null}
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
