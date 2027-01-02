"use client";

import { Pagination } from "antd";
import Link from "next/link";
import * as React from "react";

import { AppButtonLink } from "@/components/page/shared/app-button-link";
import { AppEmpty } from "@/components/page/shared/app-empty";
import { EmptyStateCard } from "@/components/page/shared/empty-state-card";
import { EntityImage } from "@/components/page/shared/entity-image";
import {
  effectivePrice,
  formatDate,
} from "@/components/page/shared/watchlist-format";

export function AlertStatusPill({
  active,
  label,
  size = "xs",
}: {
  active: boolean;
  label: string;
  size?: "xs" | "sm";
}) {
  return (
    <span
      className={[
        "inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border font-semibold tracking-tight",
        size === "sm"
          ? "px-2.5 py-0.5 text-[11px] leading-4"
          : "px-2 py-0.5 text-[10px] leading-tight",
        active
          ? "border-emerald-500/35 bg-emerald-500/12 text-emerald-700 dark:border-emerald-400/30 dark:bg-emerald-400/12 dark:text-emerald-300"
          : "border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] text-[var(--sm-text-muted)]",
      ].join(" ")}
    >
      <span
        aria-hidden="true"
        className={[
          "h-1.5 w-1.5 shrink-0 rounded-full",
          active
            ? "bg-emerald-500 shadow-[0_0_6px_rgba(16,185,129,0.55)]"
            : "bg-[var(--sm-text-muted)]/55",
        ].join(" ")}
      />
      {label}
    </span>
  );
}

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
  TRow extends { pkey: string; enabled?: boolean },
