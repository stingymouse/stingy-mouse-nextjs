"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export type PanelNavItem = {
  key: string;
  label: string;
  description?: string;
  icon?: React.ReactNode;
  badge?: number | string | null;
  group?: string;
  accessibleLabel?: string;
};

type PanelWorkspaceShellProps = {
  navLabel: string;
  items: PanelNavItem[];
  activeKey: string;
  onSelect: (key: string) => void;
  sidebarHeader?: React.ReactNode;
  sidebarFooter?: React.ReactNode;
  sectionTitle?: React.ReactNode;
  sectionDescription?: React.ReactNode;
  sectionIcon?: React.ReactNode;
  headerActions?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
};

type GroupedNavSection = {
  group: string | null;
  items: PanelNavItem[];
};

function groupNavItems(items: PanelNavItem[]): GroupedNavSection[] {
  const sections: GroupedNavSection[] = [];

  for (const item of items) {
    const groupName = item.group?.trim() || null;
    const currentSection = sections[sections.length - 1];
    if (currentSection && currentSection.group === groupName) {
      currentSection.items.push(item);
    } else {
      sections.push({ group: groupName, items: [item] });
    }
  }

  return sections;
}

export function PanelLoadingSkeleton({
  message,
  rows = 4,
}: {
  message: string;
  rows?: number;
}) {
  return (
    <div className="sm-card space-y-4 p-6 sm:p-8">
      <p className="m-0 text-sm font-medium text-[var(--sm-text-secondary)]">
        {message}
      </p>
      <div className="grid gap-4 lg:grid-cols-[16.5rem_1fr]">
        <div className="space-y-2">
          {Array.from({ length: rows }, (_, row) => (
            <div
              key={row}
              className="h-10 animate-pulse rounded-[var(--sm-radius-md)] bg-[var(--sm-surface-subtle)]"
            />
          ))}
        </div>
        <div className="h-52 animate-pulse rounded-[var(--sm-radius-lg)] bg-[var(--sm-surface-subtle)]" />
      </div>
    </div>
  );
}

