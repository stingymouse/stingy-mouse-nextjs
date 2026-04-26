"use client";

import type { ReactNode } from "react";
import React from "react";
import { useRouter } from "next/navigation";
import { Popover, Select } from "antd";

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
    <div className={inline && inlineRow ? "min-w-[14rem] flex-1" : ""}>
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">
        {groupLabel}
      </p>
      <Select
        value={activeOption?.href}
        aria-label={groupLabel}
        onChange={(href) => {
          if (href && href !== activeOption?.href) {
            setOpen(false);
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
          "[&_.ant-select-selector]:!rounded-none",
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
    <div className="flex w-full min-w-[24rem] items-end gap-4">
      {selectControl}
      {extra ? <div className="shrink-0">{extra}</div> : null}
    </div>
  ) : (
    <div className={inline ? "w-full min-w-[18rem]" : "w-[320px] min-h-[200px]"}>
      {selectControl}
      {extra ? <div className="mt-4 border-t border-slate-100 pt-4">{extra}</div> : null}
    </div>
  );

  if (inline) {
    return (
      <div
        data-component="FilterSortPopover"
        className="min-w-[18rem] border border-slate-200 bg-white/80 p-4 shadow-[0_16px_40px_rgba(15,23,42,0.08)] backdrop-blur"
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
