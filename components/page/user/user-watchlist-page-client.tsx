"use client";

import { SettingOutlined } from "@ant-design/icons";
import { Button, Pagination, Select } from "antd";
import Link from "next/link";
import * as React from "react";

import { useAuth } from "@/components/providers/auth-provider";
import { useLocale } from "@/components/providers/locale-provider";
import { getCommonMessages } from "@/i18n/get-common-messages";
import { getNewsDetailMessages } from "@/i18n/get-news-detail-messages";
import {
  fetchBackendWithAuth,
  unwrapBackendData,
} from "@/lib/auth-backend-client";
import {
  ModernChartSurface,
  type ModernChartLineOption,
  type ModernChartLineSeries,
} from "@/components/charts/modern-chart-surface";
import {
  computeTightYBounds,
} from "@/components/page/home/home-macro-dashboard";
import { WatchItemManagementDrawer } from "@/components/page/settings/watch-item-management-drawer";
import {
  effectivePrice,
  formatDate,
} from "@/components/page/shared/watchlist-format";
import type { EntityRecord } from "@/lib/stingy-mouse-api";
import {
  WatchlistRowButton,
  WatchlistShell,
  WatchlistSignIn,
  WatchNewsSection,
} from "@/components/page/user/watchlist-page-parts";
import {
  useRecentNewsRows,
  useWatchlistRows,
} from "@/components/page/user/use-watchlist-data";

