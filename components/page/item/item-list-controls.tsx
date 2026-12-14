"use client";

import { useRouter } from "next/navigation";
import { Select } from "antd";

import { ItemListBrandFilter } from "@/components/page/item/item-list-brand-filter";

type ItemListControlsProps = {
  sortOptions: Array<{
    label: string;
    href: string;
    active: boolean;
  }>;
  groupLabel: string;
  baseHref: string;
  currentBrandId?: string | null;
  currentBrandName?: string | null;
  brandLabel: string;
  brandPlaceholder: string;
  brandHint: string;
  brandLoadingText: string;
  brandEmptyText: string;
  brandClearLabel: string;
};

export function ItemListControls({
  sortOptions,
  groupLabel,
  baseHref,
  currentBrandId,
  currentBrandName,
  brandLabel,
  brandPlaceholder,
  brandHint,
  brandLoadingText,
  brandEmptyText,
  brandClearLabel,
}: ItemListControlsProps) {
  const router = useRouter();
  const activeOption = sortOptions.find((option) => option.active) ?? sortOptions[0] ?? null;

  return (
    <div
      data-component="ItemListControls"
      className="flex flex-wrap items-end gap-3 rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface)] px-3.5 py-3 shadow-xs lg:flex-nowrap"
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

      <div className="min-w-[14rem] flex-1">
        <ItemListBrandFilter
          baseHref={baseHref}
          currentBrandId={currentBrandId}
          currentBrandName={currentBrandName}
          label={brandLabel}
          placeholder={brandPlaceholder}
          hint={brandHint}
          loadingText={brandLoadingText}
          emptyText={brandEmptyText}
          clearLabel={brandClearLabel}
          compact
        />
      </div>
    </div>
  );
}
