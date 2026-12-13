"use client";

import * as React from "react";
import { AutoComplete, Drawer, Input, Tooltip, type InputRef } from "antd";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faBars,
  faChartColumn,
  faGlobe,
  faMagnifyingGlass,
  faPlus,
  faUser,
  faXmark,
} from "@fortawesome/free-solid-svg-icons";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

import { AppButtonLink } from "@/components/page/shared/app-button-link";
import { useAuth } from "@/components/providers/auth-provider";
import { useLocale } from "@/components/providers/locale-provider";
import { getCommonMessages } from "@/i18n/get-common-messages";
import { buildLoginHref } from "@/lib/auth-redirect";
import { startGlobalLoading } from "@/lib/global-loading-events";
import { buildLegacySearchPath } from "@/lib/legacy-route";
import { getPrimaryNav } from "@/lib/navigation";
import {
  getSearchAutocomplete,
  resolveEntityId,
  resolveEntityTitle,
  type SearchAutocompleteBundle,
} from "@/lib/stingy-mouse-api";
import { cn } from "@/lib/utils";

const LEGACY_MOUSE_UPDATE_KEY = "StingyMouse-Get-Mouse-Update";
const MIN_SEARCH_LENGTH = 3;

type HeaderSearchOption = {
  value: string;
  label: React.ReactNode;
  href: string;
};

