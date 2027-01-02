"use client";

import { StarOutlined } from "@ant-design/icons";
import { App as AntdApp, Button } from "antd";
import Link from "next/link";
import * as React from "react";

import { AppEmpty } from "@/components/page/shared/app-empty";
import { EntityImage } from "@/components/page/shared/entity-image";
import { formatDate } from "@/components/page/shared/watchlist-format";
import {
  computeDealPriceRange,
  paginateSlice,
  toWatchDealRow,
  useRecentNewsRows,
  useWatchlistRows,
  type WatchDealRow,
} from "@/components/page/user/use-watchlist-data";
import {
  WatchlistDealKpiStrip,
  WatchlistDealsTableCard,
  WatchlistMasterDetailLayout,
  WatchlistSignIn,
} from "@/components/page/user/watchlist-page-parts";
import { useAuth } from "@/components/providers/auth-provider";
import { useLocale } from "@/components/providers/locale-provider";
import { getCommonMessages } from "@/i18n/get-common-messages";
import { getEntityDetailMessages } from "@/i18n/get-entity-detail-messages";
import { getNewsDetailMessages } from "@/i18n/get-news-detail-messages";
import {
  fetchBackendWithAuth,
  getBackendErrorMessage,
} from "@/lib/auth-backend-client";
import {
  getBrandRecentNews,
  resolveEntityImage,
  type EntityRecord,
} from "@/lib/stingy-mouse-api";

type BrandWatchRow = {
  pkey: string;
  name?: string | null;
  image?: unknown;
};

const WATCH_BRAND_ENDPOINT = "/user-watch/watch-brand";
const WATCH_BRAND_REQUEST_BODY = {
  offset: 0,
  num: 100,
  orderField: "updated_at",
  orderBy: "desc",
};
const ITEMS_PER_PAGE = 15;

async function loadBrandNews(brandId: string): Promise<WatchDealRow[]> {
  const records = await getBrandRecentNews(brandId);
  return records
    .map(toWatchDealRow)
    .filter((row): row is WatchDealRow => row !== null);
}

function selectFirstWatchedBrand(rows: BrandWatchRow[]): string | null {
  return rows.find((row) => row.pkey)?.pkey ?? null;
}

