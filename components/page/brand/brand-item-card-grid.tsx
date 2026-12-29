import { EntityRatingListGrid } from "@/components/page/shared/entity-rating-list-grid";
import type { EntityRecord } from "@/lib/stingy-mouse-api";

type BrandItemCardGridProps = {
  items: EntityRecord[];
  emptyMessage: string;
  compact?: boolean;
  viewMode?: "grid" | "list";
  yearLabelTemplate?: string;
};

export function BrandItemCardGrid({
  items,
  emptyMessage,
  compact = false,
  viewMode = "grid",
  yearLabelTemplate = "Year {year}",
}: BrandItemCardGridProps) {
  if (!items.length) {
    return (
      <div className="rounded-[var(--sm-radius-md)] border border-dashed border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] px-5 py-8 text-sm leading-7 text-[var(--sm-text-muted)]">
        {emptyMessage}
      </div>
    );
  }

  return (
    <EntityRatingListGrid
      items={items}
      kind="item"
      layout={viewMode}
      columns={compact ? "panel" : "panel"}
      showItemMeta
      yearLabelTemplate={yearLabelTemplate}
      prefetch={false}
    />
  );
}
