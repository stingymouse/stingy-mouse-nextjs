import { EntityImage, EntityImagePlaceholder } from "@/components/page/shared/entity-image";

type RelatedNewsThumbnailProps = {
  src: string | null;
  alt: string;
  noImageLabel?: string;
  variant?: "list" | "grid";
};

export function RelatedNewsThumbnail({
  src,
  alt,
  noImageLabel,
  variant = "list",
}: RelatedNewsThumbnailProps) {
  const isGrid = variant === "grid";

  return (
    <div
      className={
        isGrid
          ? "relative h-24 w-full shrink-0 overflow-hidden rounded-[var(--sm-radius-sm)] border border-[var(--sm-border-subtle)] bg-[var(--sm-surface-subtle)]"
          : "relative h-20 w-full shrink-0 overflow-hidden rounded-[var(--sm-radius-sm)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] sm:h-14 sm:w-[5.5rem]"
      }
    >
      <EntityImage
        src={src}
        alt={alt}
        fill
        sizes={
          isGrid
            ? "(max-width: 640px) 50vw, (max-width: 768px) 33vw, (max-width: 1024px) 25vw, (max-width: 1280px) 20vw, 17vw"
            : "88px"
        }
        unoptimized
        className="object-cover transition duration-300 group-hover:scale-[1.03]"
        fallback={
          noImageLabel ? (
            <div className="flex h-full items-center justify-center px-2 text-center text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--sm-text-muted)]">
              {noImageLabel}
            </div>
          ) : (
            <EntityImagePlaceholder className="flex h-full items-center justify-center px-2 text-center text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--sm-text-muted)]" />
          )
        }
      />
    </div>
  );
}
