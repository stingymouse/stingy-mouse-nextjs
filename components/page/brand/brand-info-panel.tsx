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
  overviewStatus?: "loading" | "error";
};

export function BrandInfoPanel({
  entityId,
  families,
  popularItems,
  latestItems,
  selectedFamilyId = null,
  selectedYear = null,
  familyItems = [],
  overviewStatus,
}: BrandInfoPanelProps) {
  const familyTree = buildBrandFamilyTree(families);
  const selectedFamily = selectedFamilyId
    ? families.find((family) => resolveEntityId(family, "") === selectedFamilyId)
    : undefined;

  return (
    <div
      role="region"
      aria-label="Brand overview"
      tabIndex={0}
      className="grid max-h-[min(30rem,60dvh)] gap-6 overflow-y-auto pr-2 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[var(--sm-link)] md:grid-cols-[15rem_minmax(0,1fr)]"
    >
      <section aria-label="Product families" className="min-w-0 space-y-4">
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
      </section>

      <div className="min-w-0 space-y-6 border-t border-[var(--sm-border-subtle)] pt-4 md:border-t-0 md:border-l md:pt-0 md:pl-6">
        {selectedFamilyId ? (
          <BrandFamilyPanel
            key={selectedFamilyId}
            familyName={selectedFamily ? resolveEntityTitle(selectedFamily, "Family") : null}
            selectedYear={selectedYear}
            familyItems={familyItems}
          />
        ) : overviewStatus === "loading" ? (
          <div aria-busy="true" aria-label="Popular and latest items" role="status" className="space-y-4 motion-safe:animate-pulse">
            <div aria-hidden="true" className="h-32 rounded-[var(--sm-radius-md)] bg-[var(--sm-surface-subtle)]" />
            <div aria-hidden="true" className="h-32 rounded-[var(--sm-radius-md)] bg-[var(--sm-surface-subtle)]" />
          </div>
        ) : overviewStatus === "error" ? (
          <p className="text-sm text-[var(--sm-text-muted)]">Popular and latest items could not be loaded.</p>
        ) : (
          <>
            <section className="space-y-3">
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
    </div>
  );
}
