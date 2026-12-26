"use client";

import type { ReactNode } from "react";
import Link from "next/link";

import { computeSavingsPercent } from "@/components/page/news/news-feed-item";
import {
  formatPrice,
  formatRelativeDate,
  readNumber,
} from "@/components/page/shared/entity-detail-format";
import { useLocaleOrDefault } from "@/components/providers/locale-provider";
import { formatMessage } from "@/i18n/format";
import { getEntityDetailMessages } from "@/i18n/get-entity-detail-messages";
import {
  resolveEntityId,
  resolveEntityTitle,
  resolveNestedEntity,
  type EntityRecord,
} from "@/lib/stingy-mouse-api";

export function readEntityNumericField(news: EntityRecord, field: "price" | "formal_price") {
  const raw = news[field];
  return readNumber(typeof raw === "string" ? raw.trim() || null : raw);
}

export type SummaryMetric = {
  label: string;
  value: ReactNode;
  tone?: "default" | "emerald" | "link";
};

const TONE_CLASS: Record<NonNullable<SummaryMetric["tone"]>, string> = {
  default: "text-[var(--sm-text)]",
  emerald: "text-[var(--sm-accent-emerald)]",
  link: "text-[var(--sm-link)]",
};

export function MetricSummaryStrip({ metrics }: { metrics: SummaryMetric[] }) {
  return (
    <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {metrics.map((metric) => (
        <div
          key={metric.label}
          className="rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] px-3.5 py-2.5"
        >
          <dt className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--sm-text-muted)]">
            {metric.label}
          </dt>
          <dd
            className={`sm-numeral mt-0.5 text-lg font-bold ${TONE_CLASS[metric.tone ?? "default"]}`}
          >
            {metric.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function RelatedEntityLink({
  entity,
  route,
}: {
  entity: EntityRecord | null;
  route: "item-detail" | "site-detail";
}) {
  const name = entity ? resolveEntityTitle(entity, "") : "";
  const id = entity ? resolveEntityId(entity, "") : "";

  return name && id ? (
    <Link
      href={`/${route}/${encodeURIComponent(id)}`}
      prefetch={false}
      className="text-[var(--sm-link)] hover:underline"
    >
      {name}
    </Link>
  ) : (
    name || "—"
  );
}

type EntityNewsTableProps = {
  items: EntityRecord[];
  regionLabel: string;
  showSeller?: boolean;
};

export function EntityNewsTable({
  items,
  regionLabel,
  showSeller = false,
}: EntityNewsTableProps) {
  const locale = useLocaleOrDefault();
  const tableCopy = getEntityDetailMessages(locale).newsTable;

  return (
    <div
      role="region"
      aria-label={regionLabel}
      className="min-w-0 overflow-x-auto rounded-[var(--sm-radius-lg)] border border-[var(--sm-border)] bg-[var(--sm-surface)]"
    >
      <table
        aria-label={tableCopy.tableAria}
        className="w-full min-w-96 border-collapse text-left text-sm"
      >
        <thead className="border-b border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] text-xs text-[var(--sm-text-secondary)]">
          <tr>
            <th scope="col" className="px-2.5 py-2.5 font-semibold sm:px-4">
              {tableCopy.titleCol}
            </th>
            <th
              scope="col"
              className={`${showSeller ? "w-[27%]" : "w-[26%]"} px-2 py-2.5 font-semibold sm:px-4`}
            >
              {tableCopy.itemCol}
            </th>
            {showSeller ? (
              <th scope="col" className="w-[18%] px-2 py-2.5 font-semibold sm:px-4">
                {tableCopy.sellerCol}
              </th>
            ) : null}
            <th
              scope="col"
              className="w-px px-2.5 py-2.5 text-right font-semibold sm:px-4"
            >
              {tableCopy.priceCol}
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[var(--sm-border-subtle)]">
          {items.map((news, index) => {
            const newsId = resolveEntityId(news, "");
            const title = resolveEntityTitle(news, tableCopy.newsFallback);
            const price = readEntityNumericField(news, "price");
            const formalPrice = readEntityNumericField(news, "formal_price");
            const savingsPercent = computeSavingsPercent(price, formalPrice);
            const postedLabel =
              typeof news.created_at === "string"
                ? formatRelativeDate(news.created_at)
                : null;

            return (
              <tr
                key={newsId || `news-${index + 1}`}
                className="hover:bg-[var(--sm-surface-subtle)]/60"
              >
                <td className="px-2.5 py-3 align-top font-medium wrap-anywhere sm:px-4">
                  <div className="space-y-1">
                    <div>
                      {newsId ? (
                        <Link
                          href={`/news-detail/${encodeURIComponent(newsId)}`}
                          prefetch={false}
                          className="text-[var(--sm-link)] hover:underline"
                        >
                          {title}
                        </Link>
                      ) : (
                        title
                      )}
                    </div>
                    {savingsPercent || postedLabel ? (
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--sm-text-muted)]">
                        {savingsPercent ? (
                          <span className="inline-flex rounded-[var(--sm-radius-pill)] bg-[var(--sm-surface-tint)] px-2 py-0.5 text-[11px] font-bold text-[var(--sm-accent-emerald)]">
                            -{savingsPercent}%
                          </span>
                        ) : null}
                        {postedLabel ? (
                          <span>
                            {formatMessage(tableCopy.postedPrefix, {
                              date: postedLabel,
                            })}
                          </span>
                        ) : null}
                      </div>
                    ) : null}
                  </div>
                </td>
                <td className="px-2 py-3 align-top wrap-anywhere text-[var(--sm-text-secondary)] sm:px-4">
                  <RelatedEntityLink
                    entity={resolveNestedEntity(news, "Item")}
                    route="item-detail"
                  />
                </td>
                {showSeller ? (
                  <td className="px-2 py-3 align-top wrap-anywhere text-[var(--sm-text-secondary)] sm:px-4">
                    <RelatedEntityLink
                      entity={resolveNestedEntity(news, "Site")}
                      route="site-detail"
                    />
                  </td>
                ) : null}
                <td className="sm-numeral px-2.5 py-3 text-right align-top font-semibold whitespace-nowrap sm:px-4">
                  <div className="flex flex-col items-end">
                    <span>
                      {(Number.isFinite(price) ? formatPrice(price) : null) ?? "—"}
                    </span>
                    {formalPrice !== null &&
                    price !== null &&
                    formalPrice > price ? (
                      <span className="text-xs font-normal text-[var(--sm-text-muted)] line-through">
                        {formatPrice(formalPrice)}
                      </span>
                    ) : null}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
