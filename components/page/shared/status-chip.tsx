"use client";

import React from "react";
import { Tooltip } from "antd";

type StatusChipProps = {
  label: string;
  description?: string;
  emoji?: string;
  className?: string;
};

export function StatusChip({
  label,
  description,
  emoji,
  className,
}: StatusChipProps) {
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  const chip = (
    <span
      data-component="StatusChip"
      className={[
        "inline-flex items-center gap-2 whitespace-nowrap rounded-xl border px-4 py-2 text-sm font-medium leading-none",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      aria-label={description || label}
    >
      {emoji ? (
        <span aria-hidden="true" className="text-base leading-none">
          {emoji}
        </span>
      ) : null}
      <span>{label}</span>
    </span>
  );

  if (!description) {
    return chip;
  }

  return mounted ? <Tooltip title={description}>{chip}</Tooltip> : chip;
}
