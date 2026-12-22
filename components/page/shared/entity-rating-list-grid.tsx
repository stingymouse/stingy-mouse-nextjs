/* eslint-disable @next/next/no-img-element */

import Link from "next/link";

import { EntityImage, EntityImagePlaceholder } from "@/components/page/shared/entity-image";
import { EntityRecord, resolveEntityId, resolveEntityImage, resolveEntityTitle } from "@/lib/stingy-mouse-api";

type EntityRatingListGridProps = {
  items: EntityRecord[];
  kind: "brand" | "item" | "site";
  emptyImageLabel: string;
};

function readAverageRating(entity: EntityRecord) {
  if (
    typeof entity.rating === "object" &&
    entity.rating &&
    "_avg" in entity.rating &&
    typeof entity.rating._avg === "object" &&
    entity.rating._avg &&
    "rating" in entity.rating._avg &&
    typeof entity.rating._avg.rating === "number"
  ) {
    return entity.rating._avg.rating / 2;
  }

  return null;
}

function readRatingCount(entity: EntityRecord) {
  if (
    typeof entity.rating === "object" &&
    entity.rating &&
    "_count" in entity.rating &&
    typeof entity.rating._count === "number"
  ) {
    return entity.rating._count;
  }

  return null;
}

function formatCompactRating(rating: number | null, ratingCount: number | null) {
  if (rating === null) {
    return "N/A";
  }

  if (typeof ratingCount === "number" && Number.isFinite(ratingCount)) {
    return `${rating.toFixed(1)} (${ratingCount})`;
  }

  return rating.toFixed(1);
}

export function EntityRatingListGrid({
  items,
  kind,
  emptyImageLabel,
}: EntityRatingListGridProps) {
  const detailBasePath = `/${kind}-detail`;
  const containImage = kind !== "item";

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 xl:grid-cols-5">
      {items.map((entity, index) => {
        const id = resolveEntityId(entity, `${kind}-${index + 1}`);
        const title = resolveEntityTitle(
          entity,
          `${kind.charAt(0).toUpperCase()}${kind.slice(1)} ${index + 1}`,
        );
        const image = resolveEntityImage(entity);
        const rating = readAverageRating(entity);
        const ratingCount = readRatingCount(entity);

        return (
          <Link
            key={id}
            href={`${detailBasePath}/${encodeURIComponent(id)}`}
            data-nav-link="true"
            className="group flex h-full flex-col overflow-hidden rounded-[var(--sm-radius-lg)] border border-[var(--sm-border)] bg-[var(--sm-surface)] no-underline shadow-[var(--sm-shadow-card)] transition duration-200 hover:-translate-y-0.5 hover:border-[var(--sm-border-strong)] hover:shadow-[var(--sm-shadow-hover)]"
          >
            <div className={`aspect-[1.15/1] overflow-hidden bg-[var(--sm-surface-tint)] ${containImage ? "flex items-center justify-center p-4" : ""}`}>
              <EntityImage
                src={image}
                alt={title}
                className={`transition duration-500 group-hover:scale-105 ${
                  containImage ? "max-h-full max-w-full object-contain" : "h-full w-full object-cover"
                }`}
                fallback={
                  <EntityImagePlaceholder
                    label={emptyImageLabel}
                    className="flex h-full items-center justify-center text-xs font-semibold uppercase tracking-[0.2em] text-[var(--sm-link)]"
                  />
                }
              />
            </div>

            <div className="flex flex-1 flex-col gap-3 p-4">
              <div>
                <h2 className="line-clamp-2 text-sm font-semibold leading-5 text-[var(--sm-text)] sm:text-base sm:leading-6">
                  {title}
                </h2>
              </div>

              <div className="mt-auto rounded-[var(--sm-radius-sm)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] px-2.5 py-1.5">
                <div className="flex min-w-0 items-center justify-between gap-2 text-[12px] leading-4 text-[var(--sm-text-muted)]">
                  <div className="flex min-w-0 items-center gap-1.5">
                    <img
                      src="/assets/theme-mouse/score/c3.svg"
                      alt=""
                      aria-hidden="true"
                      className="h-[18px] w-auto shrink-0"
                    />
                    <span className="truncate font-semibold text-[var(--sm-text)]">
                      {formatCompactRating(rating, ratingCount)}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </Link>
        );
      })}
    </div>
  );
}
