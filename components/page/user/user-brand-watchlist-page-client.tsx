"use client";

import { StarOutlined } from "@ant-design/icons";
import { App as AntdApp, Button, Pagination } from "antd";
import Link from "next/link";
import * as React from "react";

import { AppEmpty } from "@/components/page/shared/app-empty";
import { EntityImage } from "@/components/page/shared/entity-image";
import {
  effectivePrice,
  formatDate,
} from "@/components/page/shared/watchlist-format";
import {
  useRecentNewsRows,
  useWatchlistRows,
} from "@/components/page/user/use-watchlist-data";
import {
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

type BrandNewsRow = {
  pkey: string;
  title: string;
  price: number | null;
  shipping: number | null;
  incentive_amount: number | null;
  created_at: string | null;
  bulk_deal?: boolean | null;
  bulk_quantity?: number | null;
  Site?: { pkey?: string | null; name?: string | null } | null;
};

const WATCH_BRAND_ENDPOINT = "/user-watch/watch-brand";
const WATCH_BRAND_REQUEST_BODY = {
  offset: 0,
  num: 100,
  orderField: "updated_at",
  orderBy: "desc",
};
const ITEMS_PER_PAGE = 15;

function readRecordString(record: EntityRecord, key: string): string | null {
  const value = record[key];
  return typeof value === "string" && value.trim() ? value : null;
}

function readRecordNumber(record: EntityRecord, key: string): number | null {
  const value = record[key];
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function toBrandNewsRow(record: EntityRecord): BrandNewsRow | null {
  const pkey = readRecordString(record, "pkey");
  const title = readRecordString(record, "title");
  if (!pkey || !title) {
    return null;
  }
  const siteRecord =
    record.Site && typeof record.Site === "object"
      ? (record.Site as EntityRecord)
      : null;

  return {
    pkey,
    title,
    price: readRecordNumber(record, "price"),
    shipping: readRecordNumber(record, "shipping"),
    incentive_amount: readRecordNumber(record, "incentive_amount"),
    created_at: readRecordString(record, "created_at"),
    bulk_deal:
      typeof record.bulk_deal === "boolean" ? record.bulk_deal : null,
    bulk_quantity: readRecordNumber(record, "bulk_quantity"),
    Site: siteRecord
      ? {
          pkey: readRecordString(siteRecord, "pkey"),
          name: readRecordString(siteRecord, "name"),
        }
      : null,
  };
}

async function loadBrandNews(brandId: string): Promise<BrandNewsRow[]> {
  const records = await getBrandRecentNews(brandId);
  return records
    .map(toBrandNewsRow)
    .filter((row): row is BrandNewsRow => row !== null);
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

  const totalListPages = Math.max(
    1,
    Math.ceil((rows?.length ?? 0) / ITEMS_PER_PAGE),
  );
  const safeListPage = Math.min(listPage, totalListPages);
  const paginatedRows =
    rows === null
      ? null
      : rows.slice(
          (safeListPage - 1) * ITEMS_PER_PAGE,
          safeListPage * ITEMS_PER_PAGE,
        );

  const rawNewsPage =
    newsPageState.brandId === selectedBrandId ? newsPageState.page : 1;
  const totalNewsPages = Math.max(
    1,
    Math.ceil((news?.length ?? 0) / ITEMS_PER_PAGE),
  );
  const safeNewsPage = Math.min(rawNewsPage, totalNewsPages);
  const paginatedNews =
    news === null
      ? null
      : news.slice(
          (safeNewsPage - 1) * ITEMS_PER_PAGE,
          safeNewsPage * ITEMS_PER_PAGE,
        );

  let priceRange: { min: number; max: number } | null = null;
  if (news && news.length > 0) {
    let minVal = Infinity;
    let maxVal = -Infinity;
    for (const entry of news) {
      const val = Number(effectivePrice(entry).toFixed(2));
      if (val < minVal) minVal = val;
      if (val > maxVal) maxVal = val;
    }
    if (Number.isFinite(minVal) && Number.isFinite(maxVal)) {
      priceRange = { min: minVal, max: maxVal };
    }
  }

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
          {/* Card 1: Selected Brand Header & KPI Strip */}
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
              <div className="grid grid-cols-2 divide-y divide-[var(--sm-border-subtle)] bg-[var(--sm-surface-subtle)]/35 sm:grid-cols-4 sm:divide-x sm:divide-y-0">
                <div className="min-w-0 px-4 py-3">
                  <div className="text-[11px] font-medium uppercase tracking-wide text-[var(--sm-text-muted)]">
                    {watchlistMessages.latestPrice}
                  </div>
                  <div className="sm-numeral mt-0.5 text-lg font-semibold text-[var(--sm-text)]">
                    {latestNews
                      ? `$${effectivePrice(latestNews).toFixed(2)}`
                      : "—"}
                  </div>
                  {latestNews ? (
                    <Link
                      href={`/news-detail/${encodeURIComponent(latestNews.pkey)}`}
                      className="mt-0.5 block truncate text-[11px] text-[var(--sm-link)] hover:underline"
                    >
                      {messages.latestUpdate}: {latestNews.title}
                    </Link>
                  ) : null}
                </div>

                <div className="px-4 py-3">
                  <div className="text-[11px] font-medium uppercase tracking-wide text-[var(--sm-text-muted)]">
                    {watchlistMessages.minPrice}
                  </div>
                  <div className="sm-numeral mt-0.5 text-lg font-semibold text-emerald-700 dark:text-emerald-300">
                    ${priceRange.min.toFixed(2)}
                  </div>
                </div>

                <div className="px-4 py-3">
                  <div className="text-[11px] font-medium uppercase tracking-wide text-[var(--sm-text-muted)]">
                    {watchlistMessages.maxPrice}
                  </div>
                  <div className="sm-numeral mt-0.5 text-lg font-semibold text-amber-700 dark:text-amber-300">
                    ${priceRange.max.toFixed(2)}
                  </div>
                </div>

                <div className="min-w-0 px-4 py-3">
                  <div className="text-[11px] font-medium uppercase tracking-wide text-[var(--sm-text-muted)]">
                    {watchlistMessages.trackedDeals}
                  </div>
                  <div className="sm-numeral mt-0.5 text-lg font-semibold text-[var(--sm-text)]">
                    {news.length}
                  </div>
                  {latestNews ? (
                    <div className="mt-0.5 truncate text-[11px] text-[var(--sm-text-muted)]">
                      {formatDate(latestNews.created_at, locale)}
                    </div>
                  ) : null}
                </div>
              </div>
            ) : (
              <div className="px-5 py-8">
                <AppEmpty description={messages.noNews} />
              </div>
            )}
          </div>

          {/* Card 2: Latest Brand Deals Table */}
          {paginatedNews && paginatedNews.length > 0 ? (
            <div className="sm-card overflow-hidden">
              <div className="flex items-center justify-between gap-2 border-b border-[var(--sm-border-subtle)] px-5 py-3.5">
                <h2 className="m-0 text-sm font-semibold text-[var(--sm-text)]">
                  {messages.newsHeading}
                </h2>
                <span className="sm-numeral rounded-full border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] px-2 py-0.5 text-[11px] font-medium text-[var(--sm-text-secondary)]">
                  {news?.length ?? 0}
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-[var(--sm-border-subtle)] bg-[var(--sm-surface-subtle)]/50 text-[11px] uppercase tracking-wide text-[var(--sm-text-muted)]">
                      <th className="py-2.5 pl-5 pr-3 font-medium">
                        {messages.colDeal}
                      </th>
                      <th className="py-2.5 pr-3 font-medium">
                        {messages.colSite}
                      </th>
                      <th className="py-2.5 pr-3 text-right font-medium">
                        {messages.colPrice}
                      </th>
                      <th className="py-2.5 pl-3 pr-5 text-right font-medium">
                        {messages.colPosted}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--sm-border-subtle)]">
                    {paginatedNews.map((entry) => (
                      <tr
                        key={entry.pkey}
                        className="transition-colors hover:bg-[var(--sm-surface-subtle)]/45"
                      >
                        <td className="max-w-[22rem] truncate py-2.5 pl-5 pr-3">
                          <Link
                            href={`/news-detail/${encodeURIComponent(entry.pkey)}`}
                            className="font-medium text-[var(--sm-link)] hover:underline"
                          >
                            {entry.title}
                          </Link>
                        </td>
                        <td className="max-w-[10rem] truncate py-2.5 pr-3">
                          {entry.Site?.name ? (
                            <span className="inline-block max-w-full truncate rounded bg-[var(--sm-surface-subtle)] px-2 py-0.5 text-xs text-[var(--sm-text-secondary)]">
                              {entry.Site.name}
                            </span>
                          ) : (
                            <span className="text-[var(--sm-text-muted)]">—</span>
                          )}
                        </td>
                        <td className="sm-numeral whitespace-nowrap py-2.5 pr-3 text-right font-semibold text-[var(--sm-text)]">
                          ${effectivePrice(entry).toFixed(2)}
                          {entry.bulk_deal &&
                          typeof entry.bulk_quantity === "number" ? (
                            <span className="ml-1 text-xs font-normal text-[var(--sm-text-muted)]">
                              {buyQuantityHint(entry.bulk_quantity)}
                            </span>
                          ) : null}
                        </td>
                        <td className="whitespace-nowrap py-2.5 pl-3 pr-5 text-right text-xs text-[var(--sm-text-muted)]">
                          {formatDate(entry.created_at, locale)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {news && news.length > ITEMS_PER_PAGE ? (
                <div className="flex justify-end border-t border-[var(--sm-border-subtle)] bg-[var(--sm-surface-subtle)]/30 px-5 py-3">
                  <Pagination
                    size="small"
                    current={safeNewsPage}
                    pageSize={ITEMS_PER_PAGE}
                    total={news.length}
                    showSizeChanger={false}
                    onChange={(page) =>
                      setNewsPageState({
                        brandId: selectedBrandId,
                        page,
                      })
                    }
                  />
                </div>
              ) : null}
            </div>
          ) : null}
        </>
      ) : null}
    </WatchlistMasterDetailLayout>
  );
}
