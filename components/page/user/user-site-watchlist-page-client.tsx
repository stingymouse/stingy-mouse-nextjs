"use client";

import { ShopOutlined, SettingOutlined } from "@ant-design/icons";
import { Button, Pagination } from "antd";
import Link from "next/link";
import * as React from "react";

import {
  WatchSiteManagementDrawer,
  type WatchSiteDrawerTarget,
} from "@/components/page/settings/watch-site-management-drawer";
import { AppEmpty } from "@/components/page/shared/app-empty";
import {
  effectivePrice,
  formatDate,
} from "@/components/page/shared/watchlist-format";
import { useAuth } from "@/components/providers/auth-provider";
import { useLocale } from "@/components/providers/locale-provider";
import { getAppMessages } from "@/i18n/get-app-messages";
import { getCommonMessages } from "@/i18n/get-common-messages";
import { getNewsDetailMessages } from "@/i18n/get-news-detail-messages";
import {
  fetchBackendWithAuth,
  unwrapBackendData,
} from "@/lib/auth-backend-client";
import {
  getSiteRecentNews,
  resolveEntityImage,
  type EntityRecord,
} from "@/lib/stingy-mouse-api";
import {
  WatchlistMasterDetailLayout,
  WatchlistSignIn,
} from "@/components/page/user/watchlist-page-parts";
import { useRecentNewsRows } from "@/components/page/user/use-watchlist-data";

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

type SiteNewsRow = {
  pkey: string;
  title: string;
  price: number | null;
  shipping: number | null;
  incentive_amount: number | null;
  created_at: string | null;
  bulk_deal?: boolean | null;
  bulk_quantity?: number | null;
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

function readRecordString(record: EntityRecord, key: string): string | null {
  const value = record[key];
  return typeof value === "string" && value.trim() ? value : null;
}

function readRecordNumber(record: EntityRecord, key: string): number | null {
  const value = record[key];
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function toSiteNewsRow(record: EntityRecord): SiteNewsRow | null {
  const pkey = readRecordString(record, "pkey");
  const title = readRecordString(record, "title");
  if (!pkey || !title) {
    return null;
  }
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
  };
}

async function loadSiteNews(siteId: string): Promise<SiteNewsRow[]> {
  const records = await getSiteRecentNews(siteId);
  return records
    .map(toSiteNewsRow)
    .filter((row): row is SiteNewsRow => row !== null);
}

function selectFirstWatchedSite(rows: SiteWatchRow[]): string | null {
  return rows.find((row) => row.site_id)?.pkey ?? null;
}

function mergeSiteWatchRows(
  alertRows: SiteWatchRow[],
  watchedSites: EntityRecord[],
): SiteWatchRow[] {
  const merged: SiteWatchRow[] = [];
  const bySiteId = new Map<string, SiteWatchRow>();

  for (const row of alertRows) {
    const normalized: SiteWatchRow = { ...row, hasAlert: true };
    merged.push(normalized);
    if (row.site_id) {
      bySiteId.set(row.site_id, normalized);
    }
  }

  for (const site of watchedSites) {
    // Ignore alert-shaped rows if a mock returns the same payload for both endpoints.
    if ("site_id" in site) {
      continue;
    }
    const siteId = readRecordString(site, "pkey");
    const siteName = readRecordString(site, "name");
    if (!siteId || !siteName) {
      continue;
    }
    const image = resolveEntityImage(site);
    const existing = bySiteId.get(siteId);
    if (existing) {
      if (existing.Site && !existing.Site.image && image) {
        existing.Site = { ...existing.Site, image };
      }
      continue;
    }
    const synthetic: SiteWatchRow = {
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
    };
    merged.push(synthetic);
    bySiteId.set(siteId, synthetic);
  }

  return merged;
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

  const [rows, setRows] = React.useState<SiteWatchRow[] | null>(null);
  const [loadError, setLoadError] = React.useState(false);
  const [selectedPkey, setSelectedPkey] = React.useState<string | null>(null);
  const [reloadVersion, setReloadVersion] = React.useState(0);

  const reload = React.useCallback(() => {
    setReloadVersion((version) => version + 1);
  }, []);

  React.useEffect(() => {
    let cancelled = false;
    const timeoutId = window.setTimeout(() => {
      if (!auth.profile) {
        setRows(null);
        setLoadError(false);
        return;
      }

      Promise.allSettled([
        fetchBackendWithAuth<{ data?: SiteWatchRow[] | SiteWatchRow | null }>(
          SITE_NOTIFICATION_ENDPOINT,
          {
            method: "POST",
            body: JSON.stringify({}),
          },
        ),
        fetchBackendWithAuth<{ data?: EntityRecord[] | null }>(
          WATCH_SITE_ENDPOINT,
          {
            method: "POST",
            body: JSON.stringify({
              offset: 0,
              num: 100,
              orderField: "updated_at",
              orderBy: "desc",
            }),
          },
        ),
      ]).then(([alertsRes, watchedRes]) => {
        if (cancelled) {
          return;
        }
        if (
          alertsRes.status === "rejected" &&
          watchedRes.status === "rejected"
        ) {
          console.error(alertsRes.reason);
          setRows([]);
          setLoadError(true);
          return;
        }

        const rawAlerts =
          alertsRes.status === "fulfilled"
            ? unwrapBackendData<SiteWatchRow[] | SiteWatchRow | null>(
                alertsRes.value,
              )
            : [];
        const alertList = Array.isArray(rawAlerts)
          ? rawAlerts
          : rawAlerts
            ? [rawAlerts]
            : [];

        const rawWatched =
          watchedRes.status === "fulfilled"
            ? unwrapBackendData<EntityRecord[] | null>(watchedRes.value)
            : [];
        const watchedList = Array.isArray(rawWatched) ? rawWatched : [];

        const merged = mergeSiteWatchRows(alertList, watchedList);
        setRows(merged);
        setLoadError(false);
        setSelectedPkey((current) =>
          current && merged.some((row) => row.pkey === current)
            ? current
            : (selectFirstWatchedSite(merged) ?? null),
        );
      });
    }, 0);

    return () => {
      cancelled = true;
      window.clearTimeout(timeoutId);
    };
  }, [auth.profile, reloadVersion]);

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
    newsPageState.siteId === selectedSiteId ? newsPageState.page : 1;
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
                  {/* Card 1: Selected Site Header & KPI Strip */}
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
                          <span
                            className={
                              selectedRow.enabled
                                ? "rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-[var(--sm-accent-emerald)]"
                                : "rounded-full border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] px-2 py-0.5 text-[11px] text-[var(--sm-text-muted)]"
                            }
                          >
                            {selectedRow.enabled
                              ? messages.alertsOn
                              : messages.alertsOff}
                          </span>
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
                              siteName:
                                selectedRow.Site?.name ?? selectedSiteId,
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

                  {/* Card 2: Latest News Table */}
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
                                <td className="max-w-[26rem] truncate py-2.5 pl-5 pr-3">
                                  <Link
                                    href={`/news-detail/${encodeURIComponent(entry.pkey)}`}
                                    className="font-medium text-[var(--sm-link)] hover:underline"
                                  >
                                    {entry.title}
                                  </Link>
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
                                siteId: selectedSiteId,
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
