"use client";

import * as React from "react";
import {
  CalendarOutlined,
  InboxOutlined,
  ReadOutlined,
  ShopOutlined,
  TagOutlined,
} from "@ant-design/icons";

import {
  splitHighlightSegments,
  type SearchEntityKind,
} from "@/components/page/search/search-helpers";
import { cn } from "@/lib/utils";

const ENTITY_BADGE_TONES: Record<SearchEntityKind, string> = {
  brand:
    "border-sky-500/25 bg-sky-500/10 text-[var(--sm-accent-ocean)]",
  item:
    "border-emerald-500/25 bg-emerald-500/10 text-[var(--sm-accent-emerald)]",
  site:
    "border-amber-500/25 bg-amber-500/10 text-[var(--sm-accent-amber)]",
  event:
    "border-rose-500/25 bg-rose-500/10 text-[var(--sm-accent-coral)]",
  news:
    "border-[var(--sm-brand-500)]/30 bg-[var(--sm-surface-tint)] text-[var(--sm-link)]",
};

export function SearchEntityIcon({
  kind,
  className = "text-xs",
}: {
  kind: SearchEntityKind;
  className?: string;
}) {
  switch (kind) {
    case "brand":
      return <TagOutlined aria-hidden="true" className={className} />;
    case "item":
      return <InboxOutlined aria-hidden="true" className={className} />;
    case "site":
      return <ShopOutlined aria-hidden="true" className={className} />;
    case "event":
      return <CalendarOutlined aria-hidden="true" className={className} />;
    case "news":
      return <ReadOutlined aria-hidden="true" className={className} />;
  }
}

export function SearchEntityBadge({
  kind,
  label,
  className,
}: {
  kind: SearchEntityKind;
  label: string;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-[var(--sm-radius-pill)] border px-2.5 py-0.5 text-[11px] font-semibold whitespace-nowrap",
        ENTITY_BADGE_TONES[kind],
        className,
      )}
    >
      <SearchEntityIcon kind={kind} className="text-[11px]" />
      <span>{label}</span>
    </span>
  );
}

export function HighlightedText({
  text,
  keyword,
}: {
  text: string;
  keyword: string;
}) {
  const segments = splitHighlightSegments(text, keyword);

  return (
    <>
      {segments.map((segment, index) =>
        segment.matched ? (
          <mark
            key={`${index}-${segment.text}`}
            className="rounded-[2px] bg-[var(--sm-primary-soft)] px-0.5 font-semibold text-[var(--sm-text)]"
          >
            {segment.text}
          </mark>
        ) : (
          <React.Fragment key={`${index}-${segment.text}`}>
            {segment.text}
          </React.Fragment>
        ),
      )}
    </>
  );
}
