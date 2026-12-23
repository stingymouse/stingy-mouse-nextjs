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
    <section className="space-y-3">
      <h2 className="text-lg font-semibold text-[var(--sm-text)]">
        {familyName ? `Items in ${familyName}` : "Family items"}
      </h2>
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
          className="min-w-0 border-[var(--sm-border)] [&_.ant-collapse-panel]:bg-[var(--sm-surface)]!"
        />
      ) : (
        <p className="text-sm text-[var(--sm-text-muted)]">
          No items are available for the selected family yet.
        </p>
      )}
    </section>
  );
}
