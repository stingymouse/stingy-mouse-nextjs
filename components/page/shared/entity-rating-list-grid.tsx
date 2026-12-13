/* eslint-disable @next/next/no-img-element */

import Link from "next/link";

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

function readLikeCount(entity: EntityRecord) {
  const directLikeCount =
    typeof entity.likecount === "number" && Number.isFinite(entity.likecount)
      ? entity.likecount
      : typeof entity.likecount === "string"
        ? Number(entity.likecount)
        : null;

  if (directLikeCount !== null && Number.isFinite(directLikeCount)) {
    return directLikeCount;
  }

  const socialLikeCount =
    typeof entity.social === "object" &&
    entity.social &&
    "likecount" in entity.social &&
    (typeof entity.social.likecount === "number" ||
      typeof entity.social.likecount === "string")
      ? Number(entity.social.likecount)
      : null;

  return socialLikeCount !== null && Number.isFinite(socialLikeCount) ? socialLikeCount : 0;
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
        const likeCount = readLikeCount(entity);

        return (
          <Link
            key={id}
            href={`${detailBasePath}/${encodeURIComponent(id)}`}
            data-nav-link="true"
            className="group flex h-full flex-col overflow-hidden rounded-[var(--sm-radius-lg)] border border-[var(--sm-border)] bg-[var(--sm-surface)] no-underline shadow-[var(--sm-shadow-card)] transition duration-200 hover:-translate-y-0.5 hover:border-[var(--sm-border-strong)] hover:shadow-[var(--sm-shadow-hover)]"
          >
            <div className="aspect-[1.15/1] overflow-hidden bg-[var(--sm-surface-tint)]">
              {image ? (
                containImage ? (
                  <div className="flex h-full w-full items-center justify-center p-4">
                    <img
                      src={image}
                      alt={title}
                      className="max-h-full max-w-full object-contain transition duration-500 group-hover:scale-105"
                    />
                  </div>
                ) : (
                  <img
                    src={image}
                    alt={title}
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                )
              ) : (
                <div className="flex h-full items-center justify-center text-xs font-semibold uppercase tracking-[0.2em] text-[var(--sm-link)]">
                  {emptyImageLabel}
                </div>
              )}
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
                  <div className="flex shrink-0 items-center gap-1.5">
                    <svg
                      viewBox="0 0 24 24"
                      aria-hidden="true"
                      className="h-[14px] w-[14px] text-[var(--sm-brand-400)]"
                      fill="currentColor"
                    >
                      <path d="M12 21.35 10.55 20C5.4 15.24 2 12.09 2 8.25 2 5.1 4.42 2.75 7.5 2.75c1.74 0 3.41.81 4.5 2.09 1.09-1.28 2.76-2.09 4.5-2.09 3.08 0 5.5 2.35 5.5 5.5 0 3.84-3.4 6.99-8.55 11.76L12 21.35Z" />
                    </svg>
                    <span className="font-semibold text-[var(--sm-text)]">
                      {likeCount.toLocaleString()}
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
