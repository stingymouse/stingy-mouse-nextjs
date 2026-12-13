"use client";

import React from "react";
import { AutoComplete } from "antd";
import { useRouter } from "next/navigation";

import { getSearchBrandResults, resolveEntityId, resolveEntityTitle } from "@/lib/stingy-mouse-api";

type ItemListBrandFilterProps = {
  baseHref: string;
  currentBrandId?: string | null;
  currentBrandName?: string | null;
  label: string;
  placeholder: string;
  hint: string;
  loadingText: string;
  emptyText: string;
  clearLabel: string;
  compact?: boolean;
};

type BrandOption = {
  value: string;
  label: string;
  brandId: string;
};

export function ItemListBrandFilter({
  baseHref,
  currentBrandId,
  currentBrandName,
  label,
  placeholder,
  hint,
  loadingText,
  emptyText,
  clearLabel,
  compact = false,
}: ItemListBrandFilterProps) {
  const router = useRouter();
  const [query, setQuery] = React.useState(currentBrandName ?? "");
  const [options, setOptions] = React.useState<BrandOption[]>([]);
  const [loading, setLoading] = React.useState(false);
  const deferredQuery = React.useDeferredValue(query);

  React.useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      setQuery(currentBrandName ?? "");
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, [currentBrandName]);

  React.useEffect(() => {
    const keyword = deferredQuery.trim();

    if (keyword.length < 3) {
      const timeoutId = window.setTimeout(() => {
        setOptions([]);
        setLoading(false);
      }, 0);

      return () => window.clearTimeout(timeoutId);
    }

    let cancelled = false;
    const loadingTimeoutId = window.setTimeout(() => {
      setLoading(true);
    }, 0);

    void getSearchBrandResults(keyword, 1)
      .then((result) => {
        if (cancelled) {
          return;
        }

        setOptions(
          result.items.map((brand) => ({
            value: resolveEntityTitle(brand, "Unknown Brand"),
            label: resolveEntityTitle(brand, "Unknown Brand"),
            brandId: resolveEntityId(brand, ""),
          })),
        );
      })
      .catch(() => {
        if (!cancelled) {
          setOptions([]);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
      window.clearTimeout(loadingTimeoutId);
    };
  }, [deferredQuery]);

  return (
    <div data-component="ItemListBrandFilter">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">
          {label}
        </p>
        {currentBrandId ? (
          <button
            type="button"
            onClick={() => router.push(baseHref, { scroll: false })}
            className="text-xs font-medium text-[#00a3a8] transition hover:text-[#007c83]"
          >
            {clearLabel}
          </button>
        ) : null}
      </div>

      <AutoComplete
        value={query}
        onChange={setQuery}
        onSelect={(_value, option) => {
          const selected = option as BrandOption;
          const params = new URLSearchParams({
            brandId: selected.brandId,
            brandName: selected.label,
          });
          router.push(`${baseHref}?${params.toString()}`, { scroll: false });
        }}
        options={options}
        filterOption={false}
        placeholder={placeholder}
        notFoundContent={
          deferredQuery.trim().length < 3
            ? hint
            : loading
              ? loadingText
              : emptyText
        }
        className={[
          compact ? "mt-2 w-full min-w-[16rem]" : "mt-3 w-full",
          compact ? "[&_.ant-input]:!h-11" : "[&_.ant-input]:!h-10",
          "[&_.ant-input]:!rounded-[var(--sm-radius-md)]",
          compact ? "[&_.ant-input]:!border-[#cfe3e6]" : "[&_.ant-input]:!border-slate-200",
          compact ? "[&_.ant-input]:!bg-white" : "[&_.ant-input]:!bg-[#f7fbfb]",
          "[&_.ant-input]:!px-3",
          "[&_.ant-input]:!text-sm",
          "[&_.ant-input]:!text-slate-700",
          "[&_.ant-input]:!shadow-none",
        ].join(" ")}
      />
    </div>
  );
}
