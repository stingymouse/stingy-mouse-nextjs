import { Collapse } from "antd";

import { BrandFamilyTree } from "@/components/page/brand/brand-family-tree";
import { buildBrandFamilyTree } from "@/components/page/brand/brand-detail-helpers";
import { BrandItemCardGrid } from "@/components/page/brand/brand-item-card-grid";
import { EntityRecord, resolveEntityId, resolveEntityTitle } from "@/lib/stingy-mouse-api";

type BrandFamilyPanelProps = {
  entityId: string;
  families: EntityRecord[];
  selectedFamilyId: string | null;
  selectedYear: string | null;
  familyItems: EntityRecord[];
};

export function BrandFamilyPanel({
  entityId,
  families,
  selectedFamilyId,
  selectedYear,
  familyItems,
}: BrandFamilyPanelProps) {
  const familyTree = buildBrandFamilyTree(families);
  const activeFamilyId =
    selectedFamilyId ?? (families[0] ? resolveEntityId(families[0], "family") : null);
  const visibleItems = [...familyItems].sort((left, right) => {
    const leftYear =
      "year" in left && (typeof left.year === "number" || typeof left.year === "string")
        ? Number(left.year)
        : Number.NEGATIVE_INFINITY;
    const rightYear =
      "year" in right && (typeof right.year === "number" || typeof right.year === "string")
        ? Number(right.year)
        : Number.NEGATIVE_INFINITY;

    if (leftYear !== rightYear) {
      return rightYear - leftYear;
    }

    return resolveEntityTitle(left, "").localeCompare(resolveEntityTitle(right, ""));
  });
  const itemsByYear = visibleItems.reduce<Record<string, EntityRecord[]>>((acc, item) => {
    const year =
      "year" in item && (typeof item.year === "number" || typeof item.year === "string")
        ? String(item.year)
        : "Unknown";
    acc[year] = acc[year] ? [...acc[year], item] : [item];
    return acc;
  }, {});
  const years = Object.keys(itemsByYear).sort((left, right) => {
    if (left === "Unknown") {
      return 1;
    }

    if (right === "Unknown") {
      return -1;
    }

    return Number(right) - Number(left);
  });
  const initialYear =
    selectedYear && itemsByYear[selectedYear] ? selectedYear : (years[0] ?? null);

  return (
    <div className="space-y-8">
      <div className="grid gap-6 xl:grid-cols-[17rem_minmax(0,1fr)]">
        <div>
          <h3 className="text-lg font-semibold text-slate-900">Choose a family</h3>
          {families.length > 0 ? (
            <div className="mt-5">
              <BrandFamilyTree
                entityId={entityId}
                families={familyTree}
                selectedFamilyId={activeFamilyId}
              />
            </div>
          ) : (
            <div className="mt-5 rounded-[1.25rem] border border-dashed border-[#cfeaea] bg-[#f7fcfc] px-5 py-8 text-sm leading-7 text-slate-600">
              No families are available for this brand yet.
            </div>
          )}
        </div>

        <div className="min-w-0">
          {activeFamilyId ? (
            visibleItems.length > 0 ? (
              <div>
                <h3 className="text-lg font-semibold text-slate-900">Items</h3>
                <div className="mt-5">
                  <Collapse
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
                    className={[
                      "overflow-hidden border border-[#d4f1f1] bg-[linear-gradient(180deg,#fdffff,#f2fbfb)]",
                      "[&_.ant-collapse-content-box]:p-5",
                      "[&_.ant-collapse-header]:!items-center",
                      "[&_.ant-collapse-header]:!px-5",
                      "[&_.ant-collapse-header]:!py-4",
                      "[&_.ant-collapse-header-text]:text-sm",
                      "[&_.ant-collapse-header-text]:font-semibold",
                      "[&_.ant-collapse-header-text]:text-[#274f56]",
                      "[&_.ant-collapse-item]:border-[#d4f1f1]",
                      "[&_.ant-collapse-item:last-child]:border-b-0",
                    ].join(" ")}
                  />
                </div>
              </div>
            ) : (
              <div className="rounded-[1.25rem] border border-dashed border-[#cfeaea] bg-[#f7fcfc] px-5 py-8 text-sm leading-7 text-slate-600">
                No items are available for the selected family yet.
              </div>
            )
          ) : null}
        </div>
      </div>
    </div>
  );
}
