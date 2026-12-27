"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

import { useLocaleOrDefault } from "@/components/providers/locale-provider";
import { getCommonMessages } from "@/i18n/get-common-messages";

type DiscussionCountEventDetail = {
  entityId: string;
  discussionCount: number;
};

export function useLiveDiscussionCount(
  entityId: string,
  eventName: string,
  initialCount?: number,
) {
  const [liveCount, setLiveCount] = useState<DiscussionCountEventDetail | null>(
    null,
  );

  useEffect(() => {
    const onCountChange = (event: Event) => {
      const detail = (event as CustomEvent<DiscussionCountEventDetail>).detail;
      if (detail?.entityId === entityId) {
        setLiveCount(detail);
      }
    };

    window.addEventListener(eventName, onCountChange);
    return () => window.removeEventListener(eventName, onCountChange);
  }, [entityId, eventName]);

  return liveCount?.entityId === entityId
    ? liveCount.discussionCount
    : initialCount;
}

type EntityDiscussionSectionHeaderProps = {
  title: string;
  count: number;
  variant?: "pill" | "parens";
};

export function EntityDiscussionHeading({
  title,
  count,
  variant = "pill",
}: EntityDiscussionSectionHeaderProps) {
  if (variant === "parens") {
    return (
      <h2 className="border-b border-[var(--sm-border)] pb-4 text-base font-semibold text-[var(--sm-text)]">
        {title}{" "}
        <span className="text-[var(--sm-text-secondary)]">({count})</span>
      </h2>
    );
  }

  return (
    <h2 className="flex items-center gap-2 border-b border-[var(--sm-border)] pb-3 text-base font-semibold text-[var(--sm-text)]">
      {title}{" "}
      <span className="sm-numeral inline-flex min-w-6 justify-center rounded-[var(--sm-radius-pill)] bg-[var(--sm-surface-tint)] px-2 py-0.5 text-xs font-bold text-[var(--sm-link)]">
        {count}
      </span>
    </h2>
  );
}

type ScrollableDiscussionFrameProps = {
  entityId: string;
  eventName: string;
  title?: string;
  initialCount?: number;
  scrollToDiscussion?: boolean;
  children: ReactNode;
};

export function EntityDiscussionFrame({
  entityId,
  eventName,
  title,
  initialCount,
  scrollToDiscussion = false,
  children,
}: ScrollableDiscussionFrameProps) {
  const locale = useLocaleOrDefault();
  const resolvedTitle = title ?? getCommonMessages(locale).ui.discussionHeading;
  const containerRef = useRef<HTMLDivElement>(null);
  const count = useLiveDiscussionCount(entityId, eventName, initialCount);

  useEffect(() => {
    if (scrollToDiscussion) {
      containerRef.current?.scrollIntoView({ block: "start" });
    }
  }, [entityId, scrollToDiscussion]);

  if (count === undefined) {
    return <>{children}</>;
  }

  return (
    <div ref={containerRef} className="scroll-mt-24 space-y-5">
      <EntityDiscussionHeading title={resolvedTitle} count={count} />
      {children}
    </div>
  );
}
