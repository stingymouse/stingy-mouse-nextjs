"use client";

import { SettingOutlined, ShoppingOutlined } from "@ant-design/icons";
import { Button, Select } from "antd";
import Link from "next/link";
import { useRouter } from "next/navigation";
import * as React from "react";

import { useAuth } from "@/components/providers/auth-provider";
import { useLocale } from "@/components/providers/locale-provider";
import { getAppMessages } from "@/i18n/get-app-messages";
import { getCommonMessages } from "@/i18n/get-common-messages";
import { getNewsDetailMessages } from "@/i18n/get-news-detail-messages";
import type { SupportedLocale } from "@/i18n/locale";
import {
  fetchBackendWithAuth,
  unwrapBackendData,
} from "@/lib/auth-backend-client";
import {
  ModernChartSurface,
  type ModernChartLineOption,
  type ModernChartLineSeries,
} from "@/components/charts/modern-chart-surface";
import { computeTightYBounds } from "@/components/page/home/home-macro-dashboard";
import { WatchItemManagementDrawer } from "@/components/page/settings/watch-item-management-drawer";
import { extractChartPointEntity } from "@/components/page/shared/analytics-primitives";
import { AppEmpty } from "@/components/page/shared/app-empty";
import {
  effectivePrice,
  formatDate,
} from "@/components/page/shared/watchlist-format";
import { resolveEntityId, type EntityRecord } from "@/lib/stingy-mouse-api";
import {
  AlertStatusPill,
  WatchlistDealKpiStrip,
  WatchlistDealsTableCard,
  WatchlistMasterDetailLayout,
  WatchlistSignIn,
} from "@/components/page/user/watchlist-page-parts";
import {
  mergeAlertAndWatchedRows,
  paginateSlice,
  useMergedWatchlistRows,
  useRecentNewsRows,
} from "@/components/page/user/use-watchlist-data";

type WatchRow = {
  pkey: string;
  item_id: string | null;
  enabled: boolean;
  hasAlert?: boolean;
  criteria_type: string;
  criteria_value: number | null;
  comparison: string | null;
  frequency: string | null;
  method: string[];
  Item?: { pkey: string; name: string; image?: string | null } | null;
};

type NewsRow = {
  pkey: string;
  title: string;
  price: number | null;
  shipping: number | null;
  incentive_amount: number | null;
  created_at: string | null;
  bulk_deal?: boolean | null;
  bulk_quantity?: number | null;
  site_id?: string | null;
  Site?: { pkey?: string | null; name?: string | null } | null;
};

const COMPARISON_SYMBOLS: Record<string, string> = {
  lt: "<",
  lte: "≤",
  eq: "=",
  gt: ">",
  gte: "≥",
};

const PRICING_NOTIFICATION_ENDPOINT = "/user/pricing-notification/get";
const WATCH_ITEM_ENDPOINT = "/user-watch/watch-item";
const ITEMS_PER_PAGE = 15;
const ALL_SITES_KEY = "all";

function selectFirstWatchedItem(rows: WatchRow[]): string | null {
  return rows.find((row) => row.item_id)?.pkey ?? null;
}

function mergeItemWatchRows(
  alertRows: WatchRow[],
  watchedItems: EntityRecord[],
): WatchRow[] {
  return mergeAlertAndWatchedRows<WatchRow, WatchRow>({
    alertRows,
    watchedEntities: watchedItems,
    alertEntityIdKey: "item_id",
    getAlertEntityId: (row) => row.item_id,
    normalizeAlertRow: (row) => ({ ...row, hasAlert: true }),
    attachImage: (row, image) => {
      if (row.Item && !row.Item.image) {
        row.Item = { ...row.Item, image };
      }
    },
    buildSyntheticRow: (itemId, itemName, image) => ({
      pkey: `watch-${itemId}`,
      item_id: itemId,
      enabled: false,
      hasAlert: false,
      criteria_type: "none",
      criteria_value: null,
      comparison: null,
      frequency: null,
      method: [],
      Item: { pkey: itemId, name: itemName, image },
    }),
  });
}

function resolveNewsSiteKey(entry: NewsRow): string | null {
  const key = entry.Site?.pkey ?? entry.site_id ?? entry.Site?.name ?? null;
  return typeof key === "string" && key.trim() ? key.trim() : null;
}

function resolveNewsSiteName(entry: NewsRow): string | null {
  const name = entry.Site?.name ?? null;
  return typeof name === "string" && name.trim() ? name.trim() : null;
}

