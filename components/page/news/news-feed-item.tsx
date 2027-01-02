import type { ReactNode } from "react";
import Link from "next/link";

import { RelatedNewsThumbnail } from "@/components/page/news/related-news-thumbnail";
import { AppButtonLink } from "@/components/page/shared/app-button-link";
import {
  formatPrice as formatDefaultPrice,
  formatRelativeDate as formatDefaultRelativeDate,
} from "@/components/page/shared/entity-detail-format";
import { MouseRatingDisplay } from "@/components/page/shared/mouse-rating-display";
import {
  type EntityRecord,
  resolveEntityId,
} from "@/lib/stingy-mouse-api";

export type NewsFeedItemProps = {
  id: string;
  title: string;
  image: string | null;
  noImageLabel?: string;
  createdLabel?: string | null;
  siteName?: string | null;
  siteId?: string;
  itemName?: string | null;
  itemId?: string;
  averageRating?: number | null;
  ratingCount?: number | null;
  popularityLabel?: string | null;
  price?: string | null;
  priceLowBadges?: ReactNode;
  formalPrice?: string | null;
  savingsPercent?: number | null;
  shippingLabel?: string | null;
  bulkQuantityLabel?: string | null;
  expired?: boolean;
  expiredLabel?: string;
  ymmv?: boolean;
  ymmvLabel?: string;
  isDiscussion?: boolean;
  discussionLabel?: string;
  layout?: "list" | "grid";
  children?: ReactNode;
};

