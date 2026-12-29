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

  if (viewMode === "list") {
    return (
      <div className="space-y-2">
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
              className="group block"
            >
              <article className="flex items-center gap-3 rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface)] px-3 py-2.5 transition group-hover:border-[var(--sm-brand-500)] group-hover:bg-[var(--sm-surface-subtle)]">
                <div className="flex h-14 w-[5.5rem] shrink-0 items-center justify-center overflow-hidden rounded-[var(--sm-radius-sm)] border border-[var(--sm-border-subtle)] bg-[var(--sm-surface-subtle)] p-1">
                  <EntityImage
                    src={image}
                    alt={title}
                    width={88}
                    height={56}
                    unoptimized
                    className="h-full w-full object-contain"
                    fallback={
                      <EntityImagePlaceholder className="flex h-full items-center justify-center text-[10px] font-medium uppercase tracking-[0.16em] text-[var(--sm-text-muted)]" />
                    }
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="line-clamp-2 text-sm leading-snug font-semibold text-[var(--sm-text)] transition group-hover:text-[var(--sm-link)]">
                    {title}
                  </h3>
                  {familyName ? (
                    <p className="mt-0.5 truncate text-xs text-[var(--sm-text-muted)]">
                      {familyName}
                    </p>
                  ) : null}
                </div>
                <div className="flex shrink-0 items-center gap-2 text-xs">
                  {year ? (
                    <span className="sm-numeral text-[var(--sm-text-secondary)]">
                      {formatMessage(yearLabelTemplate, { year })}
                    </span>
                  ) : null}
                  {rating !== null ? (
                    <span className="sm-numeral rounded-[var(--sm-radius-pill)] bg-[var(--sm-surface-tint)] px-2 py-0.5 font-semibold text-[var(--sm-link)]">
                      ★ {rating.toFixed(1)}
                    </span>
                  ) : null}
                </div>
              </article>
            </Link>
          );
        })}
      </div>
    );
  }

  return (
    <div
      className={
        compact
          ? "grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4"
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
              {compact ? (
                <div className="px-2 pt-2">
                  <div className="flex h-24 w-full items-center justify-center overflow-hidden rounded-[var(--sm-radius-sm)] border border-[var(--sm-border-subtle)] bg-[var(--sm-surface-subtle)] p-2">
                    <EntityImage
                      src={image}
                      alt={title}
                      width={240}
                      height={96}
                      unoptimized
                      className="max-h-full max-w-full object-contain transition duration-300 group-hover:scale-105"
                      fallback={
                        <EntityImagePlaceholder className="flex h-full items-center justify-center text-[10px] font-medium uppercase tracking-[0.18em] text-[var(--sm-text-muted)]" />
                      }
                    />
                  </div>
                </div>
              ) : (
                <div className="aspect-[1.15/1] overflow-hidden bg-[var(--sm-surface-subtle)]">
                  <EntityImage
                    src={image}
                    alt={title}
                    width={420}
                    height={365}
                    unoptimized
                    className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                    fallback={
                      <EntityImagePlaceholder className="flex h-full items-center justify-center text-sm font-medium uppercase tracking-[0.2em] text-[var(--sm-text-muted)]" />
                    }
                  />
                </div>
              )}
              <div
                className={
                  compact
                    ? "flex flex-1 flex-col gap-1.5 p-2.5"
                    : "flex flex-1 flex-col justify-between gap-3 p-4"
                }
              >
                <div>
                  <h3
                    className={[
                      "font-semibold text-[var(--sm-text)] transition group-hover:text-[var(--sm-link)]",
                      compact
                        ? "line-clamp-3 text-[13px] leading-snug"
                        : "line-clamp-2 text-base leading-6",
                    ].join(" ")}
                  >
                    {title}
                  </h3>
                  {familyName ? (
                    <p className="mt-0.5 truncate text-[11px] text-[var(--sm-text-muted)]">
                      {familyName}
                    </p>
                  ) : null}
                </div>

                {year || rating !== null ? (
                  <div
                    className={[
                      "mt-auto flex flex-wrap items-center justify-between gap-1.5 text-xs",
                      compact
                        ? "pt-1"
                        : "border-t border-[var(--sm-border-subtle)] pt-2",
                    ].join(" ")}
                  >
                    {year ? (
                      <span className="sm-numeral text-[11px] text-[var(--sm-text-secondary)]">
                        {formatMessage(yearLabelTemplate, { year })}
                      </span>
                    ) : (
                      <span />
                    )}
                    {rating !== null ? (
                      <span className="sm-numeral rounded-[var(--sm-radius-pill)] bg-[var(--sm-surface-tint)] px-1.5 py-0.5 text-[11px] font-semibold text-[var(--sm-link)]">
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
