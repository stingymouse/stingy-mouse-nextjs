/* eslint-disable @next/next/no-img-element */

"use client";

import React from "react";

import { getMouseIconPath } from "@/components/page/shared/mouse-rating-display";
import { useLocaleOrDefault } from "@/components/providers/locale-provider";
import { formatMessage } from "@/i18n/format";
import { getCommonMessages } from "@/i18n/get-common-messages";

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
  const locale = useLocaleOrDefault();
  const uiMessages = getCommonMessages(locale).ui;
  const [hoverValue, setHoverValue] = React.useState<number | null>(null);
  const displayValue = hoverValue ?? value;

  const resolveValueFromPointer = React.useCallback(
    (event: React.MouseEvent<HTMLButtonElement>, index: number) => {
      // Keyboard activation (Enter/Space) fires click with detail === 0.
      if (event.detail === 0) {
        return index + 1;
      }
      const bounds = event.currentTarget.getBoundingClientRect();
      const offset = event.clientX - bounds.left;
      return offset < bounds.width / 2 ? index + 0.5 : index + 1;
    },
    [],
  );

  const handleKeyDown = React.useCallback(
    (event: React.KeyboardEvent<HTMLButtonElement>) => {
      if (disabled) {
        return;
      }
      if (event.key === "ArrowRight" || event.key === "ArrowUp") {
        event.preventDefault();
        onChange(Math.min(5, Math.round((value + 0.5) * 2) / 2));
      } else if (event.key === "ArrowLeft" || event.key === "ArrowDown") {
        event.preventDefault();
        onChange(Math.max(0.5, Math.round((value - 0.5) * 2) / 2));
      }
    },
    [disabled, onChange, value],
  );

  return (
    <div
      role="group"
      data-component="MouseRatingInput"
      className={["inline-flex items-center gap-1", className].filter(Boolean).join(" ")}
      onMouseLeave={() => setHoverValue(null)}
      aria-label={formatMessage(uiMessages.ratingInputAria, {
        value: displayValue.toFixed(1),
      })}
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
          onKeyDown={handleKeyDown}
          aria-label={formatMessage(uiMessages.setRatingTo, { value: index + 1 })}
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
