"use client";

import * as React from "react";
import { Input } from "antd";

import { EmojiPickerButton } from "@/components/page/shared/emoji-picker-button";
import { expandEmojiShortcodes } from "@/lib/emoji";

type TextAreaProps = React.ComponentProps<typeof Input.TextArea>;

type Props = Omit<TextAreaProps, "value" | "onChange" | "onBlur"> & {
  value?: string;
  onChange?: TextAreaProps["onChange"];
  onValueChange?: (next: string) => void;
  onBlur?: TextAreaProps["onBlur"];
};

function makeSyntheticChangeEvent(value: string) {
  return {
    target: { value },
    currentTarget: { value },
  } as unknown as React.ChangeEvent<HTMLTextAreaElement>;
}

export function EmojiTextArea({
  value,
  onChange,
  onValueChange,
  onBlur,
  ...rest
}: Props) {
  const wrapperRef = React.useRef<HTMLDivElement>(null);
  const pendingSelectionRef = React.useRef<number | null>(null);
  const currentValue = value ?? "";

  const getTextarea = React.useCallback(
    () => wrapperRef.current?.querySelector("textarea") ?? null,
    [],
  );

  React.useEffect(() => {
    if (pendingSelectionRef.current === null) {
      return;
    }

    const textarea = getTextarea();
    if (textarea) {
      textarea.focus();
      textarea.setSelectionRange(
        pendingSelectionRef.current,
        pendingSelectionRef.current,
      );
    }
    pendingSelectionRef.current = null;
  }, [value, getTextarea]);

  const emitNext = React.useCallback(
    (next: string) => {
      onValueChange?.(next);
      if (!onValueChange) {
        onChange?.(makeSyntheticChangeEvent(next));
      }
    },
    [onChange, onValueChange],
  );

  const handlePick = React.useCallback(
    (char: string) => {
      const textarea = getTextarea();
      const start = textarea?.selectionStart ?? currentValue.length;
      const end = textarea?.selectionEnd ?? currentValue.length;
      const next = `${currentValue.slice(0, start)}${char}${currentValue.slice(end)}`;

      pendingSelectionRef.current = start + char.length;
      emitNext(next);
    },
    [currentValue, emitNext, getTextarea],
  );

  const handleBlur = React.useCallback(
    (event: React.FocusEvent<HTMLTextAreaElement>) => {
      const expanded = expandEmojiShortcodes(currentValue);
      if (expanded !== currentValue) {
        emitNext(expanded);
      }
      onBlur?.(event);
    },
    [currentValue, emitNext, onBlur],
  );

  return (
    <div ref={wrapperRef} className="flex items-start gap-2">
      <Input.TextArea
        {...rest}
        value={value}
        onChange={(event) => {
          onChange?.(event);
          onValueChange?.(event.target.value);
        }}
        onBlur={handleBlur}
      />
      <EmojiPickerButton onPick={handlePick} />
    </div>
  );
}