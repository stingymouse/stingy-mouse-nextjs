import Link from "next/link";

import { formatMessage } from "@/i18n/format";
import { readAverageRating } from "@/components/page/shared/entity-detail-format";
import { EntityImage, EntityImagePlaceholder } from "@/components/page/shared/entity-image";
import {
  EntityRecord,
  resolveEntityId,
  resolveEntityTitle,
  resolveNestedEntity,
} from "@/lib/stingy-mouse-api";

type BrandItemCardGridProps = {
  items: EntityRecord[];
  emptyMessage: string;
  compact?: boolean;
  yearLabelTemplate?: string;
};

export function BrandItemCardGrid({
  items,
  emptyMessage,
  compact = false,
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
    <div
      className={
        compact
          ? "grid gap-3 sm:grid-cols-2 xl:grid-cols-3"
          : "grid gap-4 sm:grid-cols-2 xl:grid-cols-3"
      }
    >
      {items.map((item, index) => {
        const id = resolveEntityId(item, `item-${index + 1}`);
        const title = resolveEntityTitle(item, `Item ${index + 1}`);
        const image =
          Array.isArray(item.media) && typeof item.media[0] === "string"
            ? item.media[0]
            : null;
        const year =
          "year" in item &&
          (typeof item.year === "number" || typeof item.year === "string")
            ? String(item.year)
            : null;
        const family = resolveNestedEntity(item, "Item_family");
        const familyName = family ? resolveEntityTitle(family, "") : "";
        const rating = readAverageRating(item, "rating");

        return (
          <Link
            key={id}
            href={`/item-detail/${encodeURIComponent(id)}`}
            prefetch={false}
            className="group block h-full"
          >
            <article className="flex h-full flex-col overflow-hidden rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface)] transition group-hover:-translate-y-0.5 group-hover:border-[var(--sm-brand-500)] group-hover:shadow-sm">
              <div
                className={[
                  "overflow-hidden bg-[var(--sm-surface-subtle)]",
                  compact ? "aspect-[1.2/0.85]" : "aspect-[1.15/1]",
                ].join(" ")}
              >
                <EntityImage
                  src={image}
                  alt={title}
                  width={420}
                  height={365}
                  unoptimized
                  className={[
                    "h-full w-full transition duration-300 group-hover:scale-105",
                    compact ? "object-contain p-3.5" : "object-cover",
                  ].join(" ")}
                  fallback={
                    <EntityImagePlaceholder
                      className={`flex h-full items-center justify-center font-medium uppercase tracking-[0.2em] text-[var(--sm-text-muted)] ${compact ? "text-xs" : "text-sm"}`}
                    />
                  }
                />
              </div>
              <div className={compact ? "flex flex-1 flex-col justify-between gap-2 p-3.5" : "flex flex-1 flex-col justify-between gap-3 p-4"}>
                <div>
                  <h3
                    className={[
                      "line-clamp-2 font-semibold text-[var(--sm-text)] transition group-hover:text-[var(--sm-link)]",
                      compact ? "text-sm leading-5" : "text-base leading-6",
                    ].join(" ")}
                  >
                    {title}
                  </h3>
                  {familyName ? (
                    <p className="mt-1 truncate text-xs text-[var(--sm-text-muted)]">
                      {familyName}
                    </p>
                  ) : null}
                </div>

                {year || rating !== null ? (
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--sm-border-subtle)] pt-2 text-xs">
                    {year ? (
                      <span className="sm-numeral text-[var(--sm-text-secondary)]">
                        {formatMessage(yearLabelTemplate, { year })}
                      </span>
                    ) : (
                      <span />
                    )}
                    {rating !== null ? (
                      <span className="sm-numeral rounded-[var(--sm-radius-pill)] bg-[var(--sm-surface-tint)] px-2 py-0.5 font-semibold text-[var(--sm-link)]">
                        ★ {rating.toFixed(1)}
                      </span>
                    ) : null}
                  </div>
                ) : null}
              </div>
            </article>
          </Link>
        );
      })}
    </div>
  );
}
