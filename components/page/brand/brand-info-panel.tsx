import { BrandFamilyPanel } from "@/components/page/brand/brand-family-panel";
import { BrandFamilyTree } from "@/components/page/brand/brand-family-tree";
import { BrandItemCardGrid } from "@/components/page/brand/brand-item-card-grid";
import { buildBrandFamilyTree } from "@/components/page/brand/brand-detail-helpers";
import { resolveEntityId, resolveEntityTitle, type EntityRecord } from "@/lib/stingy-mouse-api";

type BrandInfoPanelProps = {
  entityId: string;
  families: EntityRecord[];
  popularItems: EntityRecord[];
  latestItems: EntityRecord[];
  selectedFamilyId?: string | null;
  selectedYear?: string | null;
  familyItems?: EntityRecord[];
};

export function BrandInfoPanel({
  entityId,
  families,
  popularItems,
  latestItems,
  selectedFamilyId = null,
  selectedYear = null,
  familyItems = [],
}: BrandInfoPanelProps) {
  const familyTree = buildBrandFamilyTree(families);
  const selectedFamily = selectedFamilyId
    ? families.find((family) => resolveEntityId(family, "") === selectedFamilyId)
    : undefined;

  return (
    <div className="space-y-6">
      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-[var(--sm-text)]">Product families</h2>
        {familyTree.length ? (
          <BrandFamilyTree
            entityId={entityId}
            families={familyTree}
            selectedFamilyId={selectedFamilyId}
          />
        ) : (
          <p className="text-sm text-[var(--sm-text-muted)]">
            No product families are available for this brand yet.
          </p>
        )}

        {selectedFamilyId ? (
          <BrandFamilyPanel
            key={selectedFamilyId}
            familyName={selectedFamily ? resolveEntityTitle(selectedFamily, "Family") : null}
            selectedYear={selectedYear}
            familyItems={familyItems}
          />
        ) : null}
      </section>

      {selectedFamilyId ? null : (
        <>
          <section className="space-y-3 border-t border-[var(--sm-border-subtle)] pt-5">
            <h2 className="text-lg font-semibold text-[var(--sm-text)]">Popular items</h2>
            <BrandItemCardGrid
              items={popularItems}
              emptyMessage="No popular brand items are available yet."
              compact
            />
          </section>
          <section className="space-y-3 border-t border-[var(--sm-border-subtle)] pt-5">
            <h2 className="text-lg font-semibold text-[var(--sm-text)]">Latest items</h2>
            <BrandItemCardGrid
              items={latestItems}
              emptyMessage="No latest brand items are available yet."
              compact
            />
          </section>
        </>
      )}
    </div>
  );
}
