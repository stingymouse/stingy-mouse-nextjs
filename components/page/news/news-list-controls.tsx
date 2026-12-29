"use client";

import { AppstoreOutlined, UnorderedListOutlined } from "@ant-design/icons";
import { useRouter } from "next/navigation";
import { Select, Switch } from "antd";

import { startGlobalLoading } from "@/lib/global-loading-events";

export type NewsListViewMode = "grid" | "list";

type NewsListControlsProps = {
  sortOptions: Array<{
    label: string;
    href: string;
    active: boolean;
  }>;
  groupLabel: string;
  typeOptions?: Array<{
    label: string;
    href: string;
    active: boolean;
  }>;
  typeLabel?: string;
  updatesLabel: string;
  onLabel: string;
  offLabel: string;
  toggleHref: string;
  includeCrawled: boolean;
  viewMode?: NewsListViewMode;
  onViewModeChange?: (mode: NewsListViewMode) => void;
  viewLabel?: string;
  gridLabel?: string;
  listLabel?: string;
};

export function NewsListControls({
  sortOptions,
  groupLabel,
  typeOptions,
  typeLabel = "Type",
  updatesLabel,
  onLabel,
  offLabel,
  toggleHref,
  includeCrawled,
  viewMode,
  onViewModeChange,
  viewLabel = "View",
  gridLabel = "Grid",
  listLabel = "List",
}: NewsListControlsProps) {
  const router = useRouter();
  const activeOption =
    sortOptions.find((option) => option.active) ?? sortOptions[0] ?? null;
  const activeTypeOption =
    typeOptions?.find((option) => option.active) ?? typeOptions?.[0] ?? null;

  return (
    <div
      data-component="NewsListControls"
      className="flex flex-wrap items-end gap-3 rounded-[var(--sm-radius-lg)] border border-[var(--sm-border)] bg-[var(--sm-surface)] px-4 py-3 shadow-xs lg:flex-nowrap"
    >
      <div className="min-w-[10.5rem] flex-1">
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

      {typeOptions && typeOptions.length > 0 ? (
        <>
          <div
            aria-hidden="true"
            className="hidden h-9 w-px self-end bg-[var(--sm-border-subtle)] lg:block"
          />
          <div className="min-w-[9.5rem] shrink-0">
            <p className="mb-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--sm-text-muted)]">
              {typeLabel}
            </p>
            <Select
              value={activeTypeOption?.href}
              aria-label={typeLabel}
              onChange={(href) => {
                if (href && href !== activeTypeOption?.href) {
                  startGlobalLoading();
                  router.push(href, { scroll: false });
                }
              }}
              options={typeOptions.map((option) => ({
                value: option.href,
                label: option.label,
              }))}
              className="w-full"
              popupMatchSelectWidth={false}
            />
          </div>
        </>
      ) : null}

      <div
        aria-hidden="true"
        className="hidden h-9 w-px self-end bg-[var(--sm-border-subtle)] lg:block"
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

      {viewMode && onViewModeChange ? (
        <>
          <div
            aria-hidden="true"
            className="hidden h-9 w-px self-end bg-[var(--sm-border-subtle)] sm:block"
          />
          <div className="shrink-0">
            <p className="mb-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--sm-text-muted)]">
              {viewLabel}
            </p>
            <div
              role="group"
              aria-label={viewLabel}
              className="flex h-9 items-center gap-1 rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] p-1"
            >
              <button
                type="button"
                aria-pressed={viewMode === "grid"}
                onClick={() => onViewModeChange("grid")}
                className={[
                  "inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[var(--sm-radius-sm)] px-2.5 text-xs font-semibold transition",
                  viewMode === "grid"
                    ? "bg-[var(--sm-primary)] text-[var(--sm-primary-contrast)] shadow-xs"
                    : "text-[var(--sm-text-secondary)] hover:bg-[var(--sm-surface)] hover:text-[var(--sm-text)]",
                ].join(" ")}
              >
                <AppstoreOutlined aria-hidden="true" />
                <span>{gridLabel}</span>
              </button>
              <button
                type="button"
                aria-pressed={viewMode === "list"}
                onClick={() => onViewModeChange("list")}
                className={[
                  "inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[var(--sm-radius-sm)] px-2.5 text-xs font-semibold transition",
                  viewMode === "list"
                    ? "bg-[var(--sm-primary)] text-[var(--sm-primary-contrast)] shadow-xs"
                    : "text-[var(--sm-text-secondary)] hover:bg-[var(--sm-surface)] hover:text-[var(--sm-text)]",
                ].join(" ")}
              >
                <UnorderedListOutlined aria-hidden="true" />
                <span>{listLabel}</span>
              </button>
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
}
