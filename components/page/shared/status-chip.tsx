"use client";

import React from "react";
import { Tooltip } from "antd";

type StatusChipProps = {
  label: string;
  description?: string;
  icon?: React.ReactNode;
  emoji?: string;
  className?: string;
};

export function StatusChip({
  label,
  description,
  icon,
  emoji,
  className,
}: StatusChipProps) {
  const chip = (
    <span
      data-component="StatusChip"
      className={[
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-[var(--sm-radius-pill)] border px-2.5 py-1 text-xs font-semibold leading-none tracking-[0.01em] transition-colors",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      aria-label={description || label}
    >
      {icon ? (
        <span aria-hidden="true" className="inline-flex shrink-0 text-[12px] leading-none opacity-85">
          {icon}
        </span>
      ) : emoji ? (
        <span aria-hidden="true" className="text-xs leading-none">
          {emoji}
        </span>
      ) : null}
      <span>{label}</span>
    </span>
  );

  if (!description) {
    return chip;
  }

  return <Tooltip title={description}>{chip}</Tooltip>;
}
