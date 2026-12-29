/* eslint-disable @next/next/no-img-element */

import Link from "next/link";

import { EntityImage, EntityImagePlaceholder } from "@/components/page/shared/entity-image";
import { formatMessage } from "@/i18n/format";
import {
  EntityRecord,
  resolveEntityId,
  resolveEntityImage,
  resolveEntityTitle,
  resolveNestedEntity,
} from "@/lib/stingy-mouse-api";

export type EntityCatalogColumns = "wide" | "panel";
export type EntityCatalogLayout = "grid" | "list";

type EntityCatalogCardProps = {
  entity: EntityRecord;
  kind: "brand" | "item" | "site";
  index: number;
  layout?: EntityCatalogLayout;
  columns?: EntityCatalogColumns;
  emptyImageLabel?: string;
  showItemMeta?: boolean;
  yearLabelTemplate?: string;
  prefetch?: boolean;
};

type EntityRatingListGridProps = {
  items: EntityRecord[];
  kind: "brand" | "item" | "site";
  emptyImageLabel?: string;
  layout?: EntityCatalogLayout;
  columns?: EntityCatalogColumns;
  showItemMeta?: boolean;
  yearLabelTemplate?: string;
  prefetch?: boolean;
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

function formatCompactRating(rating: number, ratingCount: number | null) {
  if (typeof ratingCount === "number" && Number.isFinite(ratingCount)) {
    return `${rating.toFixed(1)} (${ratingCount})`;
  }

  return rating.toFixed(1);
}

const GRID_CLASS_BY_COLUMNS: Record<EntityCatalogColumns, string> = {
  wide: "grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6",
  panel: "grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4",
};

export function EntityCatalogCard({
  entity,
  kind,
  index,
  layout = "grid",
  columns = "wide",
  emptyImageLabel,
  showItemMeta = false,
  yearLabelTemplate = "Year {year}",
  prefetch,
}: EntityCatalogCardProps) {
  const detailBasePath = `/${kind}-detail`;
  const id = resolveEntityId(entity, `${kind}-${index + 1}`);
  const title = resolveEntityTitle(
    entity,
    `${kind.charAt(0).toUpperCase()}${kind.slice(1)} ${index + 1}`,
  );
  const image = resolveEntityImage(entity);
  const rating = readAverageRating(entity);
  const ratingCount = readRatingCount(entity);
  const family =
    showItemMeta && kind === "item" ? resolveNestedEntity(entity, "Item_family") : null;
  const familyName = family ? resolveEntityTitle(family, "") : "";
  const year =
    showItemMeta &&
    kind === "item" &&
    "year" in entity &&
    (typeof entity.year === "number" || typeof entity.year === "string")
      ? String(entity.year)
      : null;

  if (layout === "list") {
    return (
      <Link
        href={`${detailBasePath}/${encodeURIComponent(id)}`}
        prefetch={prefetch}
        data-nav-link="true"
        title={title}
        className="group block no-underline"
      >
        <article className="flex items-center gap-3 rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface)] px-3 py-2.5 transition group-hover:border-[var(--sm-brand-500)] group-hover:bg-[var(--sm-surface-subtle)]">
          <div className="flex h-14 w-[5.5rem] shrink-0 items-center justify-center overflow-hidden rounded-[var(--sm-radius-sm)] border border-[var(--sm-border-subtle)] bg-[var(--sm-surface-tint)] p-1">
            <EntityImage
              src={image}
              alt={title}
              className="max-h-full max-w-full object-contain"
              fallback={
                <span aria-hidden="true" className="contents">
                  <EntityImagePlaceholder
                    label={emptyImageLabel}
                    className="flex h-full items-center justify-center text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--sm-link)]"
                  />
                </span>
              }
            />
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="m-0 line-clamp-2 text-sm leading-snug font-semibold text-[var(--sm-text)] transition group-hover:text-[var(--sm-link)]">
              {title}
            </h3>
            {familyName ? (
              <p className="mt-0.5 truncate text-xs text-[var(--sm-text-muted)]">
                {familyName}
              </p>
            ) : null}
          </div>
          {year || rating !== null ? (
            <div className="flex shrink-0 items-center gap-2 text-xs">
              {year ? (
                <span className="sm-numeral text-[var(--sm-text-secondary)]">
                  {formatMessage(yearLabelTemplate, { year })}
                </span>
              ) : null}
              {rating !== null ? (
                <span className="inline-flex items-center gap-1 rounded-[var(--sm-radius-sm)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] px-2 py-0.5 text-[11px] font-semibold text-[var(--sm-text)]">
                  <img
                    src="/assets/theme-mouse/score/c3.svg"
                    alt=""
                    aria-hidden="true"
                    className="h-[13px] w-auto shrink-0"
                  />
                  <span>{formatCompactRating(rating, ratingCount)}</span>
                </span>
              ) : null}
            </div>
          ) : null}
        </article>
      </Link>
    );
  }

  const isPanel = columns === "panel";

  return (
    <Link
      href={`${detailBasePath}/${encodeURIComponent(id)}`}
      prefetch={prefetch}
      data-nav-link="true"
      title={title}
      className="group flex h-full flex-col overflow-hidden rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface)] no-underline shadow-[var(--sm-shadow-card)] transition duration-200 hover:-translate-y-0.5 hover:border-[var(--sm-border-strong)] hover:shadow-[var(--sm-shadow-hover)]"
    >
      <div className={isPanel ? "px-2 pt-2" : "px-2.5 pt-2.5"}>
        <div
          className={[
            "flex w-full items-center justify-center overflow-hidden rounded-[var(--sm-radius-sm)] border border-[var(--sm-border-subtle)] bg-[var(--sm-surface-tint)] p-2",
            isPanel ? "h-24" : "h-28",
          ].join(" ")}
        >
          <EntityImage
            src={image}
            alt={title}
            className="max-h-full max-w-full object-contain transition duration-500 group-hover:scale-105"
            fallback={
              <span aria-hidden="true" className="contents">
                <EntityImagePlaceholder
                  label={emptyImageLabel}
                  className="flex h-full items-center justify-center px-2 text-center text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--sm-link)]"
                />
              </span>
            }
          />
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-2 p-2.5">
        <div>
          <h2 className="m-0 text-[12.5px] font-semibold leading-[1.35] text-[var(--sm-text)] transition group-hover:text-[var(--sm-link)]">
            <span
              className="block overflow-hidden break-words"
              style={{
                display: "-webkit-box",
                WebkitBoxOrient: "vertical",
                WebkitLineClamp: 2,
              }}
            >
              {title}
            </span>
          </h2>
          {familyName ? (
            <p className="mt-0.5 truncate text-[11px] text-[var(--sm-text-muted)]">
              {familyName}
            </p>
          ) : null}
        </div>

        {year || rating !== null ? (
          <div className="mt-auto space-y-1">
            {year ? (
              <p className="sm-numeral m-0 text-[11px] text-[var(--sm-text-secondary)]">
                {formatMessage(yearLabelTemplate, { year })}
              </p>
            ) : null}
            {rating !== null ? (
              <div className="rounded-[var(--sm-radius-sm)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] px-2 py-1">
                <div className="flex min-w-0 items-center justify-between gap-1.5 text-[11px] leading-4 text-[var(--sm-text-muted)]">
                  <div className="flex min-w-0 items-center gap-1.5">
                    <img
                      src="/assets/theme-mouse/score/c3.svg"
                      alt=""
                      aria-hidden="true"
                      className="h-[13px] w-auto shrink-0"
                    />
                    <span className="truncate font-semibold text-[var(--sm-text)]">
                      {formatCompactRating(rating, ratingCount)}
                    </span>
                  </div>
                </div>
              </div>
            ) : null}
          </div>
        ) : null}
      </div>
    </Link>
  );
}

export function EntityRatingListGrid({
  items,
  kind,
  emptyImageLabel,
  layout = "grid",
  columns = "wide",
  showItemMeta = false,
  yearLabelTemplate = "Year {year}",
  prefetch,
}: EntityRatingListGridProps) {
  return (
    <div
      data-entity-layout={layout}
      className={layout === "grid" ? GRID_CLASS_BY_COLUMNS[columns] : "space-y-2"}
    >
      {items.map((entity, index) => (
        <EntityCatalogCard
          key={resolveEntityId(entity, `${kind}-${index + 1}`)}
          entity={entity}
          kind={kind}
          index={index}
          layout={layout}
          columns={columns}
          emptyImageLabel={emptyImageLabel}
          showItemMeta={showItemMeta}
          yearLabelTemplate={yearLabelTemplate}
          prefetch={prefetch}
        />
      ))}
    </div>
  );
}