export function PanelWorkspaceShell({
  navLabel,
  items,
  activeKey,
  onSelect,
  sidebarHeader,
  sidebarFooter,
  sectionTitle,
  sectionDescription,
  sectionIcon,
  headerActions,
  children,
  className,
}: PanelWorkspaceShellProps) {
  const sections = React.useMemo(() => groupNavItems(items), [items]);
  const hasGroups = sections.some((section) => section.group !== null);

  return (
    <div
      className={cn(
        "grid items-start gap-5 lg:grid-cols-[16.5rem_minmax(0,1fr)]",
        className,
      )}
    >
      <aside className="sm-card overflow-hidden lg:sticky lg:top-20">
        {sidebarHeader ? (
          <div className="border-b border-[var(--sm-border-subtle)] bg-[var(--sm-surface-subtle)] px-4 py-3.5">
            {sidebarHeader}
          </div>
        ) : null}

        <nav
          aria-label={navLabel}
          className="flex flex-row gap-1 overflow-x-auto p-2 lg:flex-col lg:gap-0 lg:overflow-visible lg:p-2.5"
        >
          {sections.map((section, sectionIndex) => (
            <React.Fragment key={section.group ?? `section-${sectionIndex}`}>
              {hasGroups && section.group ? (
                <div
                  className={cn(
                    "hidden px-2.5 pb-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--sm-text-muted)] lg:block",
                    sectionIndex > 0 ? "mt-3 border-t border-[var(--sm-border-subtle)] pt-3" : "pt-1",
                  )}
                >
                  {section.group}
                </div>
              ) : null}

              <div className="flex shrink-0 flex-row gap-1 lg:flex-col lg:gap-0.5">
                {section.items.map((item) => {
                  const isActive = item.key === activeKey;
                  const showBadge =
                    item.badge !== undefined &&
                    item.badge !== null &&
                    item.badge !== "";

                  return (
                    <button
                      key={item.key}
                      type="button"
                      aria-current={isActive ? "page" : undefined}
                      aria-label={item.accessibleLabel}
                      onClick={() => onSelect(item.key)}
                      className={cn(
                        "group relative flex shrink-0 cursor-pointer items-center justify-between gap-2.5 rounded-[var(--sm-radius-md)] px-3 py-2.5 text-left text-sm transition focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--sm-brand-500)] lg:w-full",
                        isActive
                          ? "bg-[var(--sm-surface-tint)] font-semibold text-[var(--sm-link)]"
                          : "font-medium text-[var(--sm-text-secondary)] hover:bg-[var(--sm-surface-subtle)] hover:text-[var(--sm-text)]",
                      )}
                    >
                      {isActive ? (
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-x-2 bottom-0 h-[2.5px] rounded-full bg-[var(--sm-primary)] lg:inset-y-1.5 lg:inset-x-auto lg:left-0 lg:h-auto lg:w-[3px]"
                        />
                      ) : null}

                      <span className="flex min-w-0 items-center gap-2.5">
                        {item.icon ? (
                          <span
                            aria-hidden="true"
                            className={cn(
                              "flex h-4 w-4 shrink-0 items-center justify-center text-[13px] transition",
                              isActive
                                ? "text-[var(--sm-link)]"
                                : "text-[var(--sm-text-muted)] group-hover:text-[var(--sm-text)]",
                            )}
                          >
                            {item.icon}
                          </span>
                        ) : null}
                        <span className="truncate">{item.label}</span>
                      </span>

                      {showBadge ? (
                        <span
                          aria-hidden="true"
                          className={cn(
                            "sm-numeral shrink-0 rounded-[var(--sm-radius-pill)] px-2 py-0.5 text-[11px] font-semibold",
                            isActive
                              ? "bg-[var(--sm-primary)] text-[var(--sm-primary-contrast)]"
                              : "bg-[var(--sm-surface-subtle)] text-[var(--sm-text-muted)] group-hover:bg-[var(--sm-surface)]",
                          )}
                        >
                          {typeof item.badge === "number"
                            ? item.badge.toLocaleString()
                            : item.badge}
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </div>
            </React.Fragment>
          ))}
        </nav>

        {sidebarFooter ? (
          <div className="hidden border-t border-[var(--sm-border-subtle)] bg-[var(--sm-surface-subtle)] px-4 py-3 lg:block">
            {sidebarFooter}
          </div>
        ) : null}
      </aside>

      <div className="sm-card min-w-0 overflow-hidden">
        {sectionTitle || headerActions ? (
          <div className="flex flex-col gap-3 border-b border-[var(--sm-border-subtle)] bg-[var(--sm-surface-subtle)] px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <div
              className={cn(
                "flex min-w-0 gap-3",
                sectionDescription ? "items-start" : "items-center",
              )}
            >
              {sectionIcon ? (
                <span
                  aria-hidden="true"
                  className={cn(
                    "flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface)] text-sm text-[var(--sm-link)]",
                    sectionDescription ? "mt-0.5" : undefined,
                  )}
                >
                  {sectionIcon}
                </span>
              ) : null}
              <div className="min-w-0">
                {sectionTitle ? (
                  <h2 className="m-0 text-base font-bold tracking-tight text-[var(--sm-text)] sm:text-lg">
                    {sectionTitle}
                  </h2>
                ) : null}
                {sectionDescription ? (
                  <p className="mt-0.5 mb-0 text-xs leading-5 text-[var(--sm-text-secondary)] sm:text-sm">
                    {sectionDescription}
                  </p>
                ) : null}
              </div>
            </div>

            {headerActions ? (
              <div className="flex shrink-0 flex-wrap items-center gap-2.5">
                {headerActions}
              </div>
            ) : null}
          </div>
        ) : null}

        <div className="p-5 sm:p-6">{children}</div>
      </div>
    </div>
  );
}