export function NewsFeedItem({
  id,
  title,
  image,
  noImageLabel,
  createdLabel,
  siteName,
  siteId,
  itemName,
  itemId,
  averageRating = null,
  ratingCount = null,
  popularityLabel,
  price,
  priceLowBadges,
  formalPrice,
  savingsPercent,
  shippingLabel,
  bulkQuantityLabel,
  expired = false,
  expiredLabel = "Expired",
  ymmv = false,
  ymmvLabel = "YMMV",
  isDiscussion = false,
  discussionLabel = "Discussion",
  layout = "list",
  children,
}: NewsFeedItemProps) {
  const hasBadges =
    isDiscussion ||
    expired ||
    ymmv ||
    (typeof savingsPercent === "number" && savingsPercent > 0);
  const hasPricing = Boolean(
    price || formalPrice || shippingLabel || bulkQuantityLabel,
  );
  const isGrid = layout === "grid";

  const badgesContent = hasBadges ? (
    <div className="flex flex-wrap items-center gap-1.5">
      {isDiscussion ? (
        <span className="inline-flex items-center rounded-[var(--sm-radius-pill)] bg-[var(--sm-surface-tint)] px-2 py-0.5 text-[11px] font-semibold text-[var(--sm-link)] ring-1 ring-inset ring-[var(--sm-border-strong)]">
          {discussionLabel}
        </span>
      ) : null}
      {typeof savingsPercent === "number" && savingsPercent > 0 ? (
        <span className="inline-flex items-center rounded-[var(--sm-radius-pill)] bg-[var(--sm-surface-tint)] px-2 py-0.5 text-[11px] font-bold tracking-[0.04em] text-[var(--sm-accent-emerald)]">
          -{savingsPercent}%
        </span>
      ) : null}
      {ymmv ? (
        <span className="inline-flex items-center rounded-[var(--sm-radius-pill)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] px-2 py-0.5 text-[11px] font-semibold text-[var(--sm-accent-amber)]">
          {ymmvLabel}
        </span>
      ) : null}
      {expired ? (
        <span className="inline-flex items-center rounded-[var(--sm-radius-pill)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] px-2 py-0.5 text-[11px] font-semibold text-[var(--sm-accent-coral)]">
          {expiredLabel}
        </span>
      ) : null}
    </div>
  ) : null;

  const metadataContent = (
    <div
      className={
        isGrid
          ? "mt-auto flex flex-wrap items-center gap-x-2 gap-y-1 pt-1 text-xs text-[var(--sm-text-muted)]"
          : "flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[var(--sm-text-muted)]"
      }
    >
      {createdLabel ? <span>{createdLabel}</span> : null}

      {siteName ? (
        siteId ? (
          <Link
            href={`/site-detail/${encodeURIComponent(siteId)}`}
            className="relative z-20 inline-flex items-center rounded-[var(--sm-radius-sm)] bg-[var(--sm-surface-subtle)] px-2 py-0.5 font-semibold text-[var(--sm-link)] ring-1 ring-inset ring-[var(--sm-border-subtle)] transition hover:bg-[var(--sm-surface-tint)] hover:underline"
          >
            {siteName}
          </Link>
        ) : (
          <span className="inline-flex items-center rounded-[var(--sm-radius-sm)] bg-[var(--sm-surface-subtle)] px-2 py-0.5 font-medium text-[var(--sm-text-secondary)]">
            {siteName}
          </span>
        )
      ) : null}

      {itemName ? (
        itemId ? (
          <Link
            href={`/item-detail/${encodeURIComponent(itemId)}`}
            className="relative z-20 font-medium text-[var(--sm-link)] transition hover:underline"
          >
            {itemName}
          </Link>
        ) : (
          <span className="font-medium text-[var(--sm-text-secondary)]">
            {itemName}
          </span>
        )
      ) : null}

      {price ? priceLowBadges : null}

      {ratingCount !== null ? (
        <MouseRatingDisplay
          value={averageRating}
          count={ratingCount}
          simple
          className="text-xs"
        />
      ) : popularityLabel ? (
        <span className="sm-numeral font-medium text-[var(--sm-text-muted)]">
          {popularityLabel}
        </span>
      ) : null}
    </div>
  );

  if (isGrid) {
    const showPricePills =
      isDiscussion ||
      (typeof savingsPercent === "number" && savingsPercent > 0);
    const hasGridPriceRow = Boolean(price || formalPrice || showPricePills);
    const hasGridTagsRow = Boolean(ymmv || (price && priceLowBadges) || children);

    return (
      <article
        className={[
          "group relative flex h-full flex-col overflow-hidden rounded-[var(--sm-radius-md)] border transition duration-200 hover:-translate-y-0.5 hover:border-[var(--sm-border-strong)] hover:shadow-[var(--sm-shadow-hover)]",
          expired
            ? "border-dashed border-[var(--sm-border-strong)] bg-slate-200/75 opacity-80 shadow-none dark:bg-slate-900/85"
            : "border-[var(--sm-border)] bg-[var(--sm-surface)] shadow-[var(--sm-shadow-card)]",
        ].join(" ")}
      >
        <Link
          href={`/news-detail/${encodeURIComponent(id)}`}
          aria-label={`Open ${title}`}
          title={expired ? expiredLabel : title}
          className="absolute inset-0 z-10 rounded-[var(--sm-radius-md)]"
        />

        {expired ? (
          <span
            role="tooltip"
            className="pointer-events-none absolute top-2 right-2 z-30 rounded-[var(--sm-radius-sm)] bg-[#0b2b30] px-2 py-0.5 text-[11px] font-semibold text-[#f0fdfa] opacity-0 shadow-md transition-opacity duration-150 group-hover:opacity-100 group-focus-within:opacity-100"
          >
            {expiredLabel}
          </span>
        ) : null}

        <div className={expired ? "px-2 pt-2 opacity-70 grayscale-[60%]" : "px-2 pt-2"}>
          <RelatedNewsThumbnail
            src={image}
            alt={title}
            noImageLabel={noImageLabel}
            variant="grid"
          />
        </div>

        <div className="relative flex flex-1 flex-col gap-1 p-2">
          <h2
            className={[
              "text-[12px] font-semibold leading-[1.3] transition",
              expired
                ? "line-through text-[var(--sm-text-muted)]"
                : "text-[var(--sm-text)] group-hover:text-[var(--sm-link)]",
            ].join(" ")}
          >
            <span
              className="block overflow-hidden break-words"
              style={{
                display: "-webkit-box",
                WebkitBoxOrient: "vertical",
                WebkitLineClamp: 3,
              }}
            >
              {title}
            </span>
          </h2>

          <div className="mt-auto flex flex-col gap-1 pt-1">
            {hasGridTagsRow ? (
              <div
                data-grid-tags-row="true"
                className="flex flex-nowrap items-center justify-end gap-1 overflow-x-auto pl-1 empty:hidden [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
              >
                {ymmv ? (
                  <span className="inline-flex shrink-0 items-center rounded-[var(--sm-radius-pill)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--sm-accent-amber)]">
                    {ymmvLabel}
                  </span>
                ) : null}
                {price ? priceLowBadges : null}
                {children}
              </div>
            ) : null}

            {hasGridPriceRow ? (
              <div
                data-grid-price-row="true"
                className="sm-numeral flex flex-wrap items-center justify-end gap-x-1.5 gap-y-0.5"
              >
                {price ? (
                  <span className="text-[15px] font-bold tracking-[-0.02em] text-[var(--sm-text)]">
                    {price}
                  </span>
                ) : null}
                {formalPrice ? (
                  <span className="text-xs text-[var(--sm-text-muted)] line-through">
                    {formalPrice}
                  </span>
                ) : null}
                {isDiscussion ? (
                  <span className="inline-flex items-center rounded-[var(--sm-radius-pill)] bg-[var(--sm-surface-tint)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--sm-link)] ring-1 ring-inset ring-[var(--sm-border-strong)]">
                    {discussionLabel}
                  </span>
                ) : null}
                {typeof savingsPercent === "number" && savingsPercent > 0 ? (
                  <span className="inline-flex items-center rounded-[var(--sm-radius-pill)] bg-[var(--sm-surface-tint)] px-1.5 py-0.5 text-[10px] font-bold tracking-[0.04em] text-[var(--sm-accent-emerald)]">
                    -{savingsPercent}%
                  </span>
                ) : null}
              </div>
            ) : null}

            {siteName || createdLabel ? (
              <div className="flex items-center justify-between gap-2 pt-0.5 text-[11px] text-[var(--sm-text-muted)]">
                <div className="min-w-0 truncate">
                  {siteName ? (
                    siteId ? (
                      <Link
                        href={`/site-detail/${encodeURIComponent(siteId)}`}
                        className="relative z-20 inline-flex max-w-full items-center truncate rounded-[var(--sm-radius-sm)] bg-[var(--sm-surface-subtle)] px-1.5 py-0.5 font-semibold text-[var(--sm-link)] ring-1 ring-inset ring-[var(--sm-border-subtle)] transition hover:bg-[var(--sm-surface-tint)] hover:underline"
                      >
                        <span className="truncate">{siteName}</span>
                      </Link>
                    ) : (
                      <span className="inline-flex max-w-full items-center truncate rounded-[var(--sm-radius-sm)] bg-[var(--sm-surface-subtle)] px-1.5 py-0.5 font-medium text-[var(--sm-text-secondary)]">
                        <span className="truncate">{siteName}</span>
                      </span>
                    )
                  ) : null}
                </div>

                {createdLabel ? (
                  <div className="shrink-0">
                    <span>{createdLabel}</span>
                  </div>
                ) : null}
              </div>
            ) : null}
          </div>
        </div>
      </article>
    );
  }

  return (
    <article
      className={[
        "group relative grid gap-3 rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface)] px-3 py-2.5 transition duration-200 hover:border-[var(--sm-border-strong)] hover:bg-[var(--sm-surface-subtle)] hover:shadow-xs sm:grid-cols-[5.5rem_minmax(0,1fr)] sm:items-center lg:grid-cols-[5.5rem_minmax(0,1fr)_auto]",
        expired ? "opacity-80" : "",
      ].join(" ")}
    >
      <Link
        href={`/news-detail/${encodeURIComponent(id)}`}
        aria-label={`Open ${title}`}
        title={title}
        className="absolute inset-0 z-10 rounded-[var(--sm-radius-md)]"
      />

      <RelatedNewsThumbnail src={image} alt={title} noImageLabel={noImageLabel} />

      <div className="relative min-w-0 space-y-1">
        {badgesContent}

        <h2 className="text-sm font-semibold leading-snug text-[var(--sm-text)] transition group-hover:text-[var(--sm-link)]">
          <span
            className="block overflow-hidden break-words"
            style={{
              display: "-webkit-box",
              WebkitBoxOrient: "vertical",
              WebkitLineClamp: 2,
            }}
          >
            {title}
          </span>
        </h2>

        {metadataContent}

        {children}
      </div>

      {hasPricing ? (
        <div className="sm-numeral relative flex flex-row flex-wrap items-baseline justify-between gap-x-2.5 gap-y-0.5 border-t border-[var(--sm-border-subtle)] pt-2 sm:col-span-2 lg:col-span-1 lg:min-w-[7.5rem] lg:flex-col lg:items-end lg:justify-center lg:border-t-0 lg:border-l lg:border-[var(--sm-border-subtle)] lg:pl-3 lg:pt-0">
          <div className="flex min-w-0 flex-wrap items-baseline gap-1.5 lg:flex-col lg:items-end lg:gap-0">
            {price ? (
              <span className="text-base font-bold tracking-[-0.02em] text-[var(--sm-text)]">
                {price}
              </span>
            ) : null}
            {formalPrice ? (
              <span className="text-xs text-[var(--sm-text-muted)] line-through">
                {formalPrice}
              </span>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-1.5 lg:flex-col lg:items-end lg:gap-0.5">
            {shippingLabel ? (
              <span className="text-[11px] text-[var(--sm-text-muted)]">
                {shippingLabel}
              </span>
            ) : null}
            {bulkQuantityLabel ? (
              <span className="rounded-[var(--sm-radius-sm)] bg-[var(--sm-surface-subtle)] px-1.5 py-0.5 text-[11px] font-medium text-[var(--sm-text-secondary)]">
                {bulkQuantityLabel}
              </span>
            ) : null}
          </div>
        </div>
      ) : null}
    </article>
  );
}

type NewsFeedPaginationProps = {
  currentPage: number;
  totalPages: number | null;
  previousHref: string | null;
  nextHref: string | null;
};

export function NewsFeedPagination({
  currentPage,
  totalPages,
  previousHref,
  nextHref,
}: NewsFeedPaginationProps) {
  return (
    <div className="flex flex-col gap-4 border-t border-[var(--sm-border-subtle)] pt-5 sm:flex-row sm:items-center sm:justify-between">
      <p className="sm-numeral text-sm font-medium text-[var(--sm-text-muted)]">
        Page {currentPage}
        {totalPages !== null ? ` of ${totalPages}` : ""}
      </p>
      <div className="flex items-center gap-2.5">
        {previousHref ? (
          <AppButtonLink href={previousHref}>Previous</AppButtonLink>
        ) : null}
        {nextHref ? (
          <AppButtonLink href={nextHref} type="primary">
            Next
          </AppButtonLink>
        ) : null}
      </div>
    </div>
  );
}

export function computeSavingsPercent(
  price: unknown,
  formalPrice: unknown,
): number | null {
  const numericPrice = typeof price === "number" ? price : Number(price);
  const numericFormal =
    typeof formalPrice === "number" ? formalPrice : Number(formalPrice);

  if (
    !Number.isFinite(numericPrice) ||
    !Number.isFinite(numericFormal) ||
    numericFormal <= 0 ||
    numericPrice < 0 ||
    numericPrice >= numericFormal
  ) {
    return null;
  }

  const pct = Math.round(((numericFormal - numericPrice) / numericFormal) * 100);
  return pct >= 5 ? pct : null;
}

function readNestedRecordName(value: unknown): string | null {
  if (typeof value === "object" && value && "name" in value && typeof value.name === "string") {
    const trimmed = value.name.trim();
    return trimmed || null;
  }
  return null;
}

function readNewsRatingStats(entity: EntityRecord) {
  if (typeof entity.rating !== "object" || !entity.rating) {
    return { averageRating: null, ratingCount: null };
  }
  const ratingObj = entity.rating as Record<string, unknown>;
  const avgObj =
    typeof ratingObj._avg === "object" && ratingObj._avg
      ? (ratingObj._avg as Record<string, unknown>)
      : null;
  const averageRating =
    avgObj && typeof avgObj.rating === "number" ? avgObj.rating / 2 : null;
  const ratingCount =
    typeof ratingObj._count === "number" ? ratingObj._count : null;
  return { averageRating, ratingCount };
}

export type MapNewsRecordOptions = {
  fallbackId?: string;
  includeItem?: boolean;
  noImageLabel?: string;
  viewsSuffix?: string;
  shippingPrefix?: string;
  expiredLabel?: string;
  ymmvLabel?: string;
  discussionLabel?: string;
  formatPriceFn?: (value: unknown) => string | null;
  formatDateFn?: (value: string | null) => string | null;
  bulkQuantityFormatter?: (qty: number) => string;
};

export function mapNewsRecordToFeedProps(
  item: EntityRecord,
  options: MapNewsRecordOptions = {},
): Omit<NewsFeedItemProps, "children"> {
  const {
    fallbackId = "",
    includeItem = true,
    noImageLabel,
    viewsSuffix = "views",
    shippingPrefix = "Shipping",
    expiredLabel,
    ymmvLabel,
    discussionLabel,
    formatPriceFn = formatDefaultPrice,
    formatDateFn = formatDefaultRelativeDate,
    bulkQuantityFormatter,
  } = options;

  const id = fallbackId ? resolveEntityId(item, fallbackId) : resolveEntityId(item);
  const site = typeof item.Site === "object" && item.Site ? (item.Site as EntityRecord) : null;
  const nestedItem =
    includeItem && typeof item.Item === "object" && item.Item
      ? (item.Item as EntityRecord)
      : null;
  const image =
    Array.isArray(item.media) && typeof item.media[0] === "string" ? item.media[0] : null;
  const title = typeof item.title === "string" ? item.title : "News";
  const { averageRating, ratingCount } = readNewsRatingStats(item);
  const popularityLabel =
    ratingCount === null &&
    (typeof item.count === "string" || typeof item.count === "number")
      ? `${item.count} ${viewsSuffix}`
      : null;
  const shipping = formatPriceFn(item.shipping);

  return {
    id,
    title,
    image,
    noImageLabel,
    createdLabel: formatDateFn(typeof item.created_at === "string" ? item.created_at : null),
    siteName: readNestedRecordName(site),
    siteId: site ? resolveEntityId(site, "") : "",
    itemName: includeItem ? readNestedRecordName(nestedItem) : null,
    itemId: nestedItem ? resolveEntityId(nestedItem, "") : "",
    averageRating,
    ratingCount,
    popularityLabel,
    price: formatPriceFn(item.price),
    formalPrice: formatPriceFn(item.formal_price),
    savingsPercent: computeSavingsPercent(item.price, item.formal_price),
    shippingLabel: shipping ? `${shippingPrefix} ${shipping}` : null,
    bulkQuantityLabel:
      bulkQuantityFormatter && item.bulk_deal && typeof item.bulk_quantity === "number"
        ? bulkQuantityFormatter(item.bulk_quantity)
        : null,
    expired: Boolean(item.expired),
    expiredLabel,
    ymmv: Boolean(item.YMMV),
    ymmvLabel,
    isDiscussion: Boolean(item.is_discussion),
    discussionLabel,
  };
}