type WatchRow = {
  pkey: string;
  item_id: string | null;
  enabled: boolean;
  criteria_type: string;
  criteria_value: number | null;
  comparison: string | null;
  frequency: string | null;
  method: string[];
  Item?: { pkey: string; name: string } | null;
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
const ITEMS_PER_PAGE = 15;
const ALL_SITES_KEY = "all";

function selectFirstWatchedItem(rows: WatchRow[]): string | null {
  return rows.find((row) => row.item_id)?.pkey ?? null;
}

function resolveNewsSiteKey(entry: NewsRow): string | null {
  const key = entry.Site?.pkey ?? entry.site_id ?? entry.Site?.name ?? null;
  return typeof key === "string" && key.trim() ? key.trim() : null;
}

function resolveNewsSiteName(entry: NewsRow): string | null {
  const name = entry.Site?.name ?? null;
  return typeof name === "string" && name.trim() ? name.trim() : null;
}

async function loadItemNews(itemId: string): Promise<NewsRow[]> {
  const response = await fetchBackendWithAuth<{
    data?: NewsRow[] | { News?: NewsRow[] } | null;
  }>(`/news/analysis/${encodeURIComponent(itemId)}`);
  const data = unwrapBackendData<NewsRow[] | { News?: NewsRow[] } | null>(response);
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

export function UserWatchlistPageClient() {
  const auth = useAuth();
  const { locale } = useLocale();
  const common = getCommonMessages(locale);
  const newsDetailMessages = getNewsDetailMessages(locale);
  const messages = common.watchlistPage;
  const watchListMessages = common.settings.watchList;

  const { rows, loadError, selectedPkey, setSelectedPkey, reload } =
    useWatchlistRows(PRICING_NOTIFICATION_ENDPOINT, selectFirstWatchedItem);

  const [listPage, setListPage] = React.useState(1);
  const [drawerItem, setDrawerItem] = React.useState<EntityRecord | null>(null);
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

  const filteredNews =
    news === null
      ? null
      : activeSiteFilter === ALL_SITES_KEY
        ? news
        : news.filter((entry) => resolveNewsSiteKey(entry) === activeSiteFilter);

  const newsScopeKey = `${selectedItemId ?? ""}:${activeSiteFilter}`;
  const rawNewsPage =
    newsPageState.scopeKey === newsScopeKey ? newsPageState.page : 1;
  const totalNewsPages = Math.max(
    1,
    Math.ceil((filteredNews?.length ?? 0) / ITEMS_PER_PAGE),
  );
  const safeNewsPage = Math.min(rawNewsPage, totalNewsPages);
  const paginatedNews =
    filteredNews === null
      ? null
      : filteredNews.slice(
          (safeNewsPage - 1) * ITEMS_PER_PAGE,
          safeNewsPage * ITEMS_PER_PAGE,
        );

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

  // news arrives newest-first; the chart reads oldest → newest across all filtered deals.
  // Plain computation (no manual memo) — React Compiler memoizes as needed.
  let chartOption: ModernChartLineOption | null = null;
  let priceRange: { min: number; max: number } | null = null;
  if (filteredNews && filteredNews.length > 0) {
    const ascending = filteredNews.slice().reverse();
    const points = ascending.map((entry) => ({
      x: formatDate(entry.created_at, locale),
      y: Number(effectivePrice(entry).toFixed(2)),
    }));

    let minVal = Infinity;
    let maxVal = -Infinity;
    for (const pt of points) {
      if (pt.y < minVal) minVal = pt.y;
      if (pt.y > maxVal) maxVal = pt.y;
    }
    if (Number.isFinite(minVal) && Number.isFinite(maxVal)) {
      priceRange = { min: minVal, max: maxVal };
    }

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

    chartOption = {
      chart: "line",
      enableArea: true,
      title: messages.chartTitle,
      yMin,
      yMax: bounds.yMax,
      markers: buildPriceMinMaxMarkers(
        series,
        messages.minPrice,
        messages.maxPrice,
      ),
      data: series,
    };
  }

  function describeCriteria(row: WatchRow): string {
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

  function handleCloseDrawer() {
    setDrawerItem(null);
    reload();
  }

  return (
    <>
      <WatchlistShell
        dataComponent="UserWatchlistPage"
        title={messages.title}
        loadError={loadError}
        rows={rows}
        loadErrorText={messages.loadError}
        emptyText={messages.empty}
        list={
          paginatedRows && rows ? (
            <>
              {paginatedRows.map((row) => (
                <WatchlistRowButton
                  key={row.pkey}
                  selected={row.pkey === selectedPkey}
                  onSelect={() => setSelectedPkey(row.pkey)}
                  title={row.Item?.name ?? row.item_id ?? "—"}
                  subtitle={describeCriteria(row)}
                  enabled={row.enabled}
                  alertsOn={messages.alertsOn}
                  alertsOff={messages.alertsOff}
                  frequency={frequencyLabel(row)}
                />
              ))}
              {rows.length > ITEMS_PER_PAGE ? (
                <div className="flex justify-center pt-2">
                  <Pagination
                    size="small"
                    current={safeListPage}
                    pageSize={ITEMS_PER_PAGE}
                    total={rows.length}
                    showSizeChanger={false}
                    onChange={setListPage}
                  />
                </div>
              ) : null}
            </>
          ) : null
        }
        detail={
          selectedRow && selectedItemId ? (
            <>
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface)] px-4 py-3">
                <div className="min-w-0">
                  <Link
                    href={`/item-detail/${encodeURIComponent(selectedItemId)}`}
                    className="block truncate text-base font-semibold text-[var(--sm-text)] hover:text-[var(--sm-link)] hover:underline"
                  >
                    {selectedRow.Item?.name ?? selectedItemId}
                  </Link>
                  <p className="mt-0.5 mb-0 text-xs text-[var(--sm-text-muted)]">
                    {describeCriteria(selectedRow)} ·{" "}
                    {selectedRow.enabled ? messages.alertsOn : messages.alertsOff} ·{" "}
                    {frequencyLabel(selectedRow)}
                  </p>
                </div>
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
                  {messages.manageAlert}
                </Button>
              </div>

              <WatchNewsSection
                headingTag="h2"
                heading={messages.newsHeading}
                latestNews={latestNews}
                latestUpdateText={messages.latestUpdate}
                news={paginatedNews}
                noNewsText={messages.noNews}
                dealLabel={messages.colDeal}
                siteLabel={messages.colSite}
                priceLabel={messages.colPrice}
                postedLabel={messages.colPosted}
                locale={locale}
                buyQuantityHint={newsDetailMessages.page.buyQuantityHint}
                controls={
                  siteOptions.length > 0 ? (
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
                  ) : null
                }
                tableFooter={
                  filteredNews && filteredNews.length > ITEMS_PER_PAGE ? (
                    <div className="mt-3 flex justify-end">
                      <Pagination
                        size="small"
                        current={safeNewsPage}
                        pageSize={ITEMS_PER_PAGE}
                        total={filteredNews.length}
                        showSizeChanger={false}
                        onChange={(page) =>
                          setNewsPageState({ scopeKey: newsScopeKey, page })
                        }
                      />
                    </div>
                  ) : null
                }
                afterTable={
                  <div className="mt-6">
                    {priceRange ? (
                      <div className="mb-2 flex flex-wrap items-center justify-end gap-2 text-xs">
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-0.5 font-medium text-emerald-700 dark:text-emerald-300">
                          <span>{messages.minPrice}</span>
                          <span className="font-semibold tabular-nums">
                            ${priceRange.min.toFixed(2)}
                          </span>
                        </span>
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/25 bg-amber-500/10 px-2.5 py-0.5 font-medium text-amber-700 dark:text-amber-300">
                          <span>{messages.maxPrice}</span>
                          <span className="font-semibold tabular-nums">
                            ${priceRange.max.toFixed(2)}
                          </span>
                        </span>
                      </div>
                    ) : null}
                    <ModernChartSurface
                      option={chartOption}
                      height={320}
                      emptyMessage={messages.noNews}
                    />
                  </div>
                }
              />
            </>
          ) : null
        }
      />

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