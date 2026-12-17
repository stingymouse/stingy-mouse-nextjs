"use client";

import Image from "next/image";
import { useState, type ReactNode } from "react";

type NewsThumbnailProps = {
  src: string | null;
  alt: string;
  fallback: ReactNode;
};

function isSupportedImageUrl(src: string) {
  if (src.startsWith("/")) {
    return true;
  }

  try {
    const { protocol } = new URL(src);
    return protocol === "http:" || protocol === "https:";
  } catch {
    return false;
  }
}

export function NewsThumbnail({ src, alt, fallback }: NewsThumbnailProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const imageSrc = src?.trim();

  if (!imageSrc || failedSrc === imageSrc || !isSupportedImageUrl(imageSrc)) {
    return fallback;
  }

  return (
    <Image
      src={imageSrc}
      alt={alt}
      fill
      unoptimized
      className="object-cover"
      onError={() => setFailedSrc(imageSrc)}
    />
  );
}
