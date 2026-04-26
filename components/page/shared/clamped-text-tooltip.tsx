"use client";

import { useEffect, useRef, useState } from "react";
import { Tooltip } from "antd";

type ClampedTextTooltipProps = {
  text: string;
  className?: string;
};

export function ClampedTextTooltip({
  text,
  className,
}: ClampedTextTooltipProps) {
  const textRef = useRef<HTMLSpanElement | null>(null);
  const [isOverflowing, setIsOverflowing] = useState(false);

  useEffect(() => {
    const element = textRef.current;

    if (!element) {
      return;
    }

    const updateOverflow = () => {
      setIsOverflowing(element.scrollHeight > element.clientHeight + 1);
    };

    updateOverflow();

    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", updateOverflow);
      return () => window.removeEventListener("resize", updateOverflow);
    }

    const observer = new ResizeObserver(() => {
      updateOverflow();
    });
    observer.observe(element);

    return () => observer.disconnect();
  }, [text]);

  const content = (
    <span
      ref={textRef}
      title={isOverflowing ? text : undefined}
      className={["block max-w-full break-words overflow-hidden", className].filter(Boolean).join(" ")}
      style={{
        display: "-webkit-box",
        WebkitBoxOrient: "vertical",
        WebkitLineClamp: 2,
      }}
    >
      {text}
    </span>
  );

  if (!isOverflowing) {
    return content;
  }

  return (
    <Tooltip title={text}>
      {content}
    </Tooltip>
  );
}
