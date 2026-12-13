"use client";

import type { ReactNode } from "react";
import React from "react";
import { useRouter } from "next/navigation";
import { Popover, Select } from "antd";

import { startGlobalLoading } from "@/lib/global-loading-events";

type FilterSortOption = {
  label: string;
  href: string;
  active: boolean;
};

type FilterSortPopoverProps = {
  options: FilterSortOption[];
  buttonLabel?: string;
  groupLabel?: string;
  extra?: ReactNode;
  inline?: boolean;
  inlineRow?: boolean;
};

export function FilterSortPopover({
  options,
  buttonLabel = "Filter / Sort",
  groupLabel = "Sort",
  extra,
  inline = false,
  inlineRow = false,
}: FilterSortPopoverProps) {
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const activeOption = options.find((option) => option.active) ?? options[0] ?? null;
  const selectControl = (
    <div className={inline && inlineRow ? "w-full sm:min-w-[13rem] sm:flex-1" : "w-full"}>
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">
        {groupLabel}
      </p>
      <Select
        value={activeOption?.href}
        aria-label={groupLabel}
        onChange={(href) => {
          if (href && href !== activeOption?.href) {
            setOpen(false);
            startGlobalLoading();
            router.push(href, { scroll: false });
          }
        }}
        options={options.map((option) => ({
          value: option.href,
          label: option.label,
        }))}
        className={[
          inline && inlineRow ? "mt-2 w-full" : "mt-3 w-full",
          "[&_.ant-select-selector]:!h-10",
          "[&_.ant-select-selector]:!border-slate-200",
          "[&_.ant-select-selector]:!bg-[#f7fbfb]",
          "[&_.ant-select-selector]:!px-3",
          "[&_.ant-select-selector]:!shadow-none",
          "[&_.ant-select-selection-item]:!self-center",
          "[&_.ant-select-selection-item]:!text-sm",
          "[&_.ant-select-selection-item]:!text-slate-700",
        ].join(" ")}
        popupMatchSelectWidth
      />
    </div>
  );

  const content = inline && inlineRow ? (
    <div className="flex w-full flex-col gap-4 sm:min-w-[20rem] sm:flex-row sm:items-end">
      {selectControl}
      {extra ? <div className="w-full sm:w-auto sm:shrink-0">{extra}</div> : null}
    </div>
  ) : (
    <div className={inline ? "w-full sm:min-w-[16rem]" : "w-[min(320px,calc(100vw-2rem))] min-h-[160px]"}>
      {selectControl}
      {extra ? <div className="mt-4 border-t border-slate-100 pt-4">{extra}</div> : null}
    </div>
  );

  if (inline) {
    return (
      <div
        data-component="FilterSortPopover"
        className="w-full rounded-xl border border-slate-200 bg-white/85 p-4 shadow-[0_16px_40px_rgba(15,23,42,0.08)] backdrop-blur sm:min-w-[16rem]"
      >
        {content}
      </div>
    );
  }

  return (
    <Popover
      open={open}
      onOpenChange={setOpen}
      trigger="click"
      placement="bottomRight"
      content={content}
      overlayClassName="[&_.ant-popover-inner]:rounded-none [&_.ant-popover-inner]:border [&_.ant-popover-inner]:border-slate-200 [&_.ant-popover-inner]:p-4 [&_.ant-popover-inner]:shadow-[0_16px_40px_rgba(15,23,42,0.12)]"
    >
      <button
        type="button"
        data-component="FilterSortPopover"
        className="flex h-10 cursor-pointer items-center justify-between gap-3 border border-slate-200 bg-[#f7fbfb] px-4 text-sm font-medium text-slate-700 transition hover:border-[#9adede] hover:text-slate-900"
      >
        <span>{buttonLabel}</span>
        <span className={["text-xs transition", open ? "rotate-180" : ""].join(" ")}>▼</span>
      </button>
    </Popover>
  );
}
