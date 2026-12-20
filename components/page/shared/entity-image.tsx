"use client";

import Image from "next/image";
import { useState, type ReactNode } from "react";

import { useLocaleOrDefault } from "@/components/providers/locale-provider";
import { getAppMessages } from "@/i18n/get-app-messages";

type EntityImageProps = {
  src: string | null;
  alt: string;
  width?: number;
  height?: number;
  fill?: boolean;
  sizes?: string;
  className?: string;
  priority?: boolean;
  fetchPriority?: "high" | "low" | "auto";
  unoptimized?: boolean;
  fallback?: ReactNode;
};

const relativeImageBase = "https://local.invalid";

function normalizeImageSrc(src: string | null) {
  const value = src?.trim();
  if (!value) return null;

  try {
    const url = new URL(value, value.startsWith("/") ? relativeImageBase : undefined);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;

    const path = `${url.pathname}${url.search}${url.hash}`;
    if (value.startsWith("//")) return `//${url.host}${path}`;
    if (value.startsWith("/") && url.origin === relativeImageBase) return value;
    return url.href;
  } catch {
    return null;
  }
}

const backendImageOrigin = normalizeImageSrc(process.env.NEXT_PUBLIC_BACKEND_ORIGIN ?? null);

function canOptimizeImage(src: string) {
  if (src.startsWith("//")) return false;
  if (src.startsWith("/")) return true;

  return Boolean(
    backendImageOrigin &&
      !backendImageOrigin.startsWith("/") &&
      new URL(src).origin === new URL(backendImageOrigin).origin,
  );
}

export function EntityImagePlaceholder({
  label,
  className,
}: {
  label?: string;
  className?: string;
}) {
  const locale = useLocaleOrDefault();
  return <span className={className}>{label ?? getAppMessages(locale).search.noImage}</span>;
}

export function EntityImage({
  src,
  alt,
  width,
  height,
  fill,
  sizes,
  className,
  priority = false,
  fetchPriority,
  unoptimized = false,
  fallback = null,
}: EntityImageProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const imageSrc = normalizeImageSrc(src);
  if (!imageSrc || failedSrc === imageSrc) return fallback;

  const loadDirectly = unoptimized || !canOptimizeImage(imageSrc);
  const handleError = () => setFailedSrc(imageSrc);
  const resolvedFetchPriority = fetchPriority ?? (priority ? "high" : undefined);

  if (!fill && (loadDirectly || !width || !height)) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={imageSrc}
        alt={alt}
        width={width}
        height={height}
        className={className}
        loading={priority ? undefined : "lazy"}
        fetchPriority={resolvedFetchPriority}
        onError={handleError}
        ref={(image) => {
          // A direct image can fail before React attaches the error handler.
          if (image?.complete && image.naturalWidth === 0) handleError();
        }}
      />
    );
  }

  return (
    <Image
      src={imageSrc}
      alt={alt}
      width={width}
      height={height}
      fill={fill}
      sizes={sizes}
      className={className}
      preload={priority}
      fetchPriority={resolvedFetchPriority}
      unoptimized={loadDirectly}
      onError={handleError}
    />
  );
}
