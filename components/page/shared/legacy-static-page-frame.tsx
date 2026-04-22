"use client";

import { useRef, useState } from "react";

type LegacyStaticPageFrameProps = {
  src: string;
  title: string;
};

export function LegacyStaticPageFrame({
  src,
  title,
}: LegacyStaticPageFrameProps) {
  const [height, setHeight] = useState(720);
  const frameRef = useRef<HTMLIFrameElement | null>(null);

  return (
    <div
      data-component="LegacyStaticPageFrame"
      className="overflow-hidden rounded-[2rem] border border-[#d9eeee] bg-white shadow-[0_20px_50px_rgba(15,23,42,0.08)]"
    >
      <iframe
        ref={frameRef}
        title={title}
        src={src}
        width="100%"
        height={height}
        scrolling="no"
        frameBorder="0"
        className="w-full"
        onLoad={() => {
          try {
            const nextHeight =
              frameRef.current?.contentWindow?.document.body.scrollHeight ?? 720;
            setHeight(nextHeight);
          } catch {
            setHeight(720);
          }
        }}
      />
    </div>
  );
}
