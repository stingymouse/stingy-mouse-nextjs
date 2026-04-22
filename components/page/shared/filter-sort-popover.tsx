import type { ReactNode } from "react";
import Link from "next/link";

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
};

export function FilterSortPopover({
  options,
  buttonLabel = "Filter / Sort",
  groupLabel = "Sort",
  extra,
}: FilterSortPopoverProps) {
  return (
    <details data-component="FilterSortPopover" className="group relative">
      <summary className="flex h-10 cursor-pointer list-none items-center justify-between gap-3 border border-slate-200 bg-[#f7fbfb] px-4 text-sm font-medium text-slate-700 transition hover:border-[#9adede] hover:text-slate-900">
        <span>{buttonLabel}</span>
        <span className="text-xs transition group-open:rotate-180">▼</span>
      </summary>

      <div className="absolute right-0 z-20 mt-2 w-64 border border-slate-200 bg-white p-4 shadow-[0_16px_40px_rgba(15,23,42,0.12)]">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">
            {groupLabel}
          </p>
          <div className="mt-3 space-y-2">
            {options.map((option) => (
              <Link
                key={`${option.label}-${option.href}`}
                href={option.href}
                className={[
                  "block border px-3 py-2 text-sm transition",
                  option.active
                    ? "border-[#00b3b3] bg-[#00b3b3] text-white"
                    : "border-slate-200 text-slate-700 hover:border-[#9adede] hover:bg-[#f7fbfb] hover:text-slate-900",
                ].join(" ")}
              >
                {option.label}
              </Link>
            ))}
          </div>
        </div>

        {extra ? <div className="mt-4 border-t border-slate-100 pt-4">{extra}</div> : null}
      </div>
    </details>
  );
}
