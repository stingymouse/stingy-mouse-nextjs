"use client";

import { useMemo, useState } from "react";
import { SearchOutlined } from "@ant-design/icons";
import { Collapse, Input } from "antd";

import { BrandItemCardGrid } from "@/components/page/brand/brand-item-card-grid";
import {
  groupBrandFamilyItemsByYear,
  resolveInitialBrandFamilyYear,
  sortBrandFamilyItems,
  sortBrandFamilyYears,
} from "@/components/page/brand/brand-family-panel.helpers";
import { useLocaleOrDefault } from "@/components/providers/locale-provider";
import { formatMessage } from "@/i18n/format";
import { getEntityDetailMessages } from "@/i18n/get-entity-detail-messages";
import { resolveEntityTitle, type EntityRecord } from "@/lib/stingy-mouse-api";

type BrandFamilyPanelProps = {
  familyName: string | null;
  familyDescription?: string | null;
  selectedYear: string | null;
  familyItems: EntityRecord[];
};

export function BrandFamilyPanel({
  familyName,
  familyDescription = null,
  selectedYear,
  familyItems,
}: BrandFamilyPanelProps) {
  const locale = useLocaleOrDefault();
  const brandCopy = getEntityDetailMessages(locale).brandDetail;
  const [filterQuery, setFilterQuery] = useState("");
  const [activeYear, setActiveYear] = useState<string | null>(selectedYear);

  const filteredItems = useMemo(() => {
    const term = filterQuery.trim().toLowerCase();
    if (!term) {
      return familyItems;
    }
    return familyItems.filter((item) =>
      resolveEntityTitle(item, "").toLowerCase().includes(term),
    );
  }, [familyItems, filterQuery]);

  const itemsByYear = useMemo(
    () => groupBrandFamilyItemsByYear(sortBrandFamilyItems(filteredItems)),
    [filteredItems],
  );
  const years = useMemo(() => sortBrandFamilyYears(itemsByYear), [itemsByYear]);
  const resolvedYear = resolveInitialBrandFamilyYear(activeYear, itemsByYear, years);

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--sm-link)]">
            {brandCopy.selectedFamilyEyebrow}
          </p>
          <h2 className="mt-0.5 text-lg font-semibold text-[var(--sm-text)]">
            {familyName
              ? formatMessage(brandCopy.itemsInFamily, { name: familyName })
              : brandCopy.familyItems}
            <span className="sm-numeral ml-2 text-sm font-normal text-[var(--sm-text-muted)]">
              ({familyItems.length})
            </span>
          </h2>
        </div>

        {familyItems.length > 3 ? (
          <Input
            aria-label={brandCopy.filterFamilyAria}
            placeholder={brandCopy.filterFamilyPlaceholder}
            prefix={<SearchOutlined aria-hidden="true" />}
            allowClear
            value={filterQuery}
            onChange={(event) => setFilterQuery(event.target.value)}
            className="max-w-xs"
          />
        ) : null}
      </div>

      {familyDescription?.trim() ? (
        <p className="rounded-[var(--sm-radius-md)] border border-[var(--sm-border-subtle)] bg-[var(--sm-surface-subtle)] px-4 py-3 text-sm leading-6 text-[var(--sm-text-secondary)]">
          {familyDescription.trim()}
        </p>
      ) : null}

      {years.length > 1 ? (
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label={brandCopy.jumpToYearAria}>
          {years.map((year) => {
            const active = resolvedYear === year;
            const count = itemsByYear[year]?.length ?? 0;
            return (
              <button
                key={year}
                type="button"
                aria-pressed={active}
                onClick={() => setActiveYear(year)}
                className={[
                  "sm-numeral cursor-pointer rounded-[var(--sm-radius-pill)] border px-2.5 py-1 text-xs font-semibold transition",
                  active
                    ? "border-[var(--sm-brand-500)] bg-[var(--sm-surface-tint)] text-[var(--sm-link)]"
                    : "border-[var(--sm-border)] bg-[var(--sm-surface)] text-[var(--sm-text-secondary)] hover:border-[var(--sm-brand-300)] hover:text-[var(--sm-text)]",
                ].join(" ")}
              >
                {year === "Unknown" ? brandCopy.unknown : year} ({count})
              </button>
            );
          })}
        </div>
      ) : null}

      {years.length ? (
        <Collapse
          accordion
          activeKey={resolvedYear ? [resolvedYear] : []}
          onChange={(keys) => {
            const next = Array.isArray(keys) ? keys[0] : keys;
            setActiveYear(typeof next === "string" ? next : null);
          }}
          items={years.map((year) => {
            const yearItems = itemsByYear[year] ?? [];
            return {
              key: year,
              label: (
                <span className="flex items-center justify-between gap-2 pr-2 font-semibold text-[var(--sm-text)]">
                  <span>
                    {year === "Unknown"
                      ? brandCopy.unknownYear
                      : formatMessage(brandCopy.yearLabel, { year })}
                  </span>
                  <span className="sm-numeral rounded-[var(--sm-radius-pill)] bg-[var(--sm-surface-subtle)] px-2 py-0.5 text-xs font-medium text-[var(--sm-text-muted)]">
                    {formatMessage(
                      yearItems.length === 1
                        ? brandCopy.itemSingular
                        : brandCopy.itemPlural,
                      { count: yearItems.length },
                    )}
                  </span>
                </span>
              ),
              children: (
                <BrandItemCardGrid
                  items={yearItems}
                  emptyMessage={brandCopy.noFamilyItems}
                  yearLabelTemplate={brandCopy.yearLabel}
                  compact
                />
              ),
            };
          })}
          className="min-w-0 border-[var(--sm-border)] [&_.ant-collapse-panel]:bg-[var(--sm-surface)]!"
        />
      ) : familyItems.length > 0 ? (
        <p role="status" className="text-sm text-[var(--sm-text-muted)]">
          {formatMessage(brandCopy.noFamilyMatch, { query: filterQuery.trim() })}
        </p>
      ) : (
        <p className="text-sm text-[var(--sm-text-muted)]">
          {brandCopy.noFamilyItemsSelected}
        </p>
      )}
    </section>
  );
}
