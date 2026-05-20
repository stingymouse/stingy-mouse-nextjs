import Image from "next/image";

const backendOrigin = (
  process.env.NEXT_PUBLIC_BACKEND_ORIGIN ??
  process.env.BACKEND_ORIGIN ??
  ""
).replace(/\/$/, "");

let backendHostname: string | null = null;

if (backendOrigin) {
  try {
    backendHostname = new URL(backendOrigin).hostname;
  } catch {
    backendHostname = null;
  }
}

type EntityImageProps = {
  src: string;
  alt: string;
  width: number;
  height: number;
  sizes?: string;
  className?: string;
  priority?: boolean;
};

function canOptimizeImage(src: string) {
  if (src.startsWith("/")) {
    return true;
  }

  if (!backendHostname) {
    return false;
  }

  try {
    return new URL(src).hostname === backendHostname;
  } catch {
    return false;
  }
}

export function EntityImage({
  src,
  alt,
  width,
  height,
  sizes,
  className,
  priority = false,
}: EntityImageProps) {
  if (canOptimizeImage(src)) {
    return (
      <Image
        src={src}
        alt={alt}
        width={width}
        height={height}
        sizes={sizes}
        className={className}
        priority={priority}
      />
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      width={width}
      height={height}
      className={className}
      loading={priority ? undefined : "lazy"}
    />
  );
}
