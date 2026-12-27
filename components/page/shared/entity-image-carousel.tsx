"use client";

import { useState } from "react";

import { useLocaleOrDefault } from "@/components/providers/locale-provider";
import { formatMessage } from "@/i18n/format";
import { getEntityDetailMessages } from "@/i18n/get-entity-detail-messages";
import { EntityImage, EntityImagePlaceholder } from "./entity-image";

type EntityImageCarouselProps = {
  images: string[];
  alt: string;
  fit?: "cover" | "contain";
  className?: string;
  frameClassName?: string;
  imageClassName?: string;
  emptyClassName?: string;
  emptyLabel?: string;
  priority?: boolean;
};

function joinClasses(...classes: Array<string | null | undefined | false>) {
  return classes.filter(Boolean).join(" ");
}

export function EntityImageCarousel({
  images,
  alt,
  fit = "cover",
  className,
  frameClassName,
  imageClassName,
  emptyClassName,
  emptyLabel,
  priority = false,
}: EntityImageCarouselProps) {
  const locale = useLocaleOrDefault();
  const carouselCopy = getEntityDetailMessages(locale).carousel;
  const normalizedImages = [...new Set(
    images.map((image) => image.trim()).filter((image) => image.length > 0),
  )];
  const [currentIndex, setCurrentIndex] = useState(0);
  const safeIndex =
    normalizedImages.length > 0 && currentIndex < normalizedImages.length ? currentIndex : 0;
  const fallback = (
    <EntityImagePlaceholder
      label={emptyLabel}
      className="flex h-full items-center justify-center text-sm uppercase tracking-[0.16em] text-[var(--sm-text-muted)]"
    />
  );
  const imageClasses = joinClasses(
    "h-full w-full",
    fit === "contain" ? "object-contain" : "object-cover",
    imageClassName,
  );

  if (!normalizedImages.length) {
    return (
      <div
        data-component="EntityImageCarousel"
        className={joinClasses("flex items-center justify-center", emptyClassName)}
      >
        {fallback}
      </div>
    );
  }

  if (normalizedImages.length === 1) {
    return (
      <div data-component="EntityImageCarousel" className={className}>
        <div className={frameClassName}>
          <EntityImage
            src={normalizedImages[0]}
            alt={alt}
            className={imageClasses}
            fallback={fallback}
            priority={priority}
            unoptimized
          />
        </div>
      </div>
    );
  }

  const goPrevious = () => {
    setCurrentIndex((index) =>
      index === 0 ? normalizedImages.length - 1 : index - 1,
    );
  };

  const goNext = () => {
    setCurrentIndex((index) =>
      index === normalizedImages.length - 1 ? 0 : index + 1,
    );
  };

  return (
    <div
      data-component="EntityImageCarousel"
      className={joinClasses("relative", className)}
    >
      <div className="overflow-hidden">
        <div
          className="flex h-full transition-transform duration-300 ease-out"
          style={{ transform: `translateX(-${safeIndex * 100}%)` }}
        >
          {normalizedImages.map((image, index) => (
            <div key={`${image}-${index}`} className="min-w-full">
              <div className={frameClassName}>
                <EntityImage
                  src={image}
                  alt={`${alt} ${index + 1}`}
                  className={imageClasses}
                  fallback={fallback}
                  priority={priority && index === 0}
                  fetchPriority={index === 0 ? (priority ? "high" : undefined) : "low"}
                  unoptimized
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      <button
        type="button"
        onClick={goPrevious}
        aria-label={carouselCopy.previousImageAria}
        className="absolute left-4 top-1/2 z-10 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-slate-900/55 text-lg text-white transition hover:bg-slate-900/75"
      >
        ‹
      </button>

      <button
        type="button"
        onClick={goNext}
        aria-label={carouselCopy.nextImageAria}
        className="absolute right-4 top-1/2 z-10 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-slate-900/55 text-lg text-white transition hover:bg-slate-900/75"
      >
        ›
      </button>

      <div className="pointer-events-none absolute right-4 top-4 z-10 rounded-full bg-slate-900/70 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-white/90">
        {safeIndex + 1} / {normalizedImages.length}
      </div>

      <div className="absolute bottom-2 left-1/2 z-10 flex -translate-x-1/2 gap-2">
        {normalizedImages.map((image, index) => (
          <button
            key={`${image}-dot-${index}`}
            type="button"
            aria-label={formatMessage(carouselCopy.goToImageAria, { index: index + 1 })}
            aria-current={index === safeIndex ? "true" : undefined}
            onClick={() => setCurrentIndex(index)}
            className="flex h-6 w-8 cursor-pointer items-center justify-center"
          >
            <span
              data-preserve-light="true"
              className={joinClasses(
                "block h-[3px] w-full transition",
                index === safeIndex ? "bg-white" : "bg-white/45 hover:bg-white/70",
              )}
            />
          </button>
        ))}
      </div>
    </div>
  );
}
