"use client";

import { Pagination } from "antd";
import Link from "next/link";
import * as React from "react";

import { AppButtonLink } from "@/components/page/shared/app-button-link";
import { AppEmpty } from "@/components/page/shared/app-empty";
import { EmptyStateCard } from "@/components/page/shared/empty-state-card";
import {
  effectivePrice,
  formatDate,
} from "@/components/page/shared/watchlist-format";

export function WatchlistSignIn({
  dataComponent,
  prompt,
  openLogin,
}: {
  dataComponent: string;
  prompt: string;
  openLogin: string;
}) {
  return (
    <div
      data-component={dataComponent}
      className="mx-auto w-full max-w-2xl py-8"
    >
      <EmptyStateCard
        action={
          <AppButtonLink href="/login" type="primary" size="large">
            {openLogin}
          </AppButtonLink>
        }
      >
        <h1 className="text-lg font-semibold text-[var(--sm-text)]">
          {prompt}
        </h1>
      </EmptyStateCard>
    </div>
  );
}

export function WatchlistMasterDetailLayout<
  TRow extends { pkey: string; enabled: boolean },
>({
  dataComponent,
  title,
  loadError,
  loadErrorText,
  emptyText,
  rows,
  paginatedRows,
  selectedPkey,
  onSelectRow,
  activeAlertsCount,
  alertsOnLabel,
  alertsOffLabel,
  getRowTitle,
  describeCriteria,
  frequencyLabel,
  pageSize,
  currentPage,
  onPageChange,
  children,
}: {
  dataComponent: string;
  title: string;
  loadError: boolean;
  loadErrorText: string;
  emptyText: string;
  rows: readonly TRow[] | null;
  paginatedRows: readonly TRow[] | null;
  selectedPkey: string | null;
  onSelectRow: (pkey: string) => void;
  activeAlertsCount: number;
  alertsOnLabel: string;
  alertsOffLabel: string;
  getRowTitle: (row: TRow) => string;
  describeCriteria: (row: TRow) => string;
  frequencyLabel: (row: TRow) => string;
  pageSize: number;
  currentPage: number;
  onPageChange: (page: number) => void;
  children: React.ReactNode;
}) {
  return (
    <div data-component={dataComponent} className="w-full">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="m-0 text-2xl font-semibold tracking-tight text-[var(--sm-text)]">
            {title}
          </h1>
          {rows && rows.length > 0 ? (
            <div className="flex items-center gap-2 text-xs">
              <span className="sm-numeral rounded-full border border-[var(--sm-border)] bg-[var(--sm-surface)] px-2.5 py-0.5 font-medium text-[var(--sm-text-secondary)]">
                {rows.length}
              </span>
              <span className="sm-numeral rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-0.5 font-medium text-[var(--sm-accent-emerald)]">
                {activeAlertsCount} {alertsOnLabel}
              </span>
            </div>
          ) : null}
        </div>
      </div>

      {loadError ? (
        <p className="mt-4 text-sm text-[var(--sm-accent-coral)]" role="alert">
          {loadErrorText}
        </p>
      ) : rows === null ? (
        <div
          className="mt-6 grid gap-6 lg:grid-cols-[19rem_minmax(0,1fr)]"
          aria-busy="true"
        >
          <div className="h-80 animate-pulse rounded-[var(--sm-radius-lg)] bg-[var(--sm-surface-subtle)]" />
          <div className="h-80 animate-pulse rounded-[var(--sm-radius-lg)] bg-[var(--sm-surface-subtle)]" />
        </div>
      ) : rows.length === 0 ? (
        <EmptyStateCard className="mt-6">{emptyText}</EmptyStateCard>
      ) : (
        <div className="mt-6 grid items-start gap-6 lg:grid-cols-[19rem_minmax(0,1fr)]">
          <aside
            aria-label={title}
            className="sm-card overflow-hidden lg:sticky lg:top-20"
          >
            <div className="divide-y divide-[var(--sm-border-subtle)]">
              {paginatedRows?.map((row) => {
                const selected = row.pkey === selectedPkey;
                return (
                  <button
                    key={row.pkey}
                    type="button"
                    onClick={() => onSelectRow(row.pkey)}
                    aria-pressed={selected}
                    className={[
                      "group block w-full cursor-pointer border-l-[3px] px-3.5 py-3 text-left transition-colors",
                      selected
                        ? "border-l-[var(--sm-primary)] bg-[var(--sm-surface-tint)]/75"
                        : "border-l-transparent bg-transparent hover:bg-[var(--sm-surface-subtle)]/75",
                    ].join(" ")}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span
                        className={[
                          "min-w-0 flex-1 truncate text-sm font-semibold",
                          selected
                            ? "text-[var(--sm-link)]"
                            : "text-[var(--sm-text)] group-hover:text-[var(--sm-link)]",
                        ].join(" ")}
                      >
                        {getRowTitle(row)}
                      </span>
                      <span
                        className={[
                          "shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-medium leading-tight",
                          row.enabled
                            ? "bg-emerald-500/12 text-[var(--sm-accent-emerald)]"
                            : "bg-[var(--sm-surface-subtle)] text-[var(--sm-text-muted)]",
                        ].join(" ")}
                      >
                        {row.enabled ? alertsOnLabel : alertsOffLabel}
                      </span>
                    </div>
                    <div className="mt-1 flex items-center justify-between gap-2 text-xs text-[var(--sm-text-muted)]">
                      <span className="min-w-0 truncate">
                        {describeCriteria(row)}
                      </span>
                      <span className="shrink-0 text-[11px] opacity-85">
                        {frequencyLabel(row)}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            {rows.length > pageSize ? (
              <div className="flex justify-center border-t border-[var(--sm-border-subtle)] bg-[var(--sm-surface-subtle)]/40 px-3 py-2.5">
                <Pagination
                  size="small"
                  current={currentPage}
                  pageSize={pageSize}
                  total={rows.length}
                  showSizeChanger={false}
                  onChange={onPageChange}
                />
              </div>
            ) : null}
          </aside>

          <section className="min-w-0 space-y-5">{children}</section>
        </div>
      )}
    </div>
  );
}

export function WatchlistShell({
  dataComponent,
  title,
  loadError,
  rows,
  loadErrorText,
  emptyText,
  list,
  detail,
}: {
  dataComponent: string;
  title: string;
  loadError: boolean;
  rows: readonly { pkey: string }[] | null;
  loadErrorText: string;
  emptyText: string;
  list: React.ReactNode;
  detail: React.ReactNode;
}) {
  return (
    <div
      data-component={dataComponent}
      className="mx-auto w-full max-w-6xl px-4 py-8"
    >
      <h1 className="text-2xl font-semibold text-[var(--sm-text)]">{title}</h1>

      {loadError ? (
        <p className="mt-4 text-sm text-[var(--sm-accent-coral)]" role="alert">
          {loadErrorText}
        </p>
      ) : rows === null ? (
        <div
          className="mt-6 h-40 animate-pulse rounded-[var(--sm-radius-lg)] bg-[var(--sm-surface-subtle)]"
          aria-busy="true"
        />
      ) : rows.length === 0 ? (
        <EmptyStateCard className="mt-6">{emptyText}</EmptyStateCard>
      ) : (
        <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,20rem)_minmax(0,1fr)]">
          <aside className="space-y-2" aria-label={title}>
            {list}
          </aside>
          <section>{detail}</section>
        </div>
      )}
    </div>
  );
}

export function WatchlistRowButton({
  selected,
  onSelect,
  title,
  subtitle,
  enabled,
  alertsOn,
  alertsOff,
  frequency,
}: {
  selected: boolean;
  onSelect: () => void;
  title: string;
  subtitle?: string | null;
  enabled: boolean;
  alertsOn: string;
  alertsOff: string;
  frequency: string;
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      className={[
        "block w-full rounded-[var(--sm-radius-md)] border px-4 py-3 text-left transition",
        selected
          ? "border-[var(--sm-primary)] bg-[var(--sm-surface-tint)]"
          : "border-[var(--sm-border)] bg-[var(--sm-surface)] hover:border-[var(--sm-border-strong)]",
      ].join(" ")}
    >
      <span className="block truncate text-sm font-semibold text-[var(--sm-text)]">
        {title}
      </span>
      {subtitle ? (
        <span className="mt-1 block text-xs text-[var(--sm-text-muted)]">
          {subtitle}
        </span>
      ) : null}
      <WatchListBadges
        enabled={enabled}
        alertsOn={alertsOn}
        alertsOff={alertsOff}
        frequency={frequency}
      />
    </button>
  );
}

export function WatchListBadges({
  enabled,
  alertsOn,
  alertsOff,
  frequency,
}: {
  enabled: boolean;
  alertsOn: string;
  alertsOff: string;
  frequency: string;
}) {
  return (
    <span className="mt-2 flex flex-wrap gap-2 text-[11px]">
      <span
        className={
          enabled
            ? "rounded-full border border-emerald-500/25 bg-emerald-500/12 px-2 py-0.5 font-medium text-[var(--sm-accent-emerald)]"
            : "rounded-full border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] px-2 py-0.5 text-[var(--sm-text-muted)]"
        }
      >
        {enabled ? alertsOn : alertsOff}
      </span>
      <span className="rounded-full border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] px-2 py-0.5 text-[var(--sm-text-secondary)]">
        {frequency}
      </span>
    </span>
  );
}

export type WatchNewsEntry = {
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

export function WatchNewsSection({
  headingTag = "h2",
  heading,
  latestNews,
  latestUpdateText,
  news,
  noNewsText,
  dealLabel,
  siteLabel,
  priceLabel,
  postedLabel,
  locale,
  buyQuantityHint,
  controls,
  tableFooter,
  afterTable,
}: {
  headingTag?: "h2" | "h3";
  heading: string;
  latestNews: { pkey: string; title: string } | null;
  latestUpdateText: string;
  news: WatchNewsEntry[] | null;
  noNewsText: string;
  dealLabel: string;
  siteLabel?: string;
  priceLabel: string;
  postedLabel: string;
  locale: string;
  buyQuantityHint?: (count: number) => string;
  controls?: React.ReactNode;
  tableFooter?: React.ReactNode;
  afterTable?: React.ReactNode;
}) {
  const Heading = headingTag;
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-3">
          <Heading className="text-base font-semibold text-[var(--sm-text)]">
            {heading}
          </Heading>
          {controls}
        </div>
        {latestNews ? (
          <Link
            href={`/news-detail/${encodeURIComponent(latestNews.pkey)}`}
            className="max-w-[60%] truncate text-sm text-[var(--sm-link)] hover:underline"
          >
            {latestUpdateText}: {latestNews.title}
          </Link>
        ) : null}
      </div>

      {news === null ? (
        <div
          className="mt-4 h-24 animate-pulse rounded-[var(--sm-radius-md)] bg-[var(--sm-surface-subtle)]"
          aria-busy="true"
        />
      ) : news.length === 0 ? (
        <div className="mt-4 py-4">
          <AppEmpty description={noNewsText} />
        </div>
      ) : (
        <>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[32rem] text-left text-sm">
              <thead>
                <tr className="border-b border-[var(--sm-border)] text-xs uppercase tracking-wide text-[var(--sm-text-muted)]">
                  <th className="py-2 pr-3 font-medium">{dealLabel}</th>
                  {siteLabel ? (
                    <th className="py-2 pr-3 font-medium">{siteLabel}</th>
                  ) : null}
                  <th className="py-2 pr-3 font-medium">{priceLabel}</th>
                  <th className="py-2 font-medium">{postedLabel}</th>
                </tr>
              </thead>
              <tbody>
                {news.map((entry) => (
                  <tr key={entry.pkey} className="border-b border-[var(--sm-border-subtle)]">
                    <td className="max-w-[24rem] truncate py-2 pr-3">
                      <Link
                        href={`/news-detail/${encodeURIComponent(entry.pkey)}`}
                        className="text-[var(--sm-link)] hover:underline"
                      >
                        {entry.title}
                      </Link>
                    </td>
                    {siteLabel ? (
                      <td className="max-w-[10rem] truncate py-2 pr-3 text-[var(--sm-text-secondary)]">
                        {entry.Site?.name ?? "—"}
                      </td>
                    ) : null}
                    <td className="py-2 pr-3 text-[var(--sm-text)]">
                      ${effectivePrice(entry).toFixed(2)}
                      {entry.bulk_deal &&
                      typeof entry.bulk_quantity === "number" &&
                      buyQuantityHint ? (
                        <span className="ml-1 text-xs text-[var(--sm-text-muted)]">
                          {buyQuantityHint(entry.bulk_quantity)}
                        </span>
                      ) : null}
                    </td>
                    <td className="py-2 text-[var(--sm-text-muted)]">
                      {formatDate(entry.created_at, locale)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {tableFooter}
          {afterTable}
        </>
      )}
    </>
  );
}