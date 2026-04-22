"use client";

/* eslint-disable @next/next/no-img-element */

import { useEffect, useState } from "react";

type EntityImageCarouselProps = {
  images: string[];
  alt: string;
  fit?: "cover" | "contain";
  className?: string;
  frameClassName?: string;
  imageClassName?: string;
  emptyClassName?: string;
  emptyLabel?: string;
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
  emptyLabel = "No images",
}: EntityImageCarouselProps) {
  const normalizedImages = [...new Set(
    images.map((image) => image.trim()).filter((image) => image.length > 0),
  )];
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    if (!normalizedImages.length) {
      setCurrentIndex(0);
      return;
    }

    if (currentIndex >= normalizedImages.length) {
      setCurrentIndex(0);
    }
  }, [currentIndex, normalizedImages.length]);

  if (!normalizedImages.length) {
    return (
      <div
        data-component="EntityImageCarousel"
        className={joinClasses(
          "flex items-center justify-center text-sm uppercase tracking-[0.16em] text-slate-400",
          emptyClassName,
        )}
      >
        {emptyLabel}
      </div>
    );
  }

  if (normalizedImages.length === 1) {
    return (
      <div data-component="EntityImageCarousel" className={className}>
        <div className={frameClassName}>
          <img
            src={normalizedImages[0]}
            alt={alt}
            className={joinClasses(
              "h-full w-full",
              fit === "contain" ? "object-contain" : "object-cover",
              imageClassName,
            )}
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
          style={{ transform: `translateX(-${currentIndex * 100}%)` }}
        >
          {normalizedImages.map((image, index) => (
            <div key={`${image}-${index}`} className="min-w-full">
              <div className={frameClassName}>
                <img
                  src={image}
                  alt={`${alt} ${index + 1}`}
                  className={joinClasses(
                    "h-full w-full",
                    fit === "contain" ? "object-contain" : "object-cover",
                    imageClassName,
                  )}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      <button
        type="button"
        onClick={goPrevious}
        aria-label="Previous image"
        className="absolute left-4 top-1/2 z-10 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-slate-900/55 text-lg text-white transition hover:bg-slate-900/75"
      >
        ‹
      </button>

      <button
        type="button"
        onClick={goNext}
        aria-label="Next image"
        className="absolute right-4 top-1/2 z-10 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-slate-900/55 text-lg text-white transition hover:bg-slate-900/75"
      >
        ›
      </button>

      <div className="pointer-events-none absolute right-4 top-4 z-10 rounded-full bg-slate-900/70 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-white/90">
        {currentIndex + 1} / {normalizedImages.length}
      </div>

      <div className="absolute bottom-4 left-1/2 z-10 flex -translate-x-1/2 gap-2">
        {normalizedImages.map((image, index) => (
          <button
            key={`${image}-dot-${index}`}
            type="button"
            aria-label={`Go to image ${index + 1}`}
            onClick={() => setCurrentIndex(index)}
            className={joinClasses(
              "h-[3px] w-8 transition",
              index === currentIndex ? "bg-white" : "bg-white/45 hover:bg-white/70",
            )}
          />
        ))}
      </div>
    </div>
  );
}
