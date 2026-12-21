"use client";

import { useRouter } from "next/navigation";
import { Select, Switch } from "antd";

import { startGlobalLoading } from "@/lib/global-loading-events";

type NewsListControlsProps = {
  sortOptions: Array<{
    label: string;
    href: string;
    active: boolean;
  }>;
  groupLabel: string;
  updatesLabel: string;
  onLabel: string;
  offLabel: string;
  toggleHref: string;
  includeCrawled: boolean;
};

export function NewsListControls({
  sortOptions,
  groupLabel,
  updatesLabel,
  onLabel,
  offLabel,
  toggleHref,
  includeCrawled,
}: NewsListControlsProps) {
  const router = useRouter();
  const activeOption =
    sortOptions.find((option) => option.active) ?? sortOptions[0] ?? null;

  return (
    <div
      data-component="NewsListControls"
      className="flex flex-wrap items-end gap-3 rounded-[var(--sm-radius-lg)] border border-[var(--sm-border)] bg-[var(--sm-surface)] px-4 py-3 shadow-xs sm:flex-nowrap"
    >
      <div className="min-w-[12rem] flex-1">
        <p className="mb-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--sm-text-muted)]">
          {groupLabel}
        </p>
        <Select
          value={activeOption?.href}
          aria-label={groupLabel}
          onChange={(href) => {
            if (href && href !== activeOption?.href) {
              startGlobalLoading();
              router.push(href, { scroll: false });
            }
          }}
          options={sortOptions.map((option) => ({
            value: option.href,
            label: option.label,
          }))}
          className="w-full"
          popupMatchSelectWidth
        />
      </div>

      <div
        aria-hidden="true"
        className="hidden h-9 w-px self-end bg-[var(--sm-border-subtle)] sm:block"
      />

      <div className="shrink-0">
        <p className="mb-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--sm-text-muted)]">
          {updatesLabel}
        </p>
        <div className="flex h-9 items-center gap-2.5 rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] px-3 transition hover:border-[var(--sm-border-strong)]">
          <Switch
            size="small"
            checked={includeCrawled}
            aria-label={updatesLabel}
            className="auto-posted-switch"
            onChange={(checked) => {
              try {
                window.localStorage.setItem(
                  "StingyMouse-Get-Mouse-Update",
                  checked ? "true" : "false",
                );
              } catch {
                // ignore storage errors
              }
              startGlobalLoading();
              router.push(toggleHref, { scroll: false });
            }}
          />
          <span className="text-xs font-semibold text-[var(--sm-text-secondary)]">
            {includeCrawled ? onLabel : offLabel}
          </span>
        </div>
      </div>
    </div>
  );
}
