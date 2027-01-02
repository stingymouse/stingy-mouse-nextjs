"use client";

import { SettingOutlined, ShopOutlined } from "@ant-design/icons";
import { Button } from "antd";
import Link from "next/link";
import * as React from "react";

import {
  WatchSiteManagementDrawer,
  type WatchSiteDrawerTarget,
} from "@/components/page/settings/watch-site-management-drawer";
import { AppEmpty } from "@/components/page/shared/app-empty";
import { formatDate } from "@/components/page/shared/watchlist-format";
import {
  computeDealPriceRange,
  mergeAlertAndWatchedRows,
  paginateSlice,
  toWatchDealRow,
  useMergedWatchlistRows,
  useRecentNewsRows,
  type WatchDealRow,
} from "@/components/page/user/use-watchlist-data";
import {
  AlertStatusPill,
  WatchlistDealKpiStrip,
  WatchlistDealsTableCard,
  WatchlistMasterDetailLayout,
  WatchlistSignIn,
} from "@/components/page/user/watchlist-page-parts";
import { useAuth } from "@/components/providers/auth-provider";
import { useLocale } from "@/components/providers/locale-provider";
import { getAppMessages } from "@/i18n/get-app-messages";
import { getCommonMessages } from "@/i18n/get-common-messages";
import { getNewsDetailMessages } from "@/i18n/get-news-detail-messages";
import { getSiteRecentNews, type EntityRecord } from "@/lib/stingy-mouse-api";

type SiteWatchRow = {
  pkey: string;
  site_id: string | null;
  enabled: boolean;
  hasAlert?: boolean;
  criteria_type?: string | null;
  criteria_value?: number | null;
  comparison?: string | null;
  frequency: string | null;
  method: string[];
  Site?: { pkey: string; name: string; image?: string | null } | null;
};

const COMPARISON_SYMBOLS: Record<string, string> = {
  lt: "<",
  lte: "≤",
  eq: "=",
  gt: ">",
  gte: "≥",
};

const SITE_NOTIFICATION_ENDPOINT = "/user/site-notification/get";
const WATCH_SITE_ENDPOINT = "/user-watch/watch-site";
const ITEMS_PER_PAGE = 15;

async function loadSiteNews(siteId: string): Promise<WatchDealRow[]> {
  const records = await getSiteRecentNews(siteId);
  return records
    .map(toWatchDealRow)
    .filter((row): row is WatchDealRow => row !== null);
}

function selectFirstWatchedSite(rows: SiteWatchRow[]): string | null {
  return rows.find((row) => row.site_id)?.pkey ?? null;
}

function mergeSiteWatchRows(
  alertRows: SiteWatchRow[],
  watchedSites: EntityRecord[],
): SiteWatchRow[] {
  return mergeAlertAndWatchedRows<SiteWatchRow, SiteWatchRow>({
    alertRows,
    watchedEntities: watchedSites,
    alertEntityIdKey: "site_id",
    getAlertEntityId: (row) => row.site_id,
    normalizeAlertRow: (row) => ({ ...row, hasAlert: true }),
    attachImage: (row, image) => {
      if (row.Site && !row.Site.image) {
        row.Site = { ...row.Site, image };
      }
    },
    buildSyntheticRow: (siteId, siteName, image) => ({
      pkey: `watch-${siteId}`,
      site_id: siteId,
      enabled: false,
      hasAlert: false,
      criteria_type: null,
      criteria_value: null,
      comparison: null,
      frequency: null,
      method: [],
      Site: { pkey: siteId, name: siteName, image },
    }),
  });
}

