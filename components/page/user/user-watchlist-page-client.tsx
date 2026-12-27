"use client";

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
} from "@/components/charts/modern-chart-surface";
import {
  effectivePrice,
  formatDate,
} from "@/components/page/shared/watchlist-format";
import {
  WatchListBadges,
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
};

const COMPARISON_SYMBOLS: Record<string, string> = {
  lt: "<",
  lte: "≤",
  eq: "=",
  gt: ">",
  gte: "≥",
};

const PRICING_NOTIFICATION_ENDPOINT = "/user/pricing-notification/get";

function selectFirstWatchedItem(rows: WatchRow[]): string | null {
  return rows.find((row) => row.item_id)?.pkey ?? null;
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

export function UserWatchlistPageClient() {
  const auth = useAuth();
  const { locale } = useLocale();
  const common = getCommonMessages(locale);
  const newsDetailMessages = getNewsDetailMessages(locale);
  const messages = common.watchlistPage;
  const watchListMessages = common.settings.watchList;

  const { rows, loadError, selectedPkey, setSelectedPkey } = useWatchlistRows(
    PRICING_NOTIFICATION_ENDPOINT,
    selectFirstWatchedItem,
  );

  const selectedRow = React.useMemo(
    () => rows?.find((row) => row.pkey === selectedPkey) ?? null,
    [rows, selectedPkey],
  );
  const selectedItemId = selectedRow?.item_id ?? null;

  const news = useRecentNewsRows(selectedItemId, loadItemNews);

  // news arrives newest-first; the chart reads oldest → newest.
  // Plain computation (no manual memo) — React Compiler memoizes as needed.
  let chartOption: ModernChartLineOption | null = null;
  if (news && news.length > 0) {
    const ascending = news.slice().reverse();
    chartOption = {
      chart: "line",
      enableArea: true,
      title: messages.chartTitle,
      data: [
        {
          id: "effective-price",
          color: "#007c83",
          data: ascending.map((entry) => ({
            x: formatDate(entry.created_at, locale),
            y: Number(effectivePrice(entry).toFixed(2)),
          })),
        },
      ],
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

  const latestNews = news && news.length > 0 ? news[0] : null;

  return (
    <WatchlistShell
      dataComponent="UserWatchlistPage"
      title={messages.title}
      loadError={loadError}
      rows={rows}
      loadErrorText={messages.loadError}
      emptyText={messages.empty}
      list={
        rows ? (
          <>
            {rows.map((row) => (
              <button
                key={row.pkey}
                type="button"
                onClick={() => setSelectedPkey(row.pkey)}
                aria-pressed={row.pkey === selectedPkey}
                className={[
                  "block w-full rounded-[var(--sm-radius-md)] border px-4 py-3 text-left transition",
                  row.pkey === selectedPkey
                    ? "border-[var(--sm-primary)] bg-[var(--sm-surface-tint)]"
                    : "border-[var(--sm-border)] bg-[var(--sm-surface)] hover:border-[var(--sm-border-strong)]",
                ].join(" ")}
              >
                <span className="block truncate text-sm font-semibold text-[var(--sm-text)]">
                  {row.Item?.name ?? row.item_id ?? "—"}
                </span>
                <span className="mt-1 block text-xs text-[var(--sm-text-muted)]">
                  {describeCriteria(row)}
                </span>
                <WatchListBadges
                  enabled={row.enabled}
                  alertsOn={messages.alertsOn}
                  alertsOff={messages.alertsOff}
                  frequency={frequencyLabel(row)}
                />
              </button>
            ))}
          </>
        ) : null
      }
      detail={
        selectedRow && selectedItemId ? (
          <WatchNewsSection
            headingTag="h2"
            heading={messages.newsHeading}
            latestNews={latestNews}
            latestUpdateText={messages.latestUpdate}
            news={news}
            noNewsText={messages.noNews}
            dealLabel={messages.colDeal}
            priceLabel={messages.colPrice}
            postedLabel={messages.colPosted}
            locale={locale}
            buyQuantityHint={newsDetailMessages.page.buyQuantityHint}
            afterTable={
              <div className="mt-6">
                <ModernChartSurface
                  option={chartOption}
                  height={320}
                  emptyMessage={messages.noNews}
                />
              </div>
            }
          />
        ) : null
      }
    />
  );
}