import { EntityImage, EntityImagePlaceholder } from "@/components/page/shared/entity-image";

export function RelatedNewsThumbnail({ src, alt }: { src: string | null; alt: string }) {
  return (
    <div className="relative h-20 overflow-hidden border border-slate-100 bg-slate-50">
      <EntityImage
        src={src}
        alt={alt}
        fill
        sizes="120px"
        unoptimized
        className="object-cover"
        fallback={
          <EntityImagePlaceholder className="flex h-full items-center justify-center text-xs uppercase tracking-[0.18em] text-slate-400" />
        }
      />
    </div>
  );
}
