"use client";

import * as React from "react";
import Link from "next/link";

import { useAuth } from "@/components/providers/auth-provider";
import { useLocale } from "@/components/providers/locale-provider";
import { getCommonMessages } from "@/i18n/get-common-messages";
import {
  fetchBackendWithAuth,
  unwrapBackendData,
} from "@/lib/auth-backend-client";
import {
  ModernChartSurface,
  type ModernChartLineOption,
} from "@/components/charts/modern-chart-surface";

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
};

const COMPARISON_SYMBOLS: Record<string, string> = {
  lt: "<",
  lte: "≤",
  eq: "=",
  gt: ">",
  gte: "≥",
};

function effectivePrice(news: NewsRow): number {
  return (
    (news.price ?? 0) + (news.shipping ?? 0) - (news.incentive_amount ?? 0)
  );
}

function formatDate(value: string | null, locale: string): string {
  if (!value) {
    return "—";
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "—";
  }
  return new Intl.DateTimeFormat(locale, {
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(date);
}

export function UserWatchlistPageClient() {
  const auth = useAuth();
  const { locale } = useLocale();
  const common = getCommonMessages(locale);
  const messages = common.watchlistPage;
  const watchListMessages = common.settings.watchList;

  const [rows, setRows] = React.useState<WatchRow[] | null>(null);
  const [loadError, setLoadError] = React.useState(false);
  const [selectedPkey, setSelectedPkey] = React.useState<string | null>(null);
  const [news, setNews] = React.useState<NewsRow[] | null>(null);

  React.useEffect(() => {
    let cancelled = false;
    // Defer through a timeout so no state update runs synchronously in the
    // effect body (repo-wide pattern; also clears stale rows promptly on
    // sign-out instead of leaking the previous session's list).
    const timeoutId = window.setTimeout(() => {
      if (!auth.profile) {
        setRows(null);
        setLoadError(false);
        return;
      }

      fetchBackendWithAuth<{ data?: WatchRow[] | WatchRow | null }>(
        "/user/pricing-notification/get",
        { method: "POST", body: JSON.stringify({}) },
      )
        .then((response) => {
          if (cancelled) {
            return;
          }
          const data = unwrapBackendData<WatchRow[] | WatchRow | null>(
            response,
          );
          const list = Array.isArray(data) ? data : data ? [data] : [];
          setRows(list);
          setLoadError(false);
          setSelectedPkey((current) =>
            current && list.some((row) => row.pkey === current)
              ? current
              : (list.find((row) => row.item_id)?.pkey ?? null),
          );
        })
        .catch((error) => {
          if (cancelled) {
            return;
          }
          console.error(error);
          setRows([]);
          setLoadError(true);
        });
    }, 0);

    return () => {
      cancelled = true;
      window.clearTimeout(timeoutId);
    };
  }, [auth.profile]);

  const selectedRow = React.useMemo(
    () => rows?.find((row) => row.pkey === selectedPkey) ?? null,
    [rows, selectedPkey],
  );
  const selectedItemId = selectedRow?.item_id ?? null;

  React.useEffect(() => {
    let cancelled = false;
    // Deferred like the list effect: no synchronous setState in the body.
    const timeoutId = window.setTimeout(() => {
      if (!selectedItemId) {
        setNews(null);
        return;
      }

      setNews(null);
      fetchBackendWithAuth<{ data?: { News?: NewsRow[] } | null }>(
        `/news/analysis/${encodeURIComponent(selectedItemId)}`,
      )
        .then((response) => {
          if (cancelled) {
            return;
          }
          const data = unwrapBackendData<{ News?: NewsRow[] } | null>(
            response,
          );
          const list = (data?.News ?? [])
            .slice()
            .sort(
              (a, b) =>
                new Date(b.created_at ?? 0).getTime() -
                new Date(a.created_at ?? 0).getTime(),
            );
          setNews(list);
        })
        .catch((error) => {
          if (cancelled) {
            return;
          }
          console.error(error);
          setNews([]);
        });
    }, 0);

    return () => {
      cancelled = true;
      window.clearTimeout(timeoutId);
    };
  }, [selectedItemId]);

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
    const isDiscount =
      row.criteria_type.startsWith("percent_") ||
      row.criteria_type.startsWith("dollar_");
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
        ? isDiscount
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
      <main
        data-component="UserWatchlistPage"
        className="mx-auto w-full max-w-3xl px-4 py-10"
      >
        <p className="text-sm text-slate-600">{messages.signInPrompt}</p>
        <Link
          href="/login"
          className="mt-3 inline-block text-sm font-medium text-[#007c83] hover:underline"
        >
          {common.header.openLogin}
        </Link>
      </main>
    );
  }

  const latestNews = news && news.length > 0 ? news[0] : null;

  return (
    <main
      data-component="UserWatchlistPage"
      className="mx-auto w-full max-w-6xl px-4 py-8"
    >
      <h1 className="text-2xl font-semibold text-slate-900">
        {messages.title}
      </h1>

      {loadError ? (
        <p className="mt-4 text-sm text-rose-600" role="alert">
          {messages.loadError}
        </p>
      ) : rows === null ? (
        <div
          className="mt-6 h-40 animate-pulse rounded-[var(--sm-radius-lg)] bg-slate-100"
          aria-busy="true"
        />
      ) : rows.length === 0 ? (
        <p className="mt-4 text-sm text-slate-600">{messages.empty}</p>
      ) : (
        <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,20rem)_minmax(0,1fr)]">
          <aside className="space-y-2" aria-label={messages.title}>
            {rows.map((row) => (
              <button
                key={row.pkey}
                type="button"
                onClick={() => setSelectedPkey(row.pkey)}
                aria-pressed={row.pkey === selectedPkey}
                className={[
                  "block w-full rounded-[var(--sm-radius-md)] border px-4 py-3 text-left transition",
                  row.pkey === selectedPkey
                    ? "border-[#007c83] bg-[#f0fafa]"
                    : "border-slate-200 bg-white hover:border-slate-300",
                ].join(" ")}
              >
                <span className="block truncate text-sm font-semibold text-slate-900">
                  {row.Item?.name ?? row.item_id ?? "—"}
                </span>
                <span className="mt-1 block text-xs text-slate-500">
                  {describeCriteria(row)}
                </span>
                <span className="mt-2 flex flex-wrap gap-2 text-[11px]">
                  <span
                    className={
                      row.enabled
                        ? "rounded-full bg-emerald-50 px-2 py-0.5 text-emerald-700"
                        : "rounded-full bg-slate-100 px-2 py-0.5 text-slate-500"
                    }
                  >
                    {row.enabled ? messages.alertsOn : messages.alertsOff}
                  </span>
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-slate-600">
                    {frequencyLabel(row)}
                  </span>
                </span>
              </button>
            ))}
          </aside>          <section>
            {selectedRow && selectedItemId ? (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-base font-semibold text-slate-900">
                    {messages.newsHeading}
                  </h2>
                  {latestNews ? (
                    <Link
                      href={`/news-detail/${encodeURIComponent(latestNews.pkey)}`}
                      className="max-w-[60%] truncate text-sm text-[#007c83] hover:underline"
                    >
                      {messages.latestUpdate}: {latestNews.title}
                    </Link>
                  ) : null}
                </div>

                {news === null ? (
                  <div
                    className="mt-4 h-24 animate-pulse rounded-[var(--sm-radius-md)] bg-slate-100"
                    aria-busy="true"
                  />
                ) : news.length === 0 ? (
                  <p className="mt-4 text-sm text-slate-600">
                    {messages.noNews}
                  </p>
                ) : (
                  <>
                    <table className="mt-4 w-full text-left text-sm">
                      <thead>
                        <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
                          <th className="py-2 pr-3 font-medium">
                            {messages.colDeal}
                          </th>
                          <th className="py-2 pr-3 font-medium">
                            {messages.colPrice}
                          </th>
                          <th className="py-2 font-medium">
                            {messages.colPosted}
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {news.map((entry) => (
                          <tr
                            key={entry.pkey}
                            className="border-b border-slate-100"
                          >
                            <td className="max-w-[24rem] truncate py-2 pr-3">
                              <Link
                                href={`/news-detail/${encodeURIComponent(entry.pkey)}`}
                                className="text-[#007c83] hover:underline"
                              >
                                {entry.title}
                              </Link>
                            </td>
                            <td className="py-2 pr-3 text-slate-700">
                              ${effectivePrice(entry).toFixed(2)}
                            </td>
                            <td className="py-2 text-slate-500">
                              {formatDate(entry.created_at, locale)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>

                    <div className="mt-6">
                      <ModernChartSurface
                        option={chartOption}
                        height={320}
                        emptyMessage={messages.noNews}
                      />
                    </div>
                  </>
                )}
              </>
            ) : null}
          </section>
        </div>
      )}
    </main>
  );
}