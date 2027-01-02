"use client";

import * as React from "react";
import {
  ArrowRightOutlined,
  CloseCircleFilled,
  HistoryOutlined,
  LoadingOutlined,
  SearchOutlined,
} from "@ant-design/icons";
import { useRouter } from "next/navigation";

import {
  HighlightedText,
  SearchEntityBadge,
  SearchEntityIcon,
} from "@/components/page/search/search-entity-badge";
import {
  MIN_SEARCH_LENGTH,
  buildSuggestionSummary,
  clearRecentSearches,
  readLegacyMouseUpdatePreference,
  readRecentSearches,
  recordRecentSearch,
  resolveSearchSubmitTarget,
  type SearchEntityKind,
  type SearchSuggestionItem,
} from "@/components/page/search/search-helpers";
import { EntityImage } from "@/components/page/shared/entity-image";
import { getCommonMessages } from "@/i18n/get-common-messages";
import type { SupportedLocale } from "@/i18n/locale";
import { startGlobalLoading } from "@/lib/global-loading-events";
import { buildLegacySearchPath } from "@/lib/legacy-route";
import {
  getSearchAutocomplete,
  type SearchAutocompleteBundle,
} from "@/lib/stingy-mouse-api";
import { cn } from "@/lib/utils";

type GlobalSearchBoxProps = {
  query: string;
  onQueryChange: (nextQuery: string) => void;
  locale: SupportedLocale;
  inputRef?: React.RefObject<HTMLInputElement | null>;
  isMobile?: boolean;
  onNavigate?: () => void;
};

function getGroupLabel(
  kind: SearchEntityKind,
  groups: ReturnType<typeof getCommonMessages>["header"]["searchGroups"],
): string {
  switch (kind) {
    case "brand":
      return groups.brands;
    case "item":
      return groups.items;
    case "site":
      return groups.sites;
    case "event":
      return groups.events;
    case "news":
      return groups.news;
  }
}