export function UserBrandWatchlistPageClient({
  embedded = false,
}: {
  embedded?: boolean;
} = {}) {
  const auth = useAuth();
  const { message } = AntdApp.useApp();
  const { locale } = useLocale();
  const common = getCommonMessages(locale);
  const newsDetailMessages = getNewsDetailMessages(locale);
  const messages = common.brandWatch;
  const watchlistMessages = common.watchlistPage;
  const settingsMessages = common.settings;
  const removeBookmarkLabel =
    getEntityDetailMessages(locale).socialActions.tooltipBookmark(true);
  const buyQuantityHint = newsDetailMessages.page.buyQuantityHint;

  const { rows, loadError, selectedPkey, setSelectedPkey, reload } =
    useWatchlistRows<BrandWatchRow>(
      WATCH_BRAND_ENDPOINT,
      selectFirstWatchedBrand,
      WATCH_BRAND_REQUEST_BODY,
    );

  const [listPage, setListPage] = React.useState(1);
  const [removingId, setRemovingId] = React.useState<string | null>(null);
  const [newsPageState, setNewsPageState] = React.useState<{
    brandId: string | null;
    page: number;
  }>({ brandId: null, page: 1 });

  const selectedRow = React.useMemo(
    () => rows?.find((row) => row.pkey === selectedPkey) ?? null,
    [rows, selectedPkey],
  );
  const selectedBrandId = selectedRow?.pkey ?? null;

  const news = useRecentNewsRows(selectedBrandId, loadBrandNews);

  const { safePage: safeListPage, paginated: paginatedRows } = paginateSlice(
    rows,
    listPage,
    ITEMS_PER_PAGE,
  );
  const rawNewsPage =
    newsPageState.brandId === selectedBrandId ? newsPageState.page : 1;
  const { safePage: safeNewsPage, paginated: paginatedNews } = paginateSlice(
    news,
    rawNewsPage,
    ITEMS_PER_PAGE,
  );

  const priceRange = computeDealPriceRange(news);

  if (!auth.profile) {
    return (
      <WatchlistSignIn
        dataComponent="UserBrandWatchlistPage"
        prompt={messages.signInPrompt}
        openLogin={common.header.openLogin}
      />
    );
  }

  const latestNews = news && news.length > 0 ? news[0] : null;
  const selectedBrandName = selectedRow?.name?.trim() || selectedBrandId || "—";
  const selectedBrandImage = selectedRow
    ? resolveEntityImage(selectedRow as unknown as EntityRecord)
    : null;

  async function handleRemoveBookmark(brandId: string) {
    setRemovingId(brandId);
    try {
      await fetchBackendWithAuth("/user-watch/watch", {
        method: "PUT",
        body: JSON.stringify({
          id: brandId,
          type: "brand",
          enabled: false,
        }),
      });
      await auth.refreshProfile().catch(() => undefined);
      message.success(settingsMessages.watchList.unwatchSuccess);
      reload();
    } catch (error) {
      console.error(error);
      message.error(
        getBackendErrorMessage(error, settingsMessages.watchList.unwatchError),
      );
    } finally {
      setRemovingId(null);
    }
  }

  return (
    <WatchlistMasterDetailLayout
      dataComponent="UserBrandWatchlistPage"
      title={messages.title}
      embedded={embedded}
      showAlertBadges={false}
      loadError={loadError}
      loadErrorText={messages.loadError}
      emptyText={messages.empty}
      rows={rows}
      paginatedRows={paginatedRows}
      selectedPkey={selectedPkey}
      onSelectRow={setSelectedPkey}
      getRowTitle={(row) => row.name?.trim() || row.pkey}
      getRowImage={(row) =>
        resolveEntityImage(row as unknown as EntityRecord)
      }
      rowImageFallback={
        <StarOutlined
          aria-hidden="true"
          className="text-sm text-[var(--sm-text-muted)]"
        />
      }
      pageSize={ITEMS_PER_PAGE}
      currentPage={safeListPage}
      onPageChange={setListPage}
    >
      {selectedRow && selectedBrandId ? (
        <>
          <div className="sm-card overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--sm-border-subtle)] px-5 py-4">
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-[var(--sm-radius-sm)] border border-[var(--sm-border)] bg-[var(--sm-surface)] p-1">
                  <EntityImage
                    src={selectedBrandImage}
                    alt={selectedBrandName}
                    width={44}
                    height={44}
                    className="h-full w-full object-contain"
                    unoptimized
                    fallback={
                      <StarOutlined
                        aria-hidden="true"
                        className="text-base text-[var(--sm-text-muted)]"
                      />
                    }
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <Link
                    href={`/brand-detail/${encodeURIComponent(selectedBrandId)}`}
                    className="block truncate text-lg font-semibold text-[var(--sm-text)] hover:text-[var(--sm-link)] hover:underline"
                  >
                    {selectedBrandName}
                  </Link>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[var(--sm-text-muted)]">
                    <span className="rounded-full border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] px-2 py-0.5 text-[11px] font-medium text-[var(--sm-text-secondary)]">
                      {messages.bookmarkedLabel}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex shrink-0 flex-wrap items-center gap-2">
                <Button
                  size="small"
                  danger
                  loading={removingId === selectedBrandId}
                  onClick={() => void handleRemoveBookmark(selectedBrandId)}
                >
                  {removeBookmarkLabel}
                </Button>
              </div>
            </div>

            {news === null ? (
              <div className="p-5" aria-busy="true">
                <div className="h-16 animate-pulse rounded-[var(--sm-radius-md)] bg-[var(--sm-surface-subtle)]" />
              </div>
            ) : news.length > 0 && priceRange ? (
              <WatchlistDealKpiStrip
                latestNews={latestNews}
                priceRange={priceRange}
                totalDeals={news.length}
                dealsSubtitle={
                  latestNews ? formatDate(latestNews.created_at, locale) : null
                }
                latestPriceLabel={watchlistMessages.latestPrice}
                latestUpdateLabel={messages.latestUpdate}
                minPriceLabel={watchlistMessages.minPrice}
                maxPriceLabel={watchlistMessages.maxPrice}
                trackedDealsLabel={watchlistMessages.trackedDeals}
              />
            ) : (
              <div className="px-5 py-8">
                <AppEmpty description={messages.noNews} />
              </div>
            )}
          </div>

          {paginatedNews && paginatedNews.length > 0 ? (
            <WatchlistDealsTableCard
              heading={messages.newsHeading}
              totalCount={news?.length ?? 0}
              rows={paginatedNews}
              colDeal={messages.colDeal}
              colSite={messages.colSite}
              colPrice={messages.colPrice}
              colPosted={messages.colPosted}
              locale={locale}
              buyQuantityHint={buyQuantityHint}
              pageSize={ITEMS_PER_PAGE}
              currentPage={safeNewsPage}
              onPageChange={(page) =>
                setNewsPageState({
                  brandId: selectedBrandId,
                  page,
                })
              }
            />
          ) : null}
        </>
      ) : null}
    </WatchlistMasterDetailLayout>
  );
}
