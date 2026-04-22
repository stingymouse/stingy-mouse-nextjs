/* eslint-disable @next/next/no-img-element */

"use client";

import React from "react";

function getMouseIconPath(value: number, index: number) {
  const slot = index + 1;

  if (value <= index + 0.2) {
    return `/assets/theme-mouse/score/a${slot}.svg`;
  }

  if (value <= index + 0.8) {
    return `/assets/theme-mouse/score/b${slot}.svg`;
  }

  return `/assets/theme-mouse/score/c${slot}.svg`;
}

type MouseRatingInputProps = {
  value: number;
  onChange: (value: number) => void;
  disabled?: boolean;
  className?: string;
};

export function MouseRatingInput({
  value,
  onChange,
  disabled = false,
  className,
}: MouseRatingInputProps) {
  const [hoverValue, setHoverValue] = React.useState<number | null>(null);
  const displayValue = hoverValue ?? value;

  const resolveValueFromPointer = React.useCallback(
    (event: React.MouseEvent<HTMLButtonElement>, index: number) => {
      const bounds = event.currentTarget.getBoundingClientRect();
      const offset = event.clientX - bounds.left;
      return offset < bounds.width / 2 ? index + 0.5 : index + 1;
    },
    [],
  );

  return (
    <div
      data-component="MouseRatingInput"
      className={["inline-flex items-center gap-1", className].filter(Boolean).join(" ")}
      onMouseLeave={() => setHoverValue(null)}
      aria-label={`Rating: ${displayValue.toFixed(1)} out of 5`}
    >
      {Array.from({ length: 5 }).map((_, index) => (
        <button
          key={index}
          type="button"
          disabled={disabled}
          className="rounded-sm transition disabled:cursor-not-allowed"
          onMouseMove={(event) => {
            if (!disabled) {
              setHoverValue(resolveValueFromPointer(event, index));
            }
          }}
          onClick={(event) => {
            if (!disabled) {
              onChange(resolveValueFromPointer(event, index));
            }
          }}
          aria-label={`Set rating to ${index + 1}`}
        >
          <img
            src={getMouseIconPath(displayValue, index)}
            alt=""
            className="h-8 w-auto"
            aria-hidden="true"
          />
        </button>
      ))}
    </div>
  );
}
