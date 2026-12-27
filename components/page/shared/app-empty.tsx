"use client";

import type { CSSProperties } from "react";
import { Empty, type EmptyProps } from "antd";

import { SleepingMouseIllustration } from "@/components/page/shared/empty-state-card";

type AppEmptyProps = Omit<EmptyProps, "image" | "styles"> & {
  compact?: boolean;
  styles?: {
    root?: CSSProperties;
    image?: CSSProperties;
    description?: CSSProperties;
    footer?: CSSProperties;
  };
};

const EMPTY_IMAGE_STYLE: CSSProperties = {
  height: "auto",
  marginBottom: 8,
};

export function AppEmpty({
  compact = false,
  className,
  styles,
  ...rest
}: AppEmptyProps) {
  return (
    <Empty
      {...rest}
      className={className}
      image={<SleepingMouseIllustration size={compact ? "sm" : "md"} />}
      styles={{
        ...styles,
        image: {
          ...EMPTY_IMAGE_STYLE,
          ...styles?.image,
        },
      }}
    />
  );
}