export function GlobalSearchBox({
  query,
  onQueryChange,
  locale,
  inputRef,
  isMobile = false,
  onNavigate,
}: GlobalSearchBoxProps) {
  const router = useRouter();
  const messages = getCommonMessages(locale).header;
  const listboxId = React.useId();
  const containerRef = React.useRef<HTMLDivElement | null>(null);
  const localInputRef = React.useRef<HTMLInputElement | null>(null);
  const effectiveInputRef = inputRef ?? localInputRef;
  const requestSeqRef = React.useRef(0);
  const submittingRef = React.useRef(false);

  const [open, setOpen] = React.useState(false);
  const [searching, setSearching] = React.useState(false);
  const [bundle, setBundle] = React.useState<SearchAutocompleteBundle | null>(null);
  const [loadedKeyword, setLoadedKeyword] = React.useState("");
  const [activeIndex, setActiveIndex] = React.useState(-1);
  const [recentSearches, setRecentSearches] = React.useState<string[]>([]);

  React.useEffect(() => {
    const handlePointerDown = (event: MouseEvent) => {
      if (
        containerRef.current &&
        event.target instanceof Node &&
        !containerRef.current.contains(event.target)
      ) {
        setOpen(false);
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    return () => document.removeEventListener("mousedown", handlePointerDown);
  }, []);

  const trimmedQuery = query.trim();

  React.useEffect(() => {
    if (trimmedQuery.length < MIN_SEARCH_LENGTH) {
      requestSeqRef.current += 1;
      const clearTimer = window.setTimeout(() => {
        setSearching(false);
        setBundle(null);
        setLoadedKeyword("");
        setActiveIndex(-1);
      }, 0);
      return () => window.clearTimeout(clearTimer);
    }

    const requestId = requestSeqRef.current + 1;
    requestSeqRef.current = requestId;

    const timer = window.setTimeout(() => {
      setSearching(true);
      void getSearchAutocomplete(trimmedQuery, readLegacyMouseUpdatePreference())
        .then((result) => {
          if (requestSeqRef.current !== requestId) {
            return;
          }
          setBundle(result);
          setLoadedKeyword(trimmedQuery.toLowerCase());
          setActiveIndex(-1);
        })
        .catch(() => {
          if (requestSeqRef.current !== requestId) {
            return;
          }
          setBundle(null);
          setLoadedKeyword("");
        })
        .finally(() => {
          if (requestSeqRef.current === requestId) {
            setSearching(false);
          }
        });
    }, 180);

    return () => window.clearTimeout(timer);
  }, [trimmedQuery]);

  const isCurrentBundle =
    bundle !== null && loadedKeyword === trimmedQuery.toLowerCase();
  const isFetching =
    trimmedQuery.length >= MIN_SEARCH_LENGTH && (searching || !isCurrentBundle);
  const summary = React.useMemo(
    () => buildSuggestionSummary(isCurrentBundle ? bundle : null, locale),
    [bundle, isCurrentBundle, locale],
  );
  const optionIndexByKey = React.useMemo(
    () => new Map(summary.flatItems.map((item, idx) => [item.key, idx])),
    [summary.flatItems],
  );

  const hasViewAllAction =
    trimmedQuery.length >= MIN_SEARCH_LENGTH &&
    isCurrentBundle &&
    summary.totalMatches !== 1;
  const totalSelectableCount =
    summary.flatItems.length + (hasViewAllAction ? 1 : 0);

  const navigateTo = React.useCallback(
    (href: string, displayQuery: string, searchTermToSave?: string) => {
      if (searchTermToSave) {
        setRecentSearches(recordRecentSearch(searchTermToSave));
      }
      onQueryChange(displayQuery);
      setOpen(false);
      setActiveIndex(-1);
      onNavigate?.();
      startGlobalLoading();
      router.push(href);
    },
    [onNavigate, onQueryChange, router],
  );

  const handleSelectSuggestion = React.useCallback(
    (item: SearchSuggestionItem) => {
      navigateTo(item.href, item.title, trimmedQuery || item.title);
    },
    [navigateTo, trimmedQuery],
  );

  const handleSubmitSearch = React.useCallback(
    async (explicitKeyword?: string) => {
      const cleaned = (explicitKeyword ?? query).trim();
      if (cleaned.length < MIN_SEARCH_LENGTH || submittingRef.current) {
        return;
      }

      submittingRef.current = true;
      try {
        let resolvedBundle: SearchAutocompleteBundle | null =
          bundle !== null && loadedKeyword === cleaned.toLowerCase()
            ? bundle
            : null;

        if (!resolvedBundle) {
          setSearching(true);
          try {
            resolvedBundle = await getSearchAutocomplete(
              cleaned,
              readLegacyMouseUpdatePreference(),
            );
          } catch {
            resolvedBundle = null;
          } finally {
            setSearching(false);
          }
        }

        const target = resolveSearchSubmitTarget(resolvedBundle, cleaned, locale);
        navigateTo(
          target.href,
          target.kind === "entity" ? target.label : cleaned,
          cleaned,
        );
      } finally {
        submittingRef.current = false;
      }
    },
    [bundle, loadedKeyword, locale, navigateTo, query],
  );

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.nativeEvent.isComposing || event.keyCode === 229) {
      return;
    }

    if (event.key === "Escape") {
      setOpen(false);
      setActiveIndex(-1);
      return;
    }

    if (event.key === "ArrowDown") {
      if (!open) {
        setOpen(true);
        return;
      }
      if (totalSelectableCount > 0) {
        event.preventDefault();
        setActiveIndex((prev) => (prev + 1) % totalSelectableCount);
      }
      return;
    }

    if (event.key === "ArrowUp") {
      if (open && totalSelectableCount > 0) {
        event.preventDefault();
        setActiveIndex((prev) =>
          prev <= 0 ? totalSelectableCount - 1 : prev - 1,
        );
      }
      return;
    }

    if (event.key === "Enter") {
      if (open && activeIndex >= 0 && activeIndex < summary.flatItems.length) {
        event.preventDefault();
        handleSelectSuggestion(summary.flatItems[activeIndex]);
        return;
      }

      if (open && hasViewAllAction && activeIndex === summary.flatItems.length) {
        event.preventDefault();
        navigateTo(buildLegacySearchPath(trimmedQuery), trimmedQuery, trimmedQuery);
      }
    }
  };

  const shortQueryHint =
    trimmedQuery.length > 0 && trimmedQuery.length < MIN_SEARCH_LENGTH
      ? messages.shortQueryHint.replace("{minimum}", String(MIN_SEARCH_LENGTH))
      : null;

  const hasDropdownContent =
    trimmedQuery.length > 0 || recentSearches.length > 0;
  const showDropdown = open && hasDropdownContent;

  const activeOptionId =
    activeIndex >= 0 && activeIndex < summary.flatItems.length
      ? `${listboxId}-opt-${activeIndex}`
      : hasViewAllAction && activeIndex === summary.flatItems.length
        ? `${listboxId}-view-all`
        : undefined;

  return (
    <div
      ref={containerRef}
      className={cn("relative", isMobile ? "w-full" : "w-60 xl:w-80")}
    >
      <form
        role="search"
        onSubmit={(event) => {
          event.preventDefault();
          void handleSubmitSearch();
        }}
        className="w-full"
      >
        <div
          className={cn(
            "group relative flex h-11 w-full items-center rounded-[var(--sm-radius-md)] border bg-[var(--sm-surface-subtle)] transition focus-within:border-[var(--sm-brand-500)] focus-within:bg-[var(--sm-surface)] focus-within:shadow-[0_0_0_3px_var(--sm-primary-soft)] lg:h-9",
            open
              ? "border-[var(--sm-brand-500)] bg-[var(--sm-surface)] shadow-[0_0_0_3px_var(--sm-primary-soft)]"
              : "border-[var(--sm-border)] hover:border-[var(--sm-border-strong)]",
          )}
        >
          <span className="pointer-events-none flex items-center pl-3 text-[13px] text-[var(--sm-text-muted)]">
            {isFetching ? (
              <LoadingOutlined aria-hidden="true" className="text-[var(--sm-link)]" />
            ) : (
              <SearchOutlined aria-hidden="true" />
            )}
          </span>

          <input
            ref={effectiveInputRef}
            type="text"
            role="combobox"
            autoComplete="off"
            spellCheck={false}
            value={query}
            onFocus={() => {
              setRecentSearches(readRecentSearches());
              setOpen(true);
            }}
            onMouseDown={() => {
              setRecentSearches(readRecentSearches());
              setOpen(true);
            }}
            onChange={(event) => {
              onQueryChange(event.target.value);
              setOpen(true);
            }}
            onKeyDown={handleKeyDown}
            placeholder={messages.searchPlaceholder}
            aria-label={messages.searchPlaceholder}
            aria-autocomplete="list"
            aria-expanded={showDropdown}
            aria-controls={showDropdown ? listboxId : undefined}
            aria-activedescendant={showDropdown ? activeOptionId : undefined}
            className="h-full min-w-0 flex-1 bg-transparent px-2 text-sm text-[var(--sm-text)] placeholder:text-[var(--sm-text-muted)] focus:outline-none"
          />

          {query ? (
            <button
              type="button"
              onClick={() => {
                onQueryChange("");
                setBundle(null);
                setLoadedKeyword("");
                setActiveIndex(-1);
                effectiveInputRef.current?.focus();
              }}
              aria-label={messages.clearSearch}
              className="mr-1.5 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-[var(--sm-text-muted)] transition hover:text-[var(--sm-text)] lg:mr-2 lg:h-6 lg:w-6"
            >
              <CloseCircleFilled aria-hidden="true" className="text-xs" />
            </button>
          ) : !isMobile ? (
            <kbd className="mr-2 hidden rounded-[var(--sm-radius-xs)] border border-[var(--sm-border)] bg-[var(--sm-surface)] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[var(--sm-text-muted)] sm:inline-block">
              ⌘K
            </kbd>
          ) : null}
        </div>
      </form>

      {showDropdown ? (
        <div
          id={listboxId}
          role="listbox"
          aria-label={messages.search}
          className={cn(
            "absolute top-[calc(100%+8px)] z-50 overflow-hidden rounded-[var(--sm-radius-lg)] border border-[var(--sm-border-strong)] bg-[var(--sm-surface-elevated)] shadow-[0_18px_48px_rgba(6,24,28,0.2)]",
            isMobile
              ? "inset-x-0 w-full"
              : "right-0 w-[min(500px,calc(100vw-2rem))]",
          )}
        >
          {trimmedQuery.length === 0 ? (
            <div className="p-3">
              <div className="mb-2 flex items-center justify-between px-1">
                <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--sm-text-muted)]">
                  <HistoryOutlined aria-hidden="true" />
                  {messages.recentSearches}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    clearRecentSearches();
                    setRecentSearches([]);
                    setOpen(false);
                  }}
                  className="cursor-pointer text-[11px] font-semibold text-[var(--sm-text-muted)] transition hover:text-[var(--sm-link)]"
                >
                  {messages.clearRecent}
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {recentSearches.map((term) => (
                  <button
                    key={term}
                    type="button"
                    onClick={() => {
                      onQueryChange(term);
                      void handleSubmitSearch(term);
                    }}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-[var(--sm-radius-pill)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] px-3 py-1 text-xs font-medium text-[var(--sm-text)] transition hover:border-[var(--sm-brand-500)] hover:text-[var(--sm-link)]"
                  >
                    <SearchOutlined aria-hidden="true" className="text-[10px] opacity-70" />
                    <span>{term}</span>
                  </button>
                ))}
              </div>
            </div>
          ) : shortQueryHint ? (
            <div className="px-4 py-3 text-xs text-[var(--sm-text-muted)]">
              {shortQueryHint}
            </div>
          ) : isFetching ? (
            <div className="space-y-2 p-3" aria-live="polite">
              <div className="flex items-center gap-2 px-1 text-xs font-medium text-[var(--sm-text-muted)]">
                <LoadingOutlined aria-hidden="true" className="text-[var(--sm-link)]" />
                <span>{messages.searching}</span>
              </div>
              {[0, 1, 2].map((row) => (
                <div
                  key={row}
                  className="flex items-center gap-3 rounded-[var(--sm-radius-md)] bg-[var(--sm-surface-subtle)] p-2"
                >
                  <div className="h-8 w-8 shrink-0 animate-pulse rounded-[var(--sm-radius-sm)] bg-[var(--sm-border)]" />
                  <div className="flex-1 space-y-1.5">
                    <div className="h-3 w-3/5 animate-pulse rounded bg-[var(--sm-border)]" />
                    <div className="h-2.5 w-2/5 animate-pulse rounded bg-[var(--sm-border-subtle)]" />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <>
              {summary.singleMatch ? (
                <div className="flex items-center justify-between gap-2 border-b border-[var(--sm-border-subtle)] bg-[var(--sm-surface-tint)] px-3.5 py-2 text-xs">
                  <span className="font-semibold text-[var(--sm-link)]">
                    {messages.directMatchHint}
                  </span>
                  <SearchEntityBadge
                    kind={summary.singleMatch.kind}
                    label={getGroupLabel(summary.singleMatch.kind, messages.searchGroups)}
                  />
                </div>
              ) : null}

              <div className="max-h-[60vh] overflow-y-auto p-2">
                {summary.groups.length > 0 ? (
                  <div className="space-y-2.5">
                    {summary.groups.map((group) => {
                      const groupLabel = getGroupLabel(group.kind, messages.searchGroups);
                      return (
                        <div key={group.kind}>
                          <div className="flex items-center justify-between px-2 py-1">
                            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--sm-text-muted)]">
                              <SearchEntityIcon kind={group.kind} className="text-[11px]" />
                              {groupLabel}
                            </span>
                            <span className="sm-numeral rounded-[var(--sm-radius-pill)] bg-[var(--sm-surface-subtle)] px-2 py-0.5 text-[11px] font-semibold text-[var(--sm-link)]">
                              {group.totalCount.toLocaleString()}
                            </span>
                          </div>

                          <div className="space-y-0.5">
                            {group.items.map((item) => {
                              const optionIndex = optionIndexByKey.get(item.key) ?? -1;
                              const isActive = optionIndex === activeIndex;

                              return (
                                <div
                                  key={item.key}
                                  id={`${listboxId}-opt-${optionIndex}`}
                                  role="option"
                                  tabIndex={-1}
                                  aria-selected={isActive}
                                  aria-label={item.title}
                                  onMouseEnter={() => setActiveIndex(optionIndex)}
                                  onMouseDown={(event) => event.preventDefault()}
                                  onClick={() => handleSelectSuggestion(item)}
                                  className={cn(
                                    "flex cursor-pointer items-center gap-3 rounded-[var(--sm-radius-md)] px-2.5 py-2 transition",
                                    isActive
                                      ? "bg-[var(--sm-surface-tint)] text-[var(--sm-text)]"
                                      : "hover:bg-[var(--sm-surface-subtle)]",
                                  )}
                                >
                                  <div className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-[var(--sm-radius-sm)] border border-[var(--sm-border)] bg-[var(--sm-surface)]">
                                    {item.image ? (
                                      <EntityImage
                                        src={item.image}
                                        alt=""
                                        className="h-full w-full object-contain p-0.5"
                                        fallback={
                                          <SearchEntityIcon
                                            kind={item.kind}
                                            className="text-xs text-[var(--sm-link)]"
                                          />
                                        }
                                      />
                                    ) : (
                                      <SearchEntityIcon
                                        kind={item.kind}
                                        className="text-xs text-[var(--sm-link)]"
                                      />
                                    )}
                                  </div>

                                  <div className="min-w-0 flex-1">
                                    <p className="truncate text-sm font-medium text-[var(--sm-text)]">
                                      <HighlightedText text={item.title} keyword={trimmedQuery} />
                                    </p>
                                    {item.subtitle ? (
                                      <p className="truncate text-xs text-[var(--sm-text-muted)]">
                                        {item.subtitle}
                                      </p>
                                    ) : null}
                                  </div>

                                  {item.meta ? (
                                    <span className="sm-numeral shrink-0 rounded-[var(--sm-radius-xs)] border border-[var(--sm-border)] bg-[var(--sm-surface)] px-2 py-0.5 text-xs font-semibold text-[var(--sm-link)]">
                                      {item.meta}
                                    </span>
                                  ) : (
                                    <ArrowRightOutlined
                                      aria-hidden="true"
                                      className={cn(
                                        "shrink-0 text-[11px] transition",
                                        isActive
                                          ? "translate-x-0.5 text-[var(--sm-link)]"
                                          : "text-[var(--sm-text-muted)] opacity-50",
                                      )}
                                    />
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="px-3 py-5 text-center">
                    <p className="text-sm font-medium text-[var(--sm-text-secondary)]">
                      {messages.noSearchResults}
                    </p>
                  </div>
                )}
              </div>

              {hasViewAllAction ? (
                <div className="border-t border-[var(--sm-border-subtle)] p-1.5">
                  <div
                    id={`${listboxId}-view-all`}
                    role="option"
                    tabIndex={-1}
                    aria-selected={activeIndex === summary.flatItems.length}
                    onMouseEnter={() => setActiveIndex(summary.flatItems.length)}
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() =>
                      navigateTo(
                        buildLegacySearchPath(trimmedQuery),
                        trimmedQuery,
                        trimmedQuery,
                      )
                    }
                    className={cn(
                      "flex cursor-pointer items-center justify-between gap-2 rounded-[var(--sm-radius-md)] px-3 py-2 text-sm font-semibold text-[var(--sm-link)] transition",
                      activeIndex === summary.flatItems.length
                        ? "bg-[var(--sm-surface-tint)]"
                        : "hover:bg-[var(--sm-surface-subtle)]",
                    )}
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <SearchOutlined aria-hidden="true" className="shrink-0 text-xs" />
                      <span className="truncate">
                        {messages.viewAllResults} &ldquo;{trimmedQuery}&rdquo;
                      </span>
                    </span>
                    {summary.totalMatches > 0 ? (
                      <span className="sm-numeral shrink-0 rounded-[var(--sm-radius-pill)] bg-[var(--sm-primary)] px-2 py-0.5 text-[11px] font-bold text-[var(--sm-primary-contrast)]">
                        {summary.totalMatches.toLocaleString()}
                      </span>
                    ) : null}
                  </div>
                </div>
              ) : null}

              <div className="hidden border-t border-[var(--sm-border-subtle)] bg-[var(--sm-surface-subtle)] px-3.5 py-1.5 text-[11px] text-[var(--sm-text-muted)] sm:block">
                {messages.keyboardHint}
              </div>
            </>
          )}
        </div>
      ) : null}
    </div>
  );
}
