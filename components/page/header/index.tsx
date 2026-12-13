"use client";

import * as React from "react";
import { AutoComplete, Drawer, Dropdown, Input, Tooltip, type InputRef } from "antd";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faBars,
  faChartColumn,
  faChevronDown,
  faGlobe,
  faMagnifyingGlass,
  faMoon,
  faPlus,
  faSun,
  faUser,
  faXmark,
} from "@fortawesome/free-solid-svg-icons";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

import { AppButtonLink } from "@/components/page/shared/app-button-link";
import { useAuth } from "@/components/providers/auth-provider";
import { useLocale } from "@/components/providers/locale-provider";
import { useTheme } from "@/components/providers/theme-provider";
import { getCommonMessages } from "@/i18n/get-common-messages";
import { SUPPORTED_LOCALES, type SupportedLocale } from "@/i18n/locale";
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
import type { ThemePreference } from "@/lib/theme-tokens";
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
    <div className="flex items-center justify-between gap-4 px-1 text-[0.72rem] font-semibold uppercase tracking-[0.14em] text-[var(--sm-text-muted)]">
      <span>{title}</span>
      <span className="flex items-center gap-1 text-[0.72rem] text-[var(--sm-link)]">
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
      label: <span className="sr-only">{labels.viewAllPrefix}</span>,
      options: [
        {
          value: keyword,
          href: buildLegacySearchPath(keyword),
          label: (
            <div className="flex items-center gap-2 font-semibold text-[var(--sm-link)]">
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
  const { preference: themePreference, isDark, setTheme, toggleTheme } = useTheme();
  const messages = getCommonMessages(locale);
  const primaryNav = getPrimaryNav(locale);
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
    auth.profile
      ? readProfileString(auth.profile, "name") ?? readProfileString(auth.profile, "email")
      : null;
  const loginHref = buildLoginHref(pathname);
  const currentLocaleMeta =
    SUPPORTED_LOCALES.find((entry) => entry.value === locale) ?? SUPPORTED_LOCALES[0];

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

      if (
        event.key === "/" &&
        !isEditingField &&
        !event.metaKey &&
        !event.ctrlKey &&
        !event.altKey
      ) {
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

  const submitSearch = React.useCallback(
    (rawValue?: string) => {
      const cleaned = (rawValue ?? query).trim();
      if (!cleaned) {
        return;
      }

      setMobileSearchOpen(false);
      startGlobalLoading();
      router.push(buildLegacySearchPath(cleaned));
    },
    [query, router],
  );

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
              viewAllPrefix: messages.header.viewAllResults,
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
  }, [deferredQuery, messages.header.searchGroups, messages.header.viewAllResults]);

  const handleLocaleChange = React.useCallback(
    (nextLocale: SupportedLocale) => {
      if (nextLocale === locale) {
        return;
      }
      setLocale(nextLocale);
      router.refresh();
    },
    [locale, router, setLocale],
  );

  const trimmedQuery = query.trim();
  const shortQueryHint =
    trimmedQuery.length > 0 && trimmedQuery.length < MIN_SEARCH_LENGTH
      ? messages.header.shortQueryHint.replace("{minimum}", String(MIN_SEARCH_LENGTH))
      : null;

  const renderSearchForm = (inputRef: React.RefObject<InputRef | null>, isMobile = false) => (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        submitSearch();
      }}
      className={isMobile ? "w-full" : "w-full lg:w-60 xl:w-68"}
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
            <div className="px-2 py-2 text-xs text-[var(--sm-text-muted)]">
              {shortQueryHint}
            </div>
          ) : searching ? (
            <div className="px-2 py-2 text-xs text-[var(--sm-text-muted)]">
              {messages.header.searching}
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
              className="text-[13px] text-[var(--sm-link)]"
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

  const localeMenuItems = SUPPORTED_LOCALES.map((entry) => ({
    key: entry.value,
    label: (
      <span
        className={cn(
          "flex items-center justify-between gap-4 text-sm",
          entry.value === locale ? "font-semibold text-[var(--sm-link)]" : "",
        )}
      >
        <span>{entry.label}</span>
        <span className="text-xs opacity-60">{entry.shortLabel}</span>
      </span>
    ),
    onClick: () => handleLocaleChange(entry.value),
  }));

  const themeOptions: Array<{ key: ThemePreference; label: string }> = [
    { key: "light", label: messages.theme.light },
    { key: "dark", label: messages.theme.dark },
    { key: "system", label: messages.theme.system },
  ];

  return (
    <header
      id="app-global-header"
      style={{
        background: "var(--sm-header-bg)",
        borderBottomColor: "var(--sm-header-border)",
      }}
      className="sticky top-0 z-50 border-b text-white shadow-[0_10px_30px_rgba(5,40,44,0.18)] backdrop-blur-md"
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-2.5 sm:px-6 lg:gap-5 lg:px-8 lg:py-3">
        <div className="flex min-w-0 flex-1 items-center gap-3 lg:gap-5">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label={messages.header.openMenu}
            aria-expanded={mobileMenuOpen}
            className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-[var(--sm-radius-md)] border border-white/20 bg-white/10 text-white transition hover:bg-white/20 lg:hidden"
          >
            <FontAwesomeIcon icon={faBars} className="text-base" />
          </button>

          <Link href="/home" data-nav-link="true" className="shrink-0">
            <Image
              src="/assets/theme-mouse/logo.svg"
              alt="StingyMouse"
              width={88}
              height={64}
              className="h-10 w-auto lg:h-12"
              priority
            />
          </Link>

          <nav
            aria-label={messages.header.primaryNav}
            className="hidden min-w-0 flex-1 items-center gap-1 lg:flex"
          >
            {primaryNav.map((item) => {
              const active = item.matchers.some((matcher) => pathname.startsWith(matcher));

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  data-nav-link="true"
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "group shrink-0 rounded-[var(--sm-radius-md)] px-3 py-2 text-sm font-semibold tracking-[0.06em] transition",
                    active
                      ? "bg-white/18 text-white shadow-xs"
                      : "text-white/90 hover:bg-white/10 hover:text-white",
                  )}
                >
                  {item.name}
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
            aria-label={messages.header.toggleSearch}
            aria-expanded={mobileSearchOpen}
            className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-[var(--sm-radius-md)] border border-white/20 bg-white/10 text-white transition hover:bg-white/20 lg:hidden"
          >
            <FontAwesomeIcon
              icon={mobileSearchOpen ? faXmark : faMagnifyingGlass}
              className="text-sm"
            />
          </button>

          <Tooltip
            title={isDark ? messages.theme.switchToLight : messages.theme.switchToDark}
          >
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={
                isDark ? messages.theme.switchToLight : messages.theme.switchToDark
              }
              className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-[var(--sm-radius-md)] border border-white/20 bg-white/10 text-white transition hover:bg-white/20"
            >
              <FontAwesomeIcon
                icon={isDark ? faSun : faMoon}
                className="text-[14px]"
              />
            </button>
          </Tooltip>

          <Dropdown
            menu={{ items: localeMenuItems, selectedKeys: [locale] }}
            trigger={["click"]}
            placement="bottomRight"
          >
            <button
              type="button"
              aria-label={messages.header.switchLanguage}
              className="hidden h-10 shrink-0 cursor-pointer items-center gap-1.5 rounded-[var(--sm-radius-md)] border border-white/20 bg-white/10 px-2.5 text-xs font-semibold text-white transition hover:bg-white/20 sm:inline-flex"
            >
              <FontAwesomeIcon icon={faGlobe} className="text-[12px] opacity-90" />
              <span>{currentLocaleMeta.shortLabel}</span>
              <FontAwesomeIcon icon={faChevronDown} className="text-[9px] opacity-80" />
            </button>
          </Dropdown>

          <Tooltip title={messages.header.create}>
            <AppButtonLink
              href="/entity-create"
              type="primary"
              size="large"
              aria-label={messages.header.create}
              icon={<FontAwesomeIcon icon={faPlus} className="text-[13px]" />}
              style={{
                background: isDark ? "#33c5c5" : "#d4f6f5",
                borderColor: isDark ? "#33c5c5" : "#d4f6f5",
                color: "#05282c",
                boxShadow: "none",
              }}
              className="!flex !h-10 !w-10 !items-center !justify-center !rounded-[var(--sm-radius-md)] !px-0"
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
              background: auth.profile ? "rgba(255,255,255,0.1)" : "rgba(255,255,255,0.14)",
              borderColor: auth.profile ? "rgba(255,255,255,0.24)" : "rgba(255,255,255,0.28)",
              color: "#fff",
              boxShadow: "none",
            }}
            className={
              auth.profile
                ? profileIcon
                  ? "!flex !h-10 !w-10 !items-center !justify-center !rounded-full !p-0 [&_.ant-btn-icon]:!m-0 [&_.ant-btn-icon]:!h-full [&_.ant-btn-icon]:!w-full"
                  : "!flex !h-10 !w-10 !items-center !justify-center !rounded-full !p-0 [&_.ant-btn-icon]:!m-0 [&_.ant-btn-icon]:!inline-flex [&_.ant-btn-icon]:!items-center [&_.ant-btn-icon]:!justify-center"
                : "!h-10 !rounded-[var(--sm-radius-md)] !px-3.5"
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
        <div
          style={{
            background: "var(--sm-header-bg)",
            borderTopColor: "var(--sm-header-border)",
          }}
          className="border-t px-4 py-3 lg:hidden"
        >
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
            <span className="font-semibold text-[var(--sm-text)]">StingyMouse</span>
          </div>
        }
        placement="left"
        open={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        size="default"
        styles={{ wrapper: { maxWidth: "84vw", width: 310 } }}
      >
        <nav
          aria-label={messages.header.mobileNav}
          className="flex flex-col gap-1"
        >
          <Link
            href="/home"
            data-nav-link="true"
            onClick={() => setMobileMenuOpen(false)}
            className={cn(
              "rounded-[var(--sm-radius-md)] px-3 py-2.5 text-sm font-semibold transition",
              pathname === "/home"
                ? "bg-[var(--sm-surface-tint)] text-[var(--sm-link)]"
                : "text-[var(--sm-text-secondary)] hover:bg-[var(--sm-surface-subtle)] hover:text-[var(--sm-text)]",
            )}
          >
            {messages.header.home}
          </Link>
          {primaryNav.map((item) => {
            const active = item.matchers.some((matcher) => pathname.startsWith(matcher));

            return (
              <Link
                key={item.href}
                href={item.href}
                data-nav-link="true"
                aria-current={active ? "page" : undefined}
                onClick={() => setMobileMenuOpen(false)}
                className={cn(
                  "rounded-[var(--sm-radius-md)] px-3 py-2.5 text-sm font-semibold transition",
                  active
                    ? "bg-[var(--sm-surface-tint)] text-[var(--sm-link)]"
                    : "text-[var(--sm-text-secondary)] hover:bg-[var(--sm-surface-subtle)] hover:text-[var(--sm-text)]",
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
              "rounded-[var(--sm-radius-md)] px-3 py-2.5 text-sm font-semibold transition",
              pathname.startsWith("/search")
                ? "bg-[var(--sm-surface-tint)] text-[var(--sm-link)]"
                : "text-[var(--sm-text-secondary)] hover:bg-[var(--sm-surface-subtle)] hover:text-[var(--sm-text)]",
            )}
          >
            {messages.header.search}
          </Link>
        </nav>

        <div className="mt-6 space-y-4 border-t border-[var(--sm-border)] pt-5">
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-[0.16em] text-[var(--sm-text-muted)]">
              {messages.theme.label}
            </p>
            <div className="grid grid-cols-3 gap-1.5 rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] p-1">
              {themeOptions.map((option) => (
                <button
                  key={option.key}
                  type="button"
                  onClick={() => setTheme(option.key)}
                  aria-pressed={themePreference === option.key}
                  className={cn(
                    "cursor-pointer rounded-[var(--sm-radius-sm)] px-2 py-1.5 text-xs font-semibold transition",
                    themePreference === option.key
                      ? "bg-[var(--sm-brand-500)] text-white"
                      : "text-[var(--sm-text-secondary)] hover:text-[var(--sm-text)]",
                  )}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-[0.16em] text-[var(--sm-text-muted)]">
              {messages.header.language}
            </p>
            <div className="flex flex-wrap gap-1.5">
              {SUPPORTED_LOCALES.map((entry) => (
                <button
                  key={entry.value}
                  type="button"
                  onClick={() => {
                    handleLocaleChange(entry.value);
                    setMobileMenuOpen(false);
                  }}
                  aria-pressed={locale === entry.value}
                  className={cn(
                    "cursor-pointer rounded-[var(--sm-radius-sm)] border px-2.5 py-1.5 text-xs font-semibold transition",
                    locale === entry.value
                      ? "border-[var(--sm-brand-500)] bg-[var(--sm-brand-500)] text-white"
                      : "border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] text-[var(--sm-text-secondary)] hover:border-[var(--sm-border-strong)]",
                  )}
                >
                  {entry.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2 pt-1">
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
        </div>
      </Drawer>
    </header>
  );
}
