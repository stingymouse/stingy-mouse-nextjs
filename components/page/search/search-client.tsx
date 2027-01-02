"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  CalendarOutlined,
  InboxOutlined,
  LoadingOutlined,
  ReadOutlined,
  SearchOutlined,
  ShopOutlined,
  TagOutlined,
} from "@ant-design/icons";

import {
  readLegacyMouseUpdatePreference,
  recordRecentSearch,
  resolveSearchSubmitTarget,
  writeLegacyMouseUpdatePreference,
} from "@/components/page/search/search-helpers";
import type { SupportedLocale } from "@/i18n/locale";
import { startGlobalLoading } from "@/lib/global-loading-events";
import { buildLegacySearchResultsPath } from "@/lib/legacy-route";
import { getSearchAutocomplete } from "@/lib/stingy-mouse-api";

type SearchPreferenceSyncProps = {
  includeCrawled: boolean;
};

export function SearchPreferenceSync({ includeCrawled }: SearchPreferenceSyncProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  useEffect(() => {
    const hasExplicitPreference = searchParams.has("includeCrawled");

    if (hasExplicitPreference) {
      writeLegacyMouseUpdatePreference(includeCrawled);
      return;
    }

    const storedPreference = readLegacyMouseUpdatePreference();

    if (storedPreference && !includeCrawled) {
      const nextParams = new URLSearchParams(searchParams.toString());
      nextParams.set("includeCrawled", "1");
      const query = nextParams.toString();
      router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
      return;
    }

    writeLegacyMouseUpdatePreference(includeCrawled);
  }, [includeCrawled, pathname, router, searchParams]);

  return null;
}

type SearchUpdateToggleProps = {
  keyword: string;
  currentPage: number;
  sort: "" | "created_at";
  includeCrawled: boolean;
  label: string;
  onLabel: string;
  offLabel: string;
};

export function SearchUpdateToggle({
  keyword,
  currentPage,
  sort,
  includeCrawled,
  label,
  onLabel,
  offLabel,
}: SearchUpdateToggleProps) {
  const router = useRouter();

  return (
    <button
      type="button"
      onClick={() => {
        const nextValue = !includeCrawled;
        writeLegacyMouseUpdatePreference(nextValue);
        router.push(
          buildLegacySearchResultsPath(keyword, "news", {
            page: currentPage,
            sort,
            includeCrawled: nextValue,
          }),
          { scroll: false },
        );
      }}
      className={[
        "cursor-pointer rounded-[var(--sm-radius-md)] border px-4 py-2 text-sm font-semibold transition",
        includeCrawled
          ? "border-[var(--sm-primary)] bg-[var(--sm-primary)] text-[var(--sm-primary-contrast)]"
          : "border-[var(--sm-border)] bg-[var(--sm-surface)] text-[var(--sm-text-secondary)] hover:border-[var(--sm-border-strong)] hover:text-[var(--sm-text)]",
      ].join(" ")}
      aria-pressed={includeCrawled}
    >
      {label} {includeCrawled ? onLabel : offLabel}
    </button>
  );
}

export type SearchCatalogIconKind = "news" | "items" | "sites" | "brands" | "events";

export function SearchCatalogIcon({ kind }: { kind: SearchCatalogIconKind }) {
  switch (kind) {
    case "news":
      return <ReadOutlined aria-hidden="true" className="text-sm" />;
    case "items":
      return <InboxOutlined aria-hidden="true" className="text-sm" />;
    case "sites":
      return <ShopOutlined aria-hidden="true" className="text-sm" />;
    case "brands":
      return <TagOutlined aria-hidden="true" className="text-sm" />;
    case "events":
      return <CalendarOutlined aria-hidden="true" className="text-sm" />;
  }
}

type SearchHeroFormProps = {
  initialKeyword?: string;
  activeTab?: string;
  placeholder: string;
  submitLabel: string;
  minimumLength: number;
  shortHint: string;
  locale?: SupportedLocale;
};

export function SearchHeroForm({
  initialKeyword = "",
  activeTab,
  placeholder,
  submitLabel,
  minimumLength,
  shortHint,
  locale = "en",
}: SearchHeroFormProps) {
  const router = useRouter();
  const [value, setValue] = useState(initialKeyword);
  const [validationMessage, setValidationMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submittingRef.current) {
      return;
    }

    const cleaned = value.trim();
    if (cleaned.length < minimumLength) {
      setValidationMessage(shortHint);
      return;
    }

    setValidationMessage(null);
    submittingRef.current = true;
    setSubmitting(true);

    try {
      let autocompleteBundle = null;
      try {
        autocompleteBundle = await getSearchAutocomplete(
          cleaned,
          readLegacyMouseUpdatePreference(),
        );
      } catch {
        autocompleteBundle = null;
      }

      const target = resolveSearchSubmitTarget(
        autocompleteBundle,
        cleaned,
        locale,
        activeTab === "all" ? "" : (activeTab ?? ""),
      );
      recordRecentSearch(cleaned);
      startGlobalLoading();
      router.push(target.href);
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={(event) => void handleSubmit(event)} role="search" className="w-full">
      <div className="flex flex-col gap-2.5 sm:flex-row">
        <div className="relative flex-1">
          {submitting ? (
            <LoadingOutlined
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-sm text-[var(--sm-link)]"
            />
          ) : (
            <SearchOutlined
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-sm text-[var(--sm-text-muted)]"
            />
          )}
          <input
            type="search"
            value={value}
            onChange={(event) => {
              setValue(event.target.value);
              if (validationMessage) {
                setValidationMessage(null);
              }
            }}
            onKeyDown={(event) => {
              if (
                event.key === "Enter" &&
                (event.nativeEvent.isComposing || event.keyCode === 229)
              ) {
                event.preventDefault();
              }
            }}
            placeholder={placeholder}
            aria-label={placeholder}
            className="h-12 w-full rounded-[var(--sm-radius-md)] border border-[var(--sm-border-strong)] bg-[var(--sm-surface)] pr-4 pl-11 text-[0.98rem] text-[var(--sm-text)] shadow-xs transition placeholder:text-[var(--sm-text-muted)] focus:border-[var(--sm-brand-500)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--sm-brand-500)]/40"
          />
        </div>
        <button
          type="submit"
          disabled={submitting}
          className="h-12 shrink-0 cursor-pointer rounded-[var(--sm-radius-md)] border border-[var(--sm-primary)] bg-[var(--sm-primary)] px-6 text-sm font-semibold text-[var(--sm-primary-contrast)] transition hover:border-[var(--sm-primary-hover)] hover:bg-[var(--sm-primary-hover)] disabled:opacity-70"
        >
          {submitLabel}
        </button>
      </div>
      {validationMessage ? (
        <p role="alert" className="mt-2 text-xs font-medium text-[var(--sm-accent-coral)]">
          {validationMessage}
        </p>
      ) : null}
    </form>
  );
}