function toChartIsoDate(value: string | null): string | null {
  if (!value) {
    return null;
  }
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatWatchlistTooltip(
  payload: Record<string, unknown>,
  locale: string,
): string | null | undefined {
  const entity = extractChartPointEntity(payload);
  if (!entity) {
    return undefined;
  }
  const title =
    typeof entity.title === "string" && entity.title.trim()
      ? entity.title.trim()
      : null;
  if (!title) {
    return undefined;
  }
  const newsRow = entity as unknown as NewsRow;
  const price = effectivePrice(newsRow).toFixed(2);
  const dateText = formatDate(
    typeof entity.created_at === "string" ? entity.created_at : null,
    locale,
  );
  const siteName = resolveNewsSiteName(newsRow);
  const metaParts = [siteName, dateText].filter(
    (part): part is string => Boolean(part && part !== "—"),
  );
  const metaLine = metaParts.length
    ? `<div style="margin-top:2px;font-size:11px;opacity:0.75;">${escapeHtml(metaParts.join(" · "))}</div>`
    : "";

  return [
    `<div style="max-width:260px;white-space:normal;line-height:1.35;">`,
    `<div style="font-weight:600;font-size:12px;">${escapeHtml(title)}</div>`,
    metaLine,
    `<div style="margin-top:4px;font-weight:700;font-size:13px;font-variant-numeric:tabular-nums;color:#007c83;">$${price}</div>`,
    `</div>`,
  ].join("");
}

function buildWatchlistChartData(
  filteredNews: NewsRow[] | null,
  locale: SupportedLocale,
): {
  chartOption: ModernChartLineOption | null;
  priceRange: { min: number; max: number } | null;
  ascendingNews: NewsRow[];
} {
  if (!filteredNews || filteredNews.length === 0) {
    return { chartOption: null, priceRange: null, ascendingNews: [] };
  }
  const labels = getCommonMessages(locale).watchlistPage;

  let minVal = Infinity;
  let maxVal = -Infinity;
  for (const entry of filteredNews) {
    const price = Number(effectivePrice(entry).toFixed(2));
    if (price < minVal) minVal = price;
    if (price > maxVal) maxVal = price;
  }
  const priceRange =
    Number.isFinite(minVal) && Number.isFinite(maxVal)
      ? { min: minVal, max: maxVal }
      : null;

  const chronological = filteredNews.slice().reverse();
  const datedEntries = chronological
    .map((entry) => {
      const isoDate = toChartIsoDate(entry.created_at);
      return isoDate ? { entry, isoDate } : null;
    })
    .filter(
      (item): item is { entry: NewsRow; isoDate: string } => item !== null,
    );

  const points =
    datedEntries.length > 0
      ? datedEntries.map(({ entry, isoDate }) => ({
          x: isoDate,
          y: Number(effectivePrice(entry).toFixed(2)),
          entity: entry,
        }))
      : chronological.map((entry, idx) => ({
          x: `${idx + 1}`,
          y: Number(effectivePrice(entry).toFixed(2)),
          entity: entry,
        }));
  const ascendingNews =
    datedEntries.length > 0
      ? datedEntries.map(({ entry }) => entry)
      : chronological;

  const series: ModernChartLineSeries[] = [
    {
      id: "effective-price",
      color: "#007c83",
      data: points,
    },
  ];
  const bounds = computeTightYBounds(series, 0.2);
  const yMin =
    typeof bounds.yMin === "number" && minVal >= 0
      ? Math.max(0, bounds.yMin)
      : bounds.yMin;

  const chartOption: ModernChartLineOption = {
    chart: "line",
    enableArea: true,
    title: labels.chartTitle,
    xTickCount: 5,
    yMin,
    yMax: bounds.yMax,
    markers: buildPriceMinMaxMarkers(series, labels.minPrice, labels.maxPrice),
    tooltipFormatter: (payload) => formatWatchlistTooltip(payload, locale),
    data: series,
  };

  return { chartOption, priceRange, ascendingNews };
}

async function loadItemNews(itemId: string): Promise<NewsRow[]> {
  const response = await fetchBackendWithAuth<{
    data?: NewsRow[] | { News?: NewsRow[] } | null;
  }>(`/news/analysis/${encodeURIComponent(itemId)}`);
  const data = unwrapBackendData<NewsRow[] | { News?: NewsRow[] } | null>(
    response,
  );
  const rows = Array.isArray(data) ? data : (data?.News ?? []);
  return rows
    .slice()
    .sort(
      (a, b) =>
        new Date(b.created_at ?? 0).getTime() -
        new Date(a.created_at ?? 0).getTime(),
    );
}

function buildPriceMinMaxMarkers(
  series: ModernChartLineSeries[],
  minLabel: string,
  maxLabel: string,
): Array<Record<string, unknown>> {
  const entry = series[0];
  if (!entry || entry.data.length === 0) {
    return [];
  }

  let minPt = entry.data[0];
  let maxPt = entry.data[0];
  for (const pt of entry.data) {
    if (pt.y < minPt.y) minPt = pt;
    if (pt.y > maxPt.y) maxPt = pt;
  }

  if (entry.data.length === 1 || (minPt.x === maxPt.x && minPt.y === maxPt.y)) {
    return [
      {
        id: `${entry.id}-point`,
        type: "point",
        x: maxPt.x,
        y: maxPt.y,
        symbol: "circle",
        size: 8,
        fill: "#007c83",
        stroke: "#ffffff",
        strokeWidth: 2,
        label: `$${maxPt.y.toFixed(2)}`,
        labelPadding: 6,
      },
    ];
  }

  return [
    {
      id: `${entry.id}-high`,
      type: "point",
      x: maxPt.x,
      y: maxPt.y,
      symbol: "circle",
      size: 8,
      fill: "#d97706",
      stroke: "#ffffff",
      strokeWidth: 2,
      label: `${maxLabel} $${maxPt.y.toFixed(2)}`,
      labelPadding: 6,
    },
    {
      id: `${entry.id}-low`,
      type: "point",
      x: minPt.x,
      y: minPt.y,
      symbol: "circle",
      size: 8,
      fill: "#059669",
      stroke: "#ffffff",
      strokeWidth: 2,
      label: `${minLabel} $${minPt.y.toFixed(2)}`,
      labelOffsetY: 22,
    },
  ];
}

export function UserWatchlistPageClient({
  embedded = false,
}: {
  embedded?: boolean;
} = {}) {
  const router = useRouter();
  const auth = useAuth();
  const { locale } = useLocale();
  const common = getCommonMessages(locale);
  const appMessages = getAppMessages(locale);
  const newsDetailMessages = getNewsDetailMessages(locale);
  const messages = common.watchlistPage;
  const watchListMessages = common.settings.watchList;
  const noAlertSetText = appMessages.home.member.priceWatch.noAlertSet;
  const setAlertLabel = appMessages.home.member.priceWatch.setAlert;
  const buyQuantityHint = newsDetailMessages.page.buyQuantityHint;

  const { rows, loadError, selectedPkey, setSelectedPkey, reload } =
    useMergedWatchlistRows(
      PRICING_NOTIFICATION_ENDPOINT,
      WATCH_ITEM_ENDPOINT,
      mergeItemWatchRows,
      selectFirstWatchedItem,
    );

  const [listPage, setListPage] = React.useState(1);
  const [drawerItem, setDrawerItem] = React.useState<EntityRecord | null>(null);
  const [hoveredNewsId, setHoveredNewsId] = React.useState<string | null>(null);
  const [siteFilterState, setSiteFilterState] = React.useState<{
    itemId: string | null;
    siteKey: string;
  }>({ itemId: null, siteKey: ALL_SITES_KEY });
  const [newsPageState, setNewsPageState] = React.useState<{
    scopeKey: string;
    page: number;
  }>({ scopeKey: "", page: 1 });

  const selectedRow = React.useMemo(
    () => rows?.find((row) => row.pkey === selectedPkey) ?? null,
    [rows, selectedPkey],
  );
  const selectedItemId = selectedRow?.item_id ?? null;

  const news = useRecentNewsRows(selectedItemId, loadItemNews);

  // Distinct sites present in the selected item's price history
  const siteOptions: Array<{ value: string; label: string; count: number }> = [];
  if (news && news.length > 0) {
    const siteCounts = new Map<string, { label: string; count: number }>();
    for (const entry of news) {
      const key = resolveNewsSiteKey(entry);
      const name = resolveNewsSiteName(entry);
      if (!key || !name) {
        continue;
      }
      const existing = siteCounts.get(key);
      if (existing) {
        existing.count += 1;
      } else {
        siteCounts.set(key, { label: name, count: 1 });
      }
    }
    for (const [value, info] of siteCounts.entries()) {
      siteOptions.push({ value, label: info.label, count: info.count });
    }
    siteOptions.sort((a, b) => a.label.localeCompare(b.label));
  }

  const rawSiteFilter =
    siteFilterState.itemId === selectedItemId
      ? siteFilterState.siteKey
      : ALL_SITES_KEY;
  const activeSiteFilter =
    rawSiteFilter === ALL_SITES_KEY ||
    siteOptions.some((option) => option.value === rawSiteFilter)
      ? rawSiteFilter
      : ALL_SITES_KEY;

  const filteredNews = React.useMemo(
    () =>
      news === null
        ? null
        : activeSiteFilter === ALL_SITES_KEY
          ? news
          : news.filter((entry) => resolveNewsSiteKey(entry) === activeSiteFilter),
    [news, activeSiteFilter],
  );

  const newsScopeKey = `${selectedItemId ?? ""}:${activeSiteFilter}`;
  const rawNewsPage =
    newsPageState.scopeKey === newsScopeKey ? newsPageState.page : 1;
  const { safePage: safeNewsPage, paginated: paginatedNews } = paginateSlice(
    filteredNews,
    rawNewsPage,
    ITEMS_PER_PAGE,
  );
  const { safePage: safeListPage, paginated: paginatedRows } = paginateSlice(
    rows,
    listPage,
    ITEMS_PER_PAGE,
  );

  const { chartOption, priceRange, ascendingNews } = React.useMemo(
    () => buildWatchlistChartData(filteredNews, locale),
    [filteredNews, locale],
  );

  function describeCriteria(row: WatchRow): string {
    if (row.hasAlert === false) {
      return noAlertSetText;
    }
    if (row.criteria_type === "any") {
      return watchListMessages.anyPriceChange;
    }
    const isPercentDiscount = row.criteria_type.startsWith("percent_");
    const isDollarDiscount = row.criteria_type.startsWith("dollar_");
    const isDiscount = isPercentDiscount || isDollarDiscount;
    // Legacy rows (comparison null) used below-or-equal for cost and
    // strictly-greater for discounts — mirror those symbols.
    const operator =
      COMPARISON_SYMBOLS[row.comparison ?? ""] ?? (isDiscount ? ">" : "≤");
    const comparisonTag = isDiscount
      ? row.criteria_type.endsWith("lowest")
        ? ` (${messages.vsLowest})`
        : ` (${messages.vsLast})`
      : "";
    const value =
      typeof row.criteria_value === "number"
        ? isPercentDiscount
          ? `${row.criteria_value}%`
          : `$${row.criteria_value}`
        : "";
    return `${isDiscount ? messages.discountLabel : messages.priceLabel} ${operator} ${value}${comparisonTag}`;
  }

  function frequencyLabel(row: WatchRow): string {
    if (row.hasAlert === false) {
      return "";
    }
    if (row.frequency === "day") {
      return watchListMessages.frequencyDay;
    }
    if (row.frequency === "week") {
      return watchListMessages.frequencyWeek;
    }
    return watchListMessages.frequencyNow;
  }

  if (!auth.profile) {
    return (
      <WatchlistSignIn
        dataComponent="UserWatchlistPage"
        prompt={messages.signInPrompt}
        openLogin={common.header.openLogin}
      />
    );
  }

  const latestNews =
    filteredNews && filteredNews.length > 0 ? filteredNews[0] : null;
  const activeAlertsCount = rows ? rows.filter((row) => row.enabled).length : 0;
  const activeSiteName =
    activeSiteFilter === ALL_SITES_KEY
      ? messages.allSites
      : (siteOptions.find((option) => option.value === activeSiteFilter)
          ?.label ?? messages.allSites);

  function handleCloseDrawer() {
    setDrawerItem(null);
    reload();
  }

  function handleChartPointHover(params: unknown | null) {
    if (!params) {
      setHoveredNewsId(null);
      return;
    }
    const entity = extractChartPointEntity(params);
    const newsId = entity ? resolveEntityId(entity) : null;
    setHoveredNewsId(newsId || null);
  }

  function handleChartPointClick(params: unknown) {
    const entity = extractChartPointEntity(params);
    let newsId = entity ? resolveEntityId(entity) : null;
    if (!newsId && params && typeof params === "object" && "data" in params) {
      const data = (params as { data?: unknown }).data;
      if (data && typeof data === "object") {
        const idx =
          typeof (data as { pointIndex?: unknown }).pointIndex === "number"
            ? (data as { pointIndex: number }).pointIndex
            : typeof (data as { index?: unknown }).index === "number"
              ? (data as { index: number }).index
              : -1;
        if (idx >= 0 && idx < ascendingNews.length) {
          newsId = ascendingNews[idx]?.pkey ?? null;
        }
      }
    }
    if (newsId) {
      router.push(`/news-detail/${encodeURIComponent(newsId)}`);
    }
  }

  return (
    <>
      <WatchlistMasterDetailLayout
        dataComponent="UserWatchlistPage"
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
        getRowTitle={(row) => row.Item?.name ?? row.item_id ?? "—"}
        getRowImage={(row) => row.Item?.image ?? null}
        rowImageFallback={
          <ShoppingOutlined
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
              {selectedRow && selectedItemId ? (
                <>
                  {/* Card 1: Selected Item Header, KPI Strip & Price History Chart */}
                  <div className="sm-card overflow-hidden">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--sm-border-subtle)] px-5 py-4">
                      <div className="min-w-0 flex-1">
                        <Link
                          href={`/item-detail/${encodeURIComponent(selectedItemId)}`}
                          className="block truncate text-lg font-semibold text-[var(--sm-text)] hover:text-[var(--sm-link)] hover:underline"
                        >
                          {selectedRow.Item?.name ?? selectedItemId}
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
                        {siteOptions.length > 0 ? (
                          <Select
                            size="small"
                            aria-label={messages.filterBySite}
                            value={activeSiteFilter}
                            onChange={(value) =>
                              setSiteFilterState({
                                itemId: selectedItemId,
                                siteKey: value,
                              })
                            }
                            className="min-w-[10.5rem]"
                            options={[
                              {
                                value: ALL_SITES_KEY,
                                label: `${messages.allSites} (${news?.length ?? 0})`,
                              },
                              ...siteOptions.map((option) => ({
                                value: option.value,
                                label: `${option.label} (${option.count})`,
                              })),
                            ]}
                          />
                        ) : null}
                        <Button
                          size="small"
                          icon={<SettingOutlined />}
                          onClick={() =>
                            setDrawerItem({
                              pkey: selectedItemId,
                              name: selectedRow.Item?.name ?? selectedItemId,
                            })
                          }
                        >
                          {selectedRow.hasAlert === false
                            ? setAlertLabel
                            : messages.manageAlert}
                        </Button>
                      </div>
                    </div>

                    {news === null ? (
                      <div className="p-5" aria-busy="true">
                        <div className="h-16 animate-pulse rounded-[var(--sm-radius-md)] bg-[var(--sm-surface-subtle)]" />
                        <div className="mt-4 h-[280px] animate-pulse rounded-[var(--sm-radius-md)] bg-[var(--sm-surface-subtle)]" />
                      </div>
                    ) : filteredNews && filteredNews.length > 0 ? (
                      <>
                        {priceRange ? (
                          <WatchlistDealKpiStrip
                            latestNews={latestNews}
                            priceRange={priceRange}
                            totalDeals={filteredNews.length}
                            dealsSubtitle={activeSiteName}
                            latestPriceLabel={messages.latestPrice}
                            latestUpdateLabel={messages.latestUpdate}
                            minPriceLabel={messages.minPrice}
                            maxPriceLabel={messages.maxPrice}
                            trackedDealsLabel={messages.trackedDeals}
                            withBottomBorder
                          />
                        ) : null}

                        <div className="p-5">
                          <ModernChartSurface
                            option={chartOption}
                            height={300}
                            emptyMessage={messages.noNews}
                            onPointClick={handleChartPointClick}
                            onPointHover={handleChartPointHover}
                          />
                        </div>
                      </>
                    ) : (
                      <div className="px-5 py-8">
                        <AppEmpty description={messages.noNews} />
                      </div>
                    )}
                  </div>

                  {/* Card 2: Price History Table */}
                  {paginatedNews && paginatedNews.length > 0 ? (
                    <WatchlistDealsTableCard
                      heading={messages.newsHeading}
                      totalCount={filteredNews?.length ?? 0}
                      rows={paginatedNews}
                      colDeal={messages.colDeal}
                      colSite={messages.colSite}
                      colPrice={messages.colPrice}
                      colPosted={messages.colPosted}
                      locale={locale}
                      buyQuantityHint={buyQuantityHint}
                      hoveredNewsId={hoveredNewsId}
                      pageSize={ITEMS_PER_PAGE}
                      currentPage={safeNewsPage}
                      onPageChange={(page) =>
                        setNewsPageState({ scopeKey: newsScopeKey, page })
                      }
                    />
                  ) : null}
                </>
              ) : null}
      </WatchlistMasterDetailLayout>

      <WatchItemManagementDrawer
        open={Boolean(drawerItem)}
        item={drawerItem}
        locale={locale}
        onClose={handleCloseDrawer}
        onUnwatched={handleCloseDrawer}
      />
    </>
  );
}
