import { BrandFamilyTree } from "@/components/page/brand/brand-family-tree";
import { BrandItemCardGrid } from "@/components/page/brand/brand-item-card-grid";
import { buildBrandFamilyTree } from "@/components/page/brand/brand-detail-helpers";
import { EntityRecord } from "@/lib/stingy-mouse-api";

type BrandInfoPanelProps = {
  entityId: string;
  families: EntityRecord[];
  popularItems: EntityRecord[];
  latestItems: EntityRecord[];
};

export function BrandInfoPanel({
  entityId,
  families,
  popularItems,
  latestItems,
}: BrandInfoPanelProps) {
  const familyTree = buildBrandFamilyTree(families);

  return (
    <div className="space-y-8">
      <div className="grid gap-6 xl:grid-cols-[17rem_minmax(0,1fr)]">
        <div>
          <h3 className="text-lg font-semibold text-slate-900">Product families</h3>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            Browse this brand&apos;s product families and explore related items.
          </p>
          {families.length > 0 ? (
            <div className="mt-5">
              <BrandFamilyTree entityId={entityId} families={familyTree} />
            </div>
          ) : (
            <div className="mt-5 rounded-[1.25rem] border border-dashed border-[#cfeaea] bg-[#f7fcfc] px-5 py-8 text-sm leading-7 text-slate-600">
              No product families are available for this brand yet.
            </div>
          )}
        </div>

        <div className="space-y-8">
          <div>
            <h3 className="text-lg font-semibold text-slate-900">Popular items</h3>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              Popular products people are paying attention to across this brand.
            </p>
            <div className="mt-5">
              <BrandItemCardGrid
                items={popularItems}
                emptyMessage="No popular brand items are available yet."
                compact
              />
            </div>
          </div>

          <div>
            <h3 className="text-lg font-semibold text-slate-900">Latest items</h3>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              The latest published items under this brand.
            </p>
            <div className="mt-5">
              <BrandItemCardGrid
                items={latestItems}
                emptyMessage="No latest brand items are available yet."
                compact
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
