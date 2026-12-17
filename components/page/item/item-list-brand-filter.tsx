"use client";

import React from "react";
import { AutoComplete, Input } from "antd";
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
      <div className="mb-1.5 flex items-center justify-between gap-3">
        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--sm-text-muted)]">
          {label}
        </p>
        {currentBrandId ? (
          <button
            type="button"
            onClick={() => router.push(baseHref, { scroll: false })}
            className="cursor-pointer text-xs font-semibold text-[var(--sm-link)] transition hover:underline"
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
        showSearch={{ filterOption: false }}
        aria-label={label}
        notFoundContent={
          deferredQuery.trim().length < 3
            ? hint
            : loading
              ? loadingText
              : emptyText
        }
        className={compact ? "w-full min-w-[14rem]" : "w-full"}
      >
        <Input aria-label={label} placeholder={placeholder} />
      </AutoComplete>
    </div>
  );
}