>({
  dataComponent,
  title,
  embedded = false,
  showAlertBadges = true,
  loadError,
  loadErrorText,
  emptyText,
  rows,
  paginatedRows,
  selectedPkey,
  onSelectRow,
  activeAlertsCount = 0,
  alertsOnLabel = "",
  alertsOffLabel = "",
  getRowTitle,
  getRowImage,
  rowImageFallback,
  describeCriteria,
  frequencyLabel,
  pageSize,
  currentPage,
  onPageChange,
  children,
}: {
  dataComponent: string;
  title: string;
  embedded?: boolean;
  showAlertBadges?: boolean;
  loadError: boolean;
  loadErrorText: string;
  emptyText: string;
  rows: readonly TRow[] | null;
  paginatedRows: readonly TRow[] | null;
  selectedPkey: string | null;
  onSelectRow: (pkey: string) => void;
  activeAlertsCount?: number;
  alertsOnLabel?: string;
  alertsOffLabel?: string;
  getRowTitle: (row: TRow) => string;
  getRowImage?: (row: TRow) => string | null;
  rowImageFallback?: React.ReactNode;
  describeCriteria?: (row: TRow) => string;
  frequencyLabel?: (row: TRow) => string;
  pageSize: number;
  currentPage: number;
  onPageChange: (page: number) => void;
  children: React.ReactNode;
}) {
  const summaryBadges =
    rows && rows.length > 0 ? (
      <div className="flex items-center gap-2 text-xs">
        <span className="sm-numeral rounded-full border border-[var(--sm-border)] bg-[var(--sm-surface)] px-2.5 py-0.5 font-medium text-[var(--sm-text-secondary)]">
          {rows.length}
        </span>
        {showAlertBadges ? (
          <AlertStatusPill
            active={activeAlertsCount > 0}
            label={`${activeAlertsCount} ${alertsOnLabel}`}
            size="sm"
          />
        ) : null}
      </div>
    ) : null;

  return (
    <div data-component={dataComponent} className="w-full">
      {embedded ? (
        summaryBadges ? (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            {summaryBadges}
          </div>
        ) : null
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="m-0 text-2xl font-semibold tracking-tight text-[var(--sm-text)]">
              {title}
            </h1>
            {summaryBadges}
          </div>
        </div>
      )}

      {loadError ? (
        <p className="mt-4 text-sm text-[var(--sm-accent-coral)]" role="alert">
          {loadErrorText}
        </p>
      ) : rows === null ? (
        <div
          className={
            embedded
              ? "grid gap-6 lg:grid-cols-[19rem_minmax(0,1fr)]"
              : "mt-6 grid gap-6 lg:grid-cols-[19rem_minmax(0,1fr)]"
          }
          aria-busy="true"
        >
          <div className="h-80 animate-pulse rounded-[var(--sm-radius-lg)] bg-[var(--sm-surface-subtle)]" />
          <div className="h-80 animate-pulse rounded-[var(--sm-radius-lg)] bg-[var(--sm-surface-subtle)]" />
        </div>
      ) : rows.length === 0 ? (
        <EmptyStateCard className={embedded ? "mt-2" : "mt-6"}>
          {emptyText}
        </EmptyStateCard>
      ) : (
        <div
          className={
            embedded
              ? "grid items-start gap-6 lg:grid-cols-[19rem_minmax(0,1fr)]"
              : "mt-6 grid items-start gap-6 lg:grid-cols-[19rem_minmax(0,1fr)]"
          }
        >
          <aside
            aria-label={title}
            className="sm-card overflow-hidden lg:sticky lg:top-20"
          >
            <div className="divide-y divide-[var(--sm-border-subtle)]">
              {paginatedRows?.map((row) => {
                const selected = row.pkey === selectedPkey;
                const rowTitle = getRowTitle(row);
                const rowImage = getRowImage?.(row) ?? null;
                const criteriaText = describeCriteria?.(row) ?? "";
                const freqText = frequencyLabel?.(row) ?? "";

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
                    <div className="flex items-center gap-2.5">
                      {getRowImage ? (
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-[var(--sm-radius-sm)] border border-[var(--sm-border)] bg-[var(--sm-surface)] p-0.5">
                          <EntityImage
                            src={rowImage}
                            alt={rowTitle}
                            width={32}
                            height={32}
                            className="h-full w-full object-contain"
                            unoptimized
                            fallback={rowImageFallback}
                          />
                        </div>
                      ) : null}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <span
                            className={[
                              "min-w-0 flex-1 truncate text-sm font-semibold",
                              selected
                                ? "text-[var(--sm-link)]"
                                : "text-[var(--sm-text)] group-hover:text-[var(--sm-link)]",
                            ].join(" ")}
                          >
                            {rowTitle}
                          </span>
                          {showAlertBadges ? (
                            <AlertStatusPill
                              active={Boolean(row.enabled)}
                              label={row.enabled ? alertsOnLabel : alertsOffLabel}
                              size="xs"
                            />
                          ) : null}
                        </div>
                        {criteriaText || freqText ? (
                          <div className="mt-1 flex items-center justify-between gap-2 text-xs text-[var(--sm-text-muted)]">
                            <span className="min-w-0 truncate">
                              {criteriaText}
                            </span>
                            {freqText ? (
                              <span className="shrink-0 text-[11px] opacity-85">
                                {freqText}
                              </span>
                            ) : null}
                          </div>
                        ) : null}
                      </div>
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
      <AlertStatusPill
        active={enabled}
        label={enabled ? alertsOn : alertsOff}
        size="sm"
      />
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

export function WatchlistDealKpiStrip({
  latestNews,
  priceRange,
  totalDeals,
  dealsSubtitle,
  latestPriceLabel,
  latestUpdateLabel,
  minPriceLabel,
  maxPriceLabel,
  trackedDealsLabel,
  withBottomBorder = false,
}: {
  latestNews: WatchNewsEntry | null;
  priceRange: { min: number; max: number };
  totalDeals: number;
  dealsSubtitle?: string | null;
  latestPriceLabel: string;
  latestUpdateLabel: string;
  minPriceLabel: string;
  maxPriceLabel: string;
  trackedDealsLabel: string;
  withBottomBorder?: boolean;
}) {
  return (
    <div
      className={[
        "grid grid-cols-2 divide-y divide-[var(--sm-border-subtle)] bg-[var(--sm-surface-subtle)]/35 sm:grid-cols-4 sm:divide-x sm:divide-y-0",
        withBottomBorder ? "border-b border-[var(--sm-border-subtle)]" : "",
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <div className="min-w-0 px-4 py-3">
        <div className="text-[11px] font-medium uppercase tracking-wide text-[var(--sm-text-muted)]">
          {latestPriceLabel}
        </div>
        <div className="sm-numeral mt-0.5 text-lg font-semibold text-[var(--sm-text)]">
          {latestNews ? `$${effectivePrice(latestNews).toFixed(2)}` : "—"}
        </div>
        {latestNews ? (
          <Link
            href={`/news-detail/${encodeURIComponent(latestNews.pkey)}`}
            className="mt-0.5 block truncate text-[11px] text-[var(--sm-link)] hover:underline"
          >
            {latestUpdateLabel}: {latestNews.title}
          </Link>
        ) : null}
      </div>

      <div className="px-4 py-3">
        <div className="text-[11px] font-medium uppercase tracking-wide text-[var(--sm-text-muted)]">
          {minPriceLabel}
        </div>
        <div className="sm-numeral mt-0.5 text-lg font-semibold text-emerald-700 dark:text-emerald-300">
          ${priceRange.min.toFixed(2)}
        </div>
      </div>

      <div className="px-4 py-3">
        <div className="text-[11px] font-medium uppercase tracking-wide text-[var(--sm-text-muted)]">
          {maxPriceLabel}
        </div>
        <div className="sm-numeral mt-0.5 text-lg font-semibold text-amber-700 dark:text-amber-300">
          ${priceRange.max.toFixed(2)}
        </div>
      </div>

      <div className="min-w-0 px-4 py-3">
        <div className="text-[11px] font-medium uppercase tracking-wide text-[var(--sm-text-muted)]">
          {trackedDealsLabel}
        </div>
        <div className="sm-numeral mt-0.5 text-lg font-semibold text-[var(--sm-text)]">
          {totalDeals}
        </div>
        {dealsSubtitle ? (
          <div className="mt-0.5 truncate text-[11px] text-[var(--sm-text-muted)]">
            {dealsSubtitle}
          </div>
        ) : null}
      </div>
    </div>
  );
}

export function WatchlistDealsTableCard({
  heading,
  totalCount,
  rows,
  colDeal,
  colSite,
  colPrice,
  colPosted,
  locale,
  buyQuantityHint,
  hoveredNewsId,
  pageSize,
  currentPage,
  onPageChange,
}: {
  heading: string;
  totalCount: number;
  rows: readonly WatchNewsEntry[];
  colDeal: string;
  colSite?: string;
  colPrice: string;
  colPosted: string;
  locale: string;
  buyQuantityHint?: (count: number) => string;
  hoveredNewsId?: string | null;
  pageSize: number;
  currentPage: number;
  onPageChange: (page: number) => void;
}) {
  return (
    <div className="sm-card overflow-hidden">
      <div className="flex items-center justify-between gap-2 border-b border-[var(--sm-border-subtle)] px-5 py-3.5">
        <h2 className="m-0 text-sm font-semibold text-[var(--sm-text)]">
          {heading}
        </h2>
        <span className="sm-numeral rounded-full border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] px-2 py-0.5 text-[11px] font-medium text-[var(--sm-text-secondary)]">
          {totalCount}
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-[var(--sm-border-subtle)] bg-[var(--sm-surface-subtle)]/50 text-[11px] uppercase tracking-wide text-[var(--sm-text-muted)]">
              <th className="py-2.5 pl-5 pr-3 font-medium">{colDeal}</th>
              {colSite ? (
                <th className="py-2.5 pr-3 font-medium">{colSite}</th>
              ) : null}
              <th className="py-2.5 pr-3 text-right font-medium">{colPrice}</th>
              <th className="py-2.5 pl-3 pr-5 text-right font-medium">
                {colPosted}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--sm-border-subtle)]">
            {rows.map((entry) => {
              const isHighlighted =
                Boolean(hoveredNewsId) && entry.pkey === hoveredNewsId;
              return (
                <tr
                  key={entry.pkey}
                  data-highlighted={isHighlighted ? "true" : undefined}
                  className={[
                    "transition-colors",
                    isHighlighted
                      ? "bg-[var(--sm-surface-tint)] ring-1 ring-inset ring-[var(--sm-primary)]/40"
                      : "hover:bg-[var(--sm-surface-subtle)]/45",
                  ].join(" ")}
                >
                  <td
                    className={[
                      colSite ? "max-w-[22rem]" : "max-w-[26rem]",
                      "truncate py-2.5 pr-3",
                      hoveredNewsId !== undefined
                        ? [
                            "border-l-[3px] pl-4",
                            isHighlighted
                              ? "border-l-[var(--sm-primary)]"
                              : "border-l-transparent",
                          ].join(" ")
                        : "pl-5",
                    ].join(" ")}
                  >
                    <Link
                      href={`/news-detail/${encodeURIComponent(entry.pkey)}`}
                      className="font-medium text-[var(--sm-link)] hover:underline"
                    >
                      {entry.title}
                    </Link>
                  </td>
                  {colSite ? (
                    <td className="max-w-[10rem] truncate py-2.5 pr-3">
                      {entry.Site?.name ? (
                        <span className="inline-block max-w-full truncate rounded bg-[var(--sm-surface-subtle)] px-2 py-0.5 text-xs text-[var(--sm-text-secondary)]">
                          {entry.Site.name}
                        </span>
                      ) : (
                        <span className="text-[var(--sm-text-muted)]">—</span>
                      )}
                    </td>
                  ) : null}
                  <td className="sm-numeral whitespace-nowrap py-2.5 pr-3 text-right font-semibold text-[var(--sm-text)]">
                    ${effectivePrice(entry).toFixed(2)}
                    {entry.bulk_deal &&
                    typeof entry.bulk_quantity === "number" &&
                    buyQuantityHint ? (
                      <span className="ml-1 text-xs font-normal text-[var(--sm-text-muted)]">
                        {buyQuantityHint(entry.bulk_quantity)}
                      </span>
                    ) : null}
                  </td>
                  <td className="whitespace-nowrap py-2.5 pl-3 pr-5 text-right text-xs text-[var(--sm-text-muted)]">
                    {formatDate(entry.created_at, locale)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {totalCount > pageSize ? (
        <div className="flex justify-end border-t border-[var(--sm-border-subtle)] bg-[var(--sm-surface-subtle)]/30 px-5 py-3">
          <Pagination
            size="small"
            current={currentPage}
            pageSize={pageSize}
            total={totalCount}
            showSizeChanger={false}
            onChange={onPageChange}
          />
        </div>
      ) : null}
    </div>
  );
}

export function WatchlistEntityAlertHeader({
  href,
  title,
  alertsEnabled,
  alertsOnLabel,
  alertsOffLabel,
  criteriaText,
  frequencyText,
  actions,
}: {
  href: string;
  title: string;
  alertsEnabled: boolean;
  alertsOnLabel: string;
  alertsOffLabel: string;
  criteriaText: string;
  frequencyText?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--sm-border-subtle)] px-5 py-4">
      <div className="min-w-0 flex-1">
        <Link
          href={href}
          className="block truncate text-lg font-semibold text-[var(--sm-text)] hover:text-[var(--sm-link)] hover:underline"
        >
          {title}
        </Link>
        <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[var(--sm-text-muted)]">
          <AlertStatusPill
            active={alertsEnabled}
            label={alertsEnabled ? alertsOnLabel : alertsOffLabel}
            size="sm"
          />
          <span>{criteriaText}</span>
          {frequencyText ? (
            <>
              <span aria-hidden="true">·</span>
              <span>{frequencyText}</span>
            </>
          ) : null}
        </div>
      </div>

      {actions ? (
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {actions}
        </div>
      ) : null}
    </div>
  );
}

export function WatchlistEntityDealsDetail({
  header,
  news,
  priceRange,
  paginatedNews,
  emptyText,
  heading,
  latestPriceLabel,
  latestUpdateLabel,
  minPriceLabel,
  maxPriceLabel,
  trackedDealsLabel,
  colDeal,
  colSite,
  colPrice,
  colPosted,
  locale,
  buyQuantityHint,
  pageSize,
  currentPage,
  onPageChange,
}: {
  header: React.ReactNode;
  news: readonly WatchNewsEntry[] | null;
  priceRange: { min: number; max: number } | null;
  paginatedNews: readonly WatchNewsEntry[] | null;
  emptyText: string;
  heading: string;
  latestPriceLabel: string;
  latestUpdateLabel: string;
  minPriceLabel: string;
  maxPriceLabel: string;
  trackedDealsLabel: string;
  colDeal: string;
  colSite?: string;
  colPrice: string;
  colPosted: string;
  locale: string;
  buyQuantityHint?: (count: number) => string;
  pageSize: number;
  currentPage: number;
  onPageChange: (page: number) => void;
}) {
  const latestNews = news && news.length > 0 ? news[0] : null;

  return (
    <>
      <div className="sm-card overflow-hidden">
        {header}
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
            latestPriceLabel={latestPriceLabel}
            latestUpdateLabel={latestUpdateLabel}
            minPriceLabel={minPriceLabel}
            maxPriceLabel={maxPriceLabel}
            trackedDealsLabel={trackedDealsLabel}
          />
        ) : (
          <div className="px-5 py-8">
            <AppEmpty description={emptyText} />
          </div>
        )}
      </div>

      {paginatedNews && paginatedNews.length > 0 ? (
        <WatchlistDealsTableCard
          heading={heading}
          totalCount={news?.length ?? 0}
          rows={paginatedNews}
          colDeal={colDeal}
          colSite={colSite}
          colPrice={colPrice}
          colPosted={colPosted}
          locale={locale}
          buyQuantityHint={buyQuantityHint}
          pageSize={pageSize}
          currentPage={currentPage}
          onPageChange={onPageChange}
        />
      ) : null}
    </>
  );
}