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
      className="border border-[#cfeeed] bg-[linear-gradient(180deg,rgba(255,255,255,0.94),rgba(244,252,252,0.96))] p-4 shadow-[0_18px_36px_rgba(0,179,179,0.08)] backdrop-blur"
    >
      <div className="flex flex-wrap items-end gap-4 lg:flex-nowrap">
        <div className="min-w-[14rem] flex-1">
          <p className="text-[0.68rem] font-semibold uppercase tracking-[0.18em] text-[#5f99a0]">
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
            className={[
              "mt-2 w-full",
              "[&_.ant-select-selector]:!h-11",
              "[&_.ant-select-selector]:!rounded-[var(--sm-radius-md)]",
              "[&_.ant-select-selector]:!border-[#cfe3e6]",
              "[&_.ant-select-selector]:!bg-white",
              "[&_.ant-select-selector]:!px-3",
              "[&_.ant-select-selector]:!shadow-none",
              "[&_.ant-select-selection-item]:!self-center",
              "[&_.ant-select-selection-item]:!text-sm",
              "[&_.ant-select-selection-item]:!font-medium",
              "[&_.ant-select-selection-item]:!text-slate-800",
            ].join(" ")}
            popupMatchSelectWidth
          />
        </div>

        <div className="min-w-[16rem] flex-1">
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
    </div>
  );
}