export function UserSiteWatchlistPageClient({
  embedded = false,
}: {
  embedded?: boolean;
} = {}) {
  const auth = useAuth();
  const { locale } = useLocale();
  const common = getCommonMessages(locale);
  const appMessages = getAppMessages(locale);
  const newsDetailMessages = getNewsDetailMessages(locale);
  const messages = common.siteWatch;
  const watchlistMessages = common.watchlistPage;
  const noAlertSetText = appMessages.home.member.priceWatch.noAlertSet;
  const buyQuantityHint = newsDetailMessages.page.buyQuantityHint;

  const { rows, loadError, selectedPkey, setSelectedPkey, reload } =
    useMergedWatchlistRows(
      SITE_NOTIFICATION_ENDPOINT,
      WATCH_SITE_ENDPOINT,
      mergeSiteWatchRows,
      selectFirstWatchedSite,
    );

  const [listPage, setListPage] = React.useState(1);
  const [drawerSite, setDrawerSite] =
    React.useState<WatchSiteDrawerTarget | null>(null);
  const [newsPageState, setNewsPageState] = React.useState<{
    siteId: string | null;
    page: number;
  }>({ siteId: null, page: 1 });

  const selectedRow = React.useMemo(
    () => rows?.find((row) => row.pkey === selectedPkey) ?? null,
    [rows, selectedPkey],
  );
  const selectedSiteId = selectedRow?.site_id ?? null;

  const news = useRecentNewsRows(selectedSiteId, loadSiteNews);

  const { safePage: safeListPage, paginated: paginatedRows } = paginateSlice(
    rows,
    listPage,
    ITEMS_PER_PAGE,
  );
  const rawNewsPage =
    newsPageState.siteId === selectedSiteId ? newsPageState.page : 1;
  const { safePage: safeNewsPage, paginated: paginatedNews } = paginateSlice(
    news,
    rawNewsPage,
    ITEMS_PER_PAGE,
  );

  const priceRange = computeDealPriceRange(news);

  function describeCriteria(row: SiteWatchRow): string {
    if (row.hasAlert === false) {
      return noAlertSetText;
    }
    if (!row.criteria_type || row.criteria_type === "any") {
      return messages.anySiteNews;
    }
    const operator = COMPARISON_SYMBOLS[row.comparison ?? ""] ?? "≥";
    const comparisonTag = row.criteria_type.endsWith("lowest")
      ? ` (${watchlistMessages.vsLowest})`
      : ` (${watchlistMessages.vsLast})`;
    const value =
      typeof row.criteria_value === "number" ? `${row.criteria_value}%` : "";
    return `${operator} ${value}${comparisonTag}`.trim();
  }

  function frequencyLabel(row: SiteWatchRow): string {
    if (row.hasAlert === false) {
      return "";
    }
    if (row.frequency === "day") {
      return messages.frequencyDay;
    }
    if (row.frequency === "week") {
      return messages.frequencyWeek;
    }
    return messages.frequencyNow;
  }

  if (!auth.profile) {
    return (
      <WatchlistSignIn
        dataComponent="UserSiteWatchlistPage"
        prompt={messages.signInPrompt}
        openLogin={common.header.openLogin}
      />
    );
  }

  const latestNews = news && news.length > 0 ? news[0] : null;
  const activeAlertsCount = rows ? rows.filter((row) => row.enabled).length : 0;

  function handleCloseDrawer() {
    setDrawerSite(null);
    reload();
  }

  return (
    <>
      <WatchlistMasterDetailLayout
        dataComponent="UserSiteWatchlistPage"
        title={messages.title}
        embedded={embedded}
        loadError={loadError}
        loadErrorText={messages.loadError}
        emptyText={messages.empty}
        rows={rows}
        paginatedRows={paginatedRows}
        selectedPkey={selectedPkey}
        onSelectRow={setSelectedPkey}
        activeAlertsCount={activeAlertsCount}
        alertsOnLabel={messages.alertsOn}
        alertsOffLabel={messages.alertsOff}
        getRowTitle={(row) => row.Site?.name ?? row.site_id ?? "—"}
        getRowImage={(row) => row.Site?.image ?? null}
        rowImageFallback={
          <ShopOutlined
            aria-hidden="true"
            className="text-sm text-[var(--sm-text-muted)]"
          />
        }
        describeCriteria={describeCriteria}
        frequencyLabel={frequencyLabel}
        pageSize={ITEMS_PER_PAGE}
        currentPage={safeListPage}
        onPageChange={setListPage}
      >
        {selectedRow && selectedSiteId ? (
          <>
            <div className="sm-card overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--sm-border-subtle)] px-5 py-4">
                <div className="min-w-0 flex-1">
                  <Link
                    href={`/site-detail/${encodeURIComponent(selectedSiteId)}`}
                    className="block truncate text-lg font-semibold text-[var(--sm-text)] hover:text-[var(--sm-link)] hover:underline"
                  >
                    {selectedRow.Site?.name ?? selectedSiteId}
                  </Link>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[var(--sm-text-muted)]">
                    <AlertStatusPill
                      active={selectedRow.enabled}
                      label={
                        selectedRow.enabled
                          ? messages.alertsOn
                          : messages.alertsOff
                      }
                      size="sm"
                    />
                    <span>{describeCriteria(selectedRow)}</span>
                    {frequencyLabel(selectedRow) ? (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{frequencyLabel(selectedRow)}</span>
                      </>
                    ) : null}
                  </div>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  <Button
                    size="small"
                    icon={<SettingOutlined />}
                    onClick={() =>
                      setDrawerSite({
                        siteId: selectedSiteId,
                        siteName: selectedRow.Site?.name ?? selectedSiteId,
                        siteImage: selectedRow.Site?.image ?? null,
                      })
                    }
                  >
                    {watchlistMessages.manageAlert}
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
                colPrice={messages.colPrice}
                colPosted={messages.colPosted}
                locale={locale}
                buyQuantityHint={buyQuantityHint}
                pageSize={ITEMS_PER_PAGE}
                currentPage={safeNewsPage}
                onPageChange={(page) =>
                  setNewsPageState({
                    siteId: selectedSiteId,
                    page,
                  })
                }
              />
            ) : null}
          </>
        ) : null}
      </WatchlistMasterDetailLayout>

      <WatchSiteManagementDrawer
        open={Boolean(drawerSite)}
        site={drawerSite}
        locale={locale}
        onClose={handleCloseDrawer}
        onAlertSaved={reload}
        onRemoved={handleCloseDrawer}
      />
    </>
  );
}
