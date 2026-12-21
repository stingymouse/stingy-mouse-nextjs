import Link from "next/link";

import { EntityImage, EntityImagePlaceholder } from "@/components/page/shared/entity-image";
import { EntityRecord, resolveEntityId, resolveEntityTitle } from "@/lib/stingy-mouse-api";

type BrandItemCardGridProps = {
  items: EntityRecord[];
  emptyMessage: string;
  compact?: boolean;
};

export function BrandItemCardGrid({
  items,
  emptyMessage,
  compact = false,
}: BrandItemCardGridProps) {
  if (!items.length) {
    return (
      <div className="rounded-[1.25rem] border border-dashed border-[#cfeaea] bg-[#f7fcfc] px-5 py-8 text-sm leading-7 text-slate-600">
        {emptyMessage}
      </div>
    );
  }

  return (
    <div
      className={
        compact ? "grid gap-3 sm:grid-cols-2 xl:grid-cols-3" : "grid gap-4 sm:grid-cols-2 xl:grid-cols-3"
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

        return (
          <Link
            key={id}
            href={`/item-detail/${encodeURIComponent(id)}`}
            className={[
              "sm-card group overflow-hidden transition hover:-translate-y-1 hover:border-[var(--sm-border-strong)] hover:shadow-[var(--sm-shadow-hover)]",
              compact ? "shadow-[var(--sm-shadow-card)]" : "",
            ].join(" ")}
          >
            <div
              className={[
                "overflow-hidden bg-[linear-gradient(135deg,#d8f5f5,#f5fbfb)]",
                compact ? "aspect-[1.2/0.9]" : "aspect-[1.15/1]",
              ].join(" ")}
            >
              <EntityImage
                src={image}
                alt={title}
                width={420}
                height={365}
                unoptimized
                className={[
                  "h-full w-full transition duration-500 group-hover:scale-105",
                  compact ? "object-contain p-4" : "object-cover",
                ].join(" ")}
                fallback={
                  <EntityImagePlaceholder
                    className={`flex h-full items-center justify-center font-medium uppercase tracking-[0.2em] text-[var(--sm-link)] ${compact ? "text-xs" : "text-sm"}`}
                  />
                }
              />
            </div>
            <div className={compact ? "space-y-2 p-4" : "space-y-3 p-5"}>
              <div>
                <h3 className={compact ? "text-base font-semibold text-slate-900" : "text-lg font-semibold text-slate-900"}>
                  {title}
                </h3>
                {year ? (
                  <p className={compact ? "mt-1 text-xs leading-5 text-slate-600" : "mt-2 text-sm leading-6 text-slate-600"}>
                    Year {year}
                  </p>
                ) : null}
              </div>
            </div>
          </Link>
        );
      })}
    </div>
  );
}