function readProfileString(
  profile: Record<string, unknown> | null,
  key: string,
) {
  const value = profile?.[key];
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function readLegacyMouseUpdatePreference() {
  const storedValue = window.localStorage.getItem(LEGACY_MOUSE_UPDATE_KEY);

  if (!storedValue) {
    return false;
  }

  try {
    return JSON.parse(storedValue) === true;
  } catch {
    return false;
  }
}

function readKeywordFromPathname(pathname: string) {
  const segments = pathname.split("/").filter(Boolean);

  if (segments[0] !== "search") {
    return "";
  }

  const keywordIndex = segments.indexOf("keyword");
  if (keywordIndex === -1 || keywordIndex + 1 >= segments.length) {
    return "";
  }

  try {
    return decodeURIComponent(segments[keywordIndex + 1] ?? "");
  } catch {
    return segments[keywordIndex + 1] ?? "";
  }
}

function renderSearchGroupLabel(title: string, count: number) {
  return (
    <div className="flex items-center justify-between gap-4 px-1 text-[0.72rem] font-semibold uppercase tracking-[0.14em] text-slate-500">
      <span>{title}</span>
      <span className="flex items-center gap-1 text-[0.72rem] text-[#007c83]">
        <FontAwesomeIcon icon={faChartColumn} className="text-[10px]" />
        {count}
      </span>
    </div>
  );
}

function createSearchOptions(
  groups: SearchAutocompleteBundle,
  keyword: string,
  labels: {
    brands: string;
    news: string;
    items: string;
    sites: string;
    viewAllPrefix: string;
  },
) {
  const groupedOptions: Array<{ label: React.ReactNode; options: HeaderSearchOption[] }> = [];

  const appendGroup = (
    title: string,
    hrefBase: string,
    items: SearchAutocompleteBundle[keyof SearchAutocompleteBundle]["items"],
    totalCount: number,
  ) => {
    if (!totalCount) {
      return;
    }

    groupedOptions.push({
      label: renderSearchGroupLabel(title, totalCount),
      options: items.map((entity, index) => {
        const text = resolveEntityTitle(entity, `${title} ${index + 1}`);
        return {
          value: text,
          href: `${hrefBase}/${encodeURIComponent(resolveEntityId(entity, `${index + 1}`))}`,
          label: <div className="block w-full truncate">{text}</div>,
        };
      }),
    });
  };

  appendGroup(labels.brands, "/brand-detail", groups.brands.items, groups.brands.totalCount);
  appendGroup(labels.news, "/news-detail", groups.news.items, groups.news.totalCount);
  appendGroup(labels.items, "/item-detail", groups.items.items, groups.items.totalCount);
  appendGroup(labels.sites, "/site-detail", groups.sites.items, groups.sites.totalCount);

  if (keyword.length >= MIN_SEARCH_LENGTH) {
    groupedOptions.push({
      label: (
        <span className="sr-only">
          {labels.viewAllPrefix}
        </span>
      ),
      options: [
        {
          value: keyword,
          href: buildLegacySearchPath(keyword),
          label: (
            <div className="flex items-center gap-2 font-semibold text-[#007c83]">
              <FontAwesomeIcon icon={faMagnifyingGlass} className="text-xs" />
              <span className="truncate">
                {labels.viewAllPrefix} &ldquo;{keyword}&rdquo;
              </span>
            </div>
          ),
        },
      ],
    });
  }

  return groupedOptions;
}

export default function GlobalHeader() {
  const pathname = usePathname() ?? "";
  const router = useRouter();
  const auth = useAuth();
  const { locale, setLocale } = useLocale();
  const messages = getCommonMessages(locale);
  const primaryNav = getPrimaryNav(locale);
  const isZh = locale === "zh-Hant";
  const [query, setQuery] = React.useState("");
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = React.useState(false);
  const [searching, setSearching] = React.useState(false);
  const [options, setOptions] = React.useState<
    Array<{ label: React.ReactNode; options: HeaderSearchOption[] }>
  >([]);
  const desktopSearchInputRef = React.useRef<InputRef | null>(null);
  const mobileSearchInputRef = React.useRef<InputRef | null>(null);
  const deferredQuery = React.useDeferredValue(query);
  const profileIcon = auth.profile ? readProfileString(auth.profile, "icon") : null;
  const profileName =
    auth.profile ? readProfileString(auth.profile, "name") ?? readProfileString(auth.profile, "email") : null;
  const loginHref = buildLoginHref(pathname);

  React.useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      setQuery(readKeywordFromPathname(pathname));
      setMobileMenuOpen(false);
      setMobileSearchOpen(false);
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, [pathname]);

  React.useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const isEditingField =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable);

      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        if (window.innerWidth < 1024) {
          setMobileSearchOpen(true);
          window.setTimeout(() => mobileSearchInputRef.current?.focus(), 40);
        } else {
          desktopSearchInputRef.current?.focus();
        }
        return;
      }

      if (event.key === "/" && !isEditingField && !event.metaKey && !event.ctrlKey && !event.altKey) {
        event.preventDefault();
        if (window.innerWidth < 1024) {
          setMobileSearchOpen(true);
          window.setTimeout(() => mobileSearchInputRef.current?.focus(), 40);
        } else {
          desktopSearchInputRef.current?.focus();
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const submitSearch = React.useCallback((rawValue?: string) => {
    const cleaned = (rawValue ?? query).trim();
    if (!cleaned) {
      return;
    }

    setMobileSearchOpen(false);
    startGlobalLoading();
    router.push(buildLegacySearchPath(cleaned));
  }, [query, router]);

  React.useEffect(() => {
    const keyword = deferredQuery.trim();

    if (keyword.length < MIN_SEARCH_LENGTH) {
      const timeoutId = window.setTimeout(() => {
        setSearching(false);
        setOptions([]);
      }, 0);

      return () => window.clearTimeout(timeoutId);
    }

    let cancelled = false;
    const timeoutId = window.setTimeout(() => {
      setSearching(true);
      void getSearchAutocomplete(keyword, readLegacyMouseUpdatePreference())
        .then((result) => {
          if (cancelled) {
            return;
          }

          setOptions(
            createSearchOptions(result, keyword, {
              brands: messages.header.searchGroups.brands,
              news: messages.header.searchGroups.news,
              items: messages.header.searchGroups.items,
              sites: messages.header.searchGroups.sites,
              viewAllPrefix: isZh ? "查看所有搜尋結果：" : "View all results for",
            }),
          );
        })
        .catch(() => {
          if (!cancelled) {
            setOptions([]);
          }
        })
        .finally(() => {
          if (!cancelled) {
            setSearching(false);
          }
        });
    }, 250);

    return () => {
      cancelled = true;
      window.clearTimeout(timeoutId);
    };
  }, [deferredQuery, isZh, messages.header.searchGroups]);

  const toggleLocale = React.useCallback(() => {
    const nextLocale = locale === "zh-Hant" ? "en" : "zh-Hant";
    setLocale(nextLocale);
    router.refresh();
  }, [locale, router, setLocale]);

  const trimmedQuery = query.trim();
  const shortQueryHint =
    trimmedQuery.length > 0 && trimmedQuery.length < MIN_SEARCH_LENGTH
      ? isZh
        ? `請至少輸入 ${MIN_SEARCH_LENGTH} 個字元以顯示建議`
        : `Type at least ${MIN_SEARCH_LENGTH} characters for suggestions`
      : null;

  const renderSearchForm = (inputRef: React.RefObject<InputRef | null>, isMobile = false) => (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        submitSearch();
      }}
      className={isMobile ? "w-full" : "w-full lg:w-64 xl:w-72"}
      role="search"
    >
      <AutoComplete
        value={query}
        onChange={setQuery}
        onSearch={setQuery}
        onSelect={(_value, option) => {
          if (!("href" in option) || typeof option.href !== "string") {
            return;
          }

          setMobileSearchOpen(false);
          startGlobalLoading();
          router.push(option.href);
        }}
        options={options}
        notFoundContent={
          shortQueryHint ? (
            <div className="px-2 py-2 text-xs text-slate-500">{shortQueryHint}</div>
          ) : searching ? (
            <div className="px-2 py-2 text-xs text-slate-500">
              {isZh ? "搜尋中…" : "Searching…"}
            </div>
          ) : null
        }
        filterOption={false}
        popupMatchSelectWidth={false}
        className="w-full [&_.ant-select-selector]:!border-0 [&_.ant-select-selector]:!bg-transparent [&_.ant-select-selector]:!shadow-none [&_.ant-select-selection-search-input]:!h-full"
        styles={{
          popup: {
            root: {
              paddingBlock: 8,
              width: "min(480px, calc(100vw - 2rem))",
              maxWidth: "calc(100vw - 2rem)",
            },
          },
        }}
      >
        <Input.Search
          ref={inputRef}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onSearch={submitSearch}
          placeholder={
            isMobile
              ? messages.header.searchPlaceholder
              : `${messages.header.searchPlaceholder} (⌘K)`
          }
          allowClear
          size="large"
          aria-label={messages.header.searchPlaceholder}
          prefix={
            <FontAwesomeIcon
              icon={faMagnifyingGlass}
              className="text-[13px] text-[#00606b]/70"
            />
          }
          className="w-full [&_.ant-input-group-addon]:hidden"
          styles={{
            input: {
              background: "transparent",
            },
          }}
        />
      </AutoComplete>
    </form>
  );

  return (
    <header
      id="app-global-header"
      className="sticky top-0 z-50 border-b border-white/10 bg-[#00b3b3]/95 text-white shadow-[0_14px_40px_rgba(0,96,107,0.2)] backdrop-blur"
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-2.5 sm:px-6 lg:gap-6 lg:px-8 lg:py-3.5">
        <div className="flex min-w-0 flex-1 items-center gap-3 lg:gap-6">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label={isZh ? "開啟導覽選單" : "Open navigation menu"}
            aria-expanded={mobileMenuOpen}
            className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-white/20 bg-white/10 text-white transition hover:bg-white/20 lg:hidden"
          >
            <FontAwesomeIcon icon={faBars} className="text-base" />
          </button>

          <Link href="/home" data-nav-link="true" className="shrink-0">
            <Image
              src="/assets/theme-mouse/logo.svg"
              alt="StingyMouse"
              width={88}
              height={64}
              className="h-11 w-auto lg:h-13"
              priority
            />
          </Link>

          <nav
            aria-label={isZh ? "主導覽" : "Primary navigation"}
            className="hidden min-w-0 flex-1 items-center gap-1 lg:flex"
          >
            {primaryNav.map((item) => {
              const active = item.matchers.some((matcher) => pathname.startsWith(matcher));

              return (
                <Link
                  key={item.name}
                  href={item.href}
                  data-nav-link="true"
                  aria-current={active ? "page" : undefined}
                  className="group shrink-0 px-2.5 py-2"
                >
                  <span
                    className={cn(
                      "relative inline-block pb-1 text-sm font-semibold uppercase tracking-[0.16em] transition-colors duration-300",
                      active ? "text-white" : "text-white/95 group-hover:text-white",
                    )}
                  >
                    {item.name}
                    <span
                      aria-hidden="true"
                      style={{ height: "3px" }}
                      className={cn(
                        "absolute bottom-0 left-0 w-full rounded-full bg-[#b9efec]/80 transition-transform duration-300 ease-out",
                        active
                          ? "origin-left scale-x-100"
                          : "origin-right scale-x-0 group-hover:origin-left group-hover:scale-x-100",
                      )}
                    />
                  </span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-2">
          <div className="hidden lg:block">{renderSearchForm(desktopSearchInputRef, false)}</div>

          <button
            type="button"
            onClick={() => {
              setMobileSearchOpen((prev) => {
                const next = !prev;
                if (next) {
                  window.setTimeout(() => mobileSearchInputRef.current?.focus(), 40);
                }
                return next;
              });
            }}
            aria-label={isZh ? "切換搜尋列" : "Toggle search"}
            aria-expanded={mobileSearchOpen}
            className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-white/20 bg-white/10 text-white transition hover:bg-white/20 lg:hidden"
          >
            <FontAwesomeIcon
              icon={mobileSearchOpen ? faXmark : faMagnifyingGlass}
              className="text-sm"
            />
          </button>

          <Tooltip title={isZh ? "切換為 English" : "Switch to 繁體中文"}>
            <button
              type="button"
              onClick={toggleLocale}
              aria-label={isZh ? "切換語言為 English" : "Switch language to Traditional Chinese"}
              className="hidden h-10 shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-2.5 text-xs font-semibold text-white transition hover:bg-white/20 sm:inline-flex"
            >
              <FontAwesomeIcon icon={faGlobe} className="text-[12px] opacity-90" />
              <span>{isZh ? "EN" : "繁中"}</span>
            </button>
          </Tooltip>

          <Tooltip title={messages.header.create}>
            <AppButtonLink
              href="/entity-create"
              type="primary"
              size="large"
              aria-label={messages.header.create}
              icon={<FontAwesomeIcon icon={faPlus} className="text-[13px]" />}
              style={{
                background: "#cff1f1",
                borderColor: "#cff1f1",
                color: "#00606b",
                boxShadow: "none",
              }}
              className="!flex !h-10 !w-10 !items-center !justify-center !rounded-lg !px-0"
            />
          </Tooltip>

          <AppButtonLink
            href={auth.profile ? "/settings" : loginHref}
            size="large"
            icon={
              profileIcon ? (
                <span className="block h-full w-full overflow-hidden rounded-full">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={profileIcon}
                    alt={profileName ?? "Profile image"}
                    className="h-full w-full object-cover"
                  />
                </span>
              ) : (
                <FontAwesomeIcon icon={faUser} className="text-[13px]" />
              )
            }
            style={{
              background: auth.profile ? "rgba(255,255,255,0.08)" : "rgba(255,255,255,0.12)",
              borderColor: auth.profile ? "rgba(255,255,255,0.22)" : "rgba(255,255,255,0.25)",
              color: "#fff",
              boxShadow: "none",
            }}
            className={
              auth.profile
                ? profileIcon
                  ? "!flex !h-10 !w-10 !items-center !justify-center !rounded-full !p-0 [&_.ant-btn-icon]:!m-0 [&_.ant-btn-icon]:!h-full [&_.ant-btn-icon]:!w-full"
                  : "!flex !h-10 !w-10 !items-center !justify-center !rounded-full !p-0 [&_.ant-btn-icon]:!m-0 [&_.ant-btn-icon]:!inline-flex [&_.ant-btn-icon]:!items-center [&_.ant-btn-icon]:!justify-center"
                : "!h-10 !rounded-lg !px-3.5"
            }
            aria-label={
              auth.profile
                ? messages.header.openUserSettings
                : messages.header.openLogin
            }
          >
            {auth.loading ? "..." : auth.profile ? null : messages.header.login}
          </AppButtonLink>
        </div>
      </div>

      {mobileSearchOpen ? (
        <div className="border-t border-white/15 bg-[#00a6a6] px-4 py-3 lg:hidden">
          {renderSearchForm(mobileSearchInputRef, true)}
        </div>
      ) : null}

      <Drawer
        title={
          <div className="flex items-center gap-2.5">
            <Image
              src="/assets/theme-mouse/favicon.png"
              alt="StingyMouse"
              width={24}
              height={24}
              className="h-6 w-6"
            />
            <span className="font-semibold text-slate-900">StingyMouse</span>
          </div>
        }
        placement="left"
        open={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        size="default"
        styles={{ wrapper: { maxWidth: "82vw", width: 300 } }}
      >
        <nav
          aria-label={isZh ? "行動版導覽" : "Mobile navigation"}
          className="flex flex-col gap-1"
        >
          <Link
            href="/home"
            data-nav-link="true"
            onClick={() => setMobileMenuOpen(false)}
            className={cn(
              "rounded-lg px-3 py-2.5 text-sm font-semibold transition",
              pathname === "/home"
                ? "bg-[#e8f9f9] text-[#007c83]"
                : "text-slate-700 hover:bg-slate-50 hover:text-slate-900",
            )}
          >
            {isZh ? "首頁" : "Home"}
          </Link>
          {primaryNav.map((item) => {
            const active = item.matchers.some((matcher) => pathname.startsWith(matcher));

            return (
              <Link
                key={item.name}
                href={item.href}
                data-nav-link="true"
                aria-current={active ? "page" : undefined}
                onClick={() => setMobileMenuOpen(false)}
                className={cn(
                  "rounded-lg px-3 py-2.5 text-sm font-semibold transition",
                  active
                    ? "bg-[#e8f9f9] text-[#007c83]"
                    : "text-slate-700 hover:bg-slate-50 hover:text-slate-900",
                )}
              >
                {item.name}
              </Link>
            );
          })}
          <Link
            href="/search"
            data-nav-link="true"
            onClick={() => setMobileMenuOpen(false)}
            className={cn(
              "rounded-lg px-3 py-2.5 text-sm font-semibold transition",
              pathname.startsWith("/search")
                ? "bg-[#e8f9f9] text-[#007c83]"
                : "text-slate-700 hover:bg-slate-50 hover:text-slate-900",
            )}
          >
            {isZh ? "搜尋" : "Search"}
          </Link>
        </nav>

        <div className="mt-6 space-y-3 border-t border-slate-100 pt-5">
          <button
            type="button"
            onClick={() => {
              toggleLocale();
              setMobileMenuOpen(false);
            }}
            className="flex w-full cursor-pointer items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-medium text-slate-700 transition hover:border-[#9adede] hover:text-slate-900"
          >
            <span className="inline-flex items-center gap-2">
              <FontAwesomeIcon icon={faGlobe} className="text-[#007c83]" />
              {isZh ? "語言" : "Language"}
            </span>
            <span className="font-semibold text-[#007c83]">
              {isZh ? "繁體中文 → English" : "English → 繁體中文"}
            </span>
          </button>

          <AppButtonLink
            href="/entity-create"
            type="primary"
            block
            onClick={() => setMobileMenuOpen(false)}
          >
            {messages.header.create}
          </AppButtonLink>

          <AppButtonLink
            href={auth.profile ? "/settings" : loginHref}
            block
            onClick={() => setMobileMenuOpen(false)}
          >
            {auth.profile ? messages.header.openUserSettings : messages.header.login}
          </AppButtonLink>
        </div>
      </Drawer>
    </header>
  );
}
