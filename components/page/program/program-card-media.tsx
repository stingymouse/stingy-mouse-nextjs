"use client";

import {
  CreditCardOutlined,
  CrownOutlined,
  GiftOutlined,
} from "@ant-design/icons";
import React from "react";

import { EntityImage } from "@/components/page/shared/entity-image";
import type { ProgramSummary } from "@/lib/program-pricing";
import { cn } from "@/lib/utils";

type ProgramCardMediaProps = {
  program: Pick<
    ProgramSummary,
    "name" | "type" | "image" | "offering_image" | "offering_name"
  >;
  size?: "sm" | "md" | "lg";
  priority?: boolean;
  className?: string;
};

const SIZE_CLASSES: Record<NonNullable<ProgramCardMediaProps["size"]>, string> =
  {
    sm: "w-16 rounded-[var(--sm-radius-sm)]",
    md: "w-full sm:w-44 rounded-[var(--sm-radius-md)]",
    lg: "w-full max-w-[260px] sm:w-[230px] rounded-[var(--sm-radius-lg)]",
  };

function FallbackArtwork({
  program,
  compact,
}: {
  program: ProgramCardMediaProps["program"];
  compact: boolean;
}) {
  const Icon =
    program.type === "credit_card"
      ? CreditCardOutlined
      : program.type === "membership"
        ? CrownOutlined
        : GiftOutlined;

  const gradientClass =
    program.type === "credit_card"
      ? "from-emerald-900 via-emerald-800 to-teal-900 text-emerald-50"
      : program.type === "membership"
        ? "from-amber-700 via-amber-600 to-yellow-700 text-amber-50"
        : "from-slate-800 via-slate-700 to-emerald-900 text-slate-50";

  return (
    <div
      className={cn(
        "flex h-full w-full flex-col justify-between bg-gradient-to-br p-2.5",
        gradientClass,
      )}
    >
      <div className="flex items-center justify-between">
        <Icon
          aria-hidden="true"
          className={compact ? "text-sm opacity-90" : "text-lg opacity-90"}
        />
        {!compact && program.offering_name ? (
          <span className="max-w-[75%] truncate text-[10px] font-bold uppercase tracking-[0.12em] opacity-80">
            {program.offering_name}
          </span>
        ) : null}
      </div>
      {!compact ? (
        <span className="line-clamp-2 text-xs font-bold leading-4">
          {program.name}
        </span>
      ) : null}
    </div>
  );
}

export function ProgramCardMedia({
  program,
  size = "md",
  priority = false,
  className,
}: ProgramCardMediaProps) {
  const hasDedicatedImage = Boolean(program.image);
  const src = program.image ?? program.offering_image ?? null;
  const compact = size === "sm";

  return (
    <div
      className={cn(
        "relative aspect-[16/10] shrink-0 overflow-hidden border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] shadow-xs",
        SIZE_CLASSES[size],
        className,
      )}
    >
      <EntityImage
        src={src}
        alt={program.name}
        priority={priority}
        className={cn(
          "h-full w-full transition duration-200",
          hasDedicatedImage
            ? "object-cover"
            : compact
              ? "object-contain p-1.5"
              : "object-contain p-3",
        )}
        fallback={<FallbackArtwork program={program} compact={compact} />}
      />
    </div>
  );
}
