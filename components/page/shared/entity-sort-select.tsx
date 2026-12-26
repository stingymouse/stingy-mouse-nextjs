"use client";

import { useRouter } from "next/navigation";
import { Select } from "antd";

export type EntitySortOption = {
  label: string;
  href: string;
  active: boolean;
};

type EntitySortSelectProps = {
  sortOptions: EntitySortOption[];
  groupLabel: string;
  componentName?: string;
};

export function EntitySortSelect({
  sortOptions,
  groupLabel,
  componentName = "EntitySortSelect",
}: EntitySortSelectProps) {
  const router = useRouter();
  const activeOption = sortOptions.find((option) => option.active) ?? sortOptions[0] ?? null;

  return (
    <div
      data-component={componentName}
      className="min-w-[14rem] rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface)] px-3.5 py-3 shadow-xs"
    >
      <p className="mb-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--sm-text-muted)]">
        {groupLabel}
      </p>
      <Select
        value={activeOption?.href}
        aria-label={groupLabel}
        onChange={(href) => {
          if (href && href !== activeOption?.href) {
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
  );
}
