import { Collapse } from "antd";

import { BrandItemCardGrid } from "@/components/page/brand/brand-item-card-grid";
import {
  groupBrandFamilyItemsByYear,
  resolveInitialBrandFamilyYear,
  sortBrandFamilyItems,
  sortBrandFamilyYears,
} from "@/components/page/brand/brand-family-panel.helpers";
import type { EntityRecord } from "@/lib/stingy-mouse-api";

type BrandFamilyPanelProps = {
  familyName: string | null;
  selectedYear: string | null;
  familyItems: EntityRecord[];
};

export function BrandFamilyPanel({
  familyName,
  selectedYear,
  familyItems,
}: BrandFamilyPanelProps) {
  const itemsByYear = groupBrandFamilyItemsByYear(sortBrandFamilyItems(familyItems));
  const years = sortBrandFamilyYears(itemsByYear);
  const initialYear = resolveInitialBrandFamilyYear(selectedYear, itemsByYear, years);

  return (
    <div className="space-y-3 border-t border-[var(--sm-border-subtle)] pt-4">
      <h3 className="font-semibold text-[var(--sm-text)]">
        {familyName ? `Items in ${familyName}` : "Family items"}
      </h3>
      {years.length ? (
        <Collapse
          key={initialYear}
          accordion
          defaultActiveKey={initialYear ? [initialYear] : undefined}
          items={years.map((year) => ({
            key: year,
            label: year === "Unknown" ? "Unknown year" : `Year ${year}`,
            children: (
              <BrandItemCardGrid
                items={itemsByYear[year] ?? []}
                emptyMessage="No items are available for this family yet."
                compact
              />
            ),
          }))}
          className="min-w-0 border-[var(--sm-border)]"
        />
      ) : (
        <p className="text-sm text-[var(--sm-text-muted)]">
          No items are available for the selected family yet.
        </p>
      )}
    </div>
  );
}
