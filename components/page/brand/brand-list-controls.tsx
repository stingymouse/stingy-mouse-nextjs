"use client";

import { useRouter } from "next/navigation";
import { Select } from "antd";

type BrandListControlsProps = {
  sortOptions: Array<{
    label: string;
    href: string;
    active: boolean;
  }>;
  groupLabel: string;
};

export function BrandListControls({
  sortOptions,
  groupLabel,
}: BrandListControlsProps) {
  const router = useRouter();
  const activeOption = sortOptions.find((option) => option.active) ?? sortOptions[0] ?? null;

  return (
    <div
      data-component="BrandListControls"
      className="border border-[#cfeeed] bg-[linear-gradient(180deg,rgba(255,255,255,0.94),rgba(244,252,252,0.96))] p-4 shadow-[0_18px_36px_rgba(0,179,179,0.08)] backdrop-blur"
    >
      <div className="min-w-[14rem]">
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
            "mt-2 w-full min-w-[14rem]",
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
    </div>
  );
}
