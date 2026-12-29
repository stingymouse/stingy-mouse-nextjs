"use client";

import {
  NewsFeedItem,
  mapNewsRecordToFeedProps,
} from "@/components/page/news/news-feed-item";
import type { NewsListViewMode } from "@/components/page/news/news-list-controls";
import { NewsPriceLowBadges } from "@/components/page/news/news-price-low-badges";
import { OccupationTags, useUserTypeNames } from "@/components/page/shared/occupation-tags";
import { useAuthOrGuest } from "@/components/providers/auth-provider";
import { getAppMessages } from "@/i18n/get-app-messages";
import { getNewsDetailMessages } from "@/i18n/get-news-detail-messages";
import { getIntlLocale, type SupportedLocale } from "@/i18n/locale";
import type { EntityRecord } from "@/lib/stingy-mouse-api";

type NewsFeedCollectionColumns = "wide" | "panel";

type NewsFeedCollectionProps = {
  items: EntityRecord[];
  layout: NewsListViewMode;
  locale: SupportedLocale;
  columns?: NewsFeedCollectionColumns;
  hideSite?: boolean;
  hideViews?: boolean;
};

export function formatNewsLocalizedPrice(value: unknown, locale: SupportedLocale) {
  const numeric =
    typeof value === "number"
      ? value
      : typeof value === "string" && value.trim()
        ? Number(value)
        : Number.NaN;
  if (!Number.isFinite(numeric)) {
    return null;
  }

  return new Intl.NumberFormat(getIntlLocale(locale), {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: numeric % 1 === 0 ? 0 : 2,
  }).format(numeric);
}

export function formatNewsLocalizedRelativeDate(
  value: string | null,
  locale: SupportedLocale,
) {
  if (!value) {
    return null;
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return null;
  }

  const diffDays = Math.round((date.getTime() - Date.now()) / 86_400_000);
  const absDays = Math.abs(diffDays);
  const formatter = new Intl.RelativeTimeFormat(getIntlLocale(locale), { numeric: "auto" });

  if (absDays >= 365) return formatter.format(Math.round(diffDays / 365), "year");
  if (absDays >= 30) return formatter.format(Math.round(diffDays / 30), "month");
  if (absDays >= 7) return formatter.format(Math.round(diffDays / 7), "week");
  return formatter.format(diffDays, "day");
}

const GRID_CLASS_BY_COLUMNS: Record<NewsFeedCollectionColumns, string> = {
  wide: "grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6",
  panel: "grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4",
};

export function NewsFeedCollection({
  items,
  layout,
  locale,
  columns = "wide",
  hideSite = false,
  hideViews = false,
}: NewsFeedCollectionProps) {
  const searchMessages = getAppMessages(locale).search;
  const newsDetailMessages = getNewsDetailMessages(locale);
  const auth = useAuthOrGuest();
  const viewerType =
    typeof auth.profile?.type === "string" ? auth.profile.type : null;
  const userTypeNames = useUserTypeNames(
    items.some(
      (item) =>
        Array.isArray(item.buying_condition) &&
        item.buying_condition.length > 0,
    ),
  );

  return (
    <div
      data-news-layout={layout}
      className={layout === "grid" ? GRID_CLASS_BY_COLUMNS[columns] : "space-y-2"}
    >
      {items.map((item, index) => {
        const feedProps = mapNewsRecordToFeedProps(item, {
          fallbackId: `news-${index + 1}`,
          noImageLabel: searchMessages.noImage,
          viewsSuffix: searchMessages.views,
          shippingPrefix: searchMessages.shipping,
          expiredLabel: newsDetailMessages.conditions.expired.label,
          ymmvLabel: newsDetailMessages.conditions.ymmv.label,
          discussionLabel: newsDetailMessages.page.discussionBadge,
          formatPriceFn: (val) => formatNewsLocalizedPrice(val, locale),
          formatDateFn: (val) => formatNewsLocalizedRelativeDate(val, locale),
          bulkQuantityFormatter: newsDetailMessages.page.buyQuantityHint,
        });

        return (
          <NewsFeedItem
            key={feedProps.id}
            {...feedProps}
            siteName={hideSite ? null : feedProps.siteName}
            siteId={hideSite ? "" : feedProps.siteId}
            popularityLabel={hideViews ? null : feedProps.popularityLabel}
            layout={layout}
            priceLowBadges={
              <NewsPriceLowBadges
                tags={item.price_low_tags}
                labels={newsDetailMessages.page.priceLowTags}
                singleLine={layout === "grid"}
              />
            }
          >
            <OccupationTags
              conditions={item.buying_condition}
              viewerType={viewerType}
              names={userTypeNames}
              locale={locale}
              className={
                layout === "grid"
                  ? "inline-flex shrink-0 flex-nowrap items-center gap-1"
                  : "flex flex-wrap gap-1.5 pt-0.5"
              }
            />
          </NewsFeedItem>
        );
      })}
    </div>
  );
}
