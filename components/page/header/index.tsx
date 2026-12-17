"use client";

import * as React from "react";
import { AutoComplete, Drawer, Dropdown, Input, Tooltip, type RefSelectProps } from "antd";
import {
  BarChartOutlined,
  CloseOutlined,
  DownOutlined,
  GlobalOutlined,
  MenuOutlined,
  MoonOutlined,
  PlusOutlined,
  SearchOutlined,
  SunOutlined,
  UserOutlined,
} from "@ant-design/icons";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

import { AppButtonLink } from "@/components/page/shared/app-button-link";
import { UserNotificationBadge } from "@/components/page/header/user-notification-badge";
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
  text: string;
};

type HeaderSearchGroup = {
  label: React.ReactNode;
  options: HeaderSearchOption[];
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
        <BarChartOutlined aria-hidden="true" className="text-[10px]" />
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
  const groupedOptions: HeaderSearchGroup[] = [];

  const appendGroup = (
    title: string,
    hrefBase: string,
    items: SearchAutocompleteBundle[keyof SearchAutocompleteBundle]["items"],
    totalCount: number,
  ) => {
    if (!totalCount) {
      return;
    }

    const options = new Map<string, HeaderSearchOption>();
    items.forEach((entity, index) => {
      const id = resolveEntityId(entity, `${index + 1}`);
      const href = `${hrefBase}/${encodeURIComponent(id)}`;
      if (options.has(href)) {
        return;
      }

      const text = resolveEntityTitle(entity, `${title} ${index + 1}`);
      options.set(href, {
        value: href,
        text,
        label: <div className="block w-full truncate">{text}</div>,
      });
    });

    groupedOptions.push({
      label: renderSearchGroupLabel(title, totalCount),
      options: [...options.values()],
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
          value: buildLegacySearchPath(keyword),
          text: keyword,
          label: (
            <div className="flex items-center gap-2 font-semibold text-[var(--sm-link)]">
              <SearchOutlined aria-hidden="true" className="text-xs" />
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
  const { preference: themePreference, isDark, setTheme } = useTheme();
  const messages = getCommonMessages(locale);
  const primaryNav = getPrimaryNav(locale);
  const [query, setQuery] = React.useState("");
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = React.useState(false);
  const [searching, setSearching] = React.useState(false);
  const [options, setOptions] = React.useState<HeaderSearchGroup[]>([]);
  const desktopSearchInputRef = React.useRef<RefSelectProps | null>(null);
  const mobileSearchInputRef = React.useRef<RefSelectProps | null>(null);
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
      if (!cleaned || cleaned.length < MIN_SEARCH_LENGTH) {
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

  const renderSearchForm = (searchRef: React.RefObject<RefSelectProps | null>, isMobile = false) => (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        submitSearch();
      }}
      className={isMobile ? "w-full" : "w-56 xl:w-72"}
      role="search"
    >
      <AutoComplete<string, HeaderSearchOption | HeaderSearchGroup>
        ref={searchRef}
        value={query}
        showSearch={{ onSearch: setQuery, filterOption: false }}
        onSelect={(href, option) => {
          if (!("text" in option)) {
            return;
          }

          setQuery(option.text);
          setMobileSearchOpen(false);
          startGlobalLoading();
          router.push(href);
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
        popupMatchSelectWidth={false}
        className="w-full"
        styles={{
          popup: {
            root: {
              paddingBlock: 8,
              width: "min(460px, calc(100vw - 2rem))",
              maxWidth: "calc(100vw - 2rem)",
            },
          },
        }}
      >
        <Input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onPressEnter={() => submitSearch()}
          placeholder={messages.header.searchPlaceholder}
          allowClear
          aria-label={messages.header.searchPlaceholder}
          prefix={
            <SearchOutlined
              aria-hidden="true"
              className="mr-1 text-[13px] text-[var(--sm-text-muted)]"
            />
          }
          suffix={
            !isMobile && !query ? (
              <kbd className="hidden rounded-[var(--sm-radius-xs)] border border-[var(--sm-border)] bg-[var(--sm-surface)] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[var(--sm-text-muted)] sm:inline-block">
                ⌘K
              </kbd>
            ) : null
          }
          className="!h-9 !rounded-[var(--sm-radius-md)] !border-[var(--sm-border)] !bg-[var(--sm-surface-subtle)] !text-sm !text-[var(--sm-text)] hover:!border-[var(--sm-border-strong)] focus-within:!border-[var(--sm-brand-500)] focus-within:!bg-[var(--sm-surface)]"
        />
      </AutoComplete>
    </form>
  );

  const localeMenuItems = SUPPORTED_LOCALES.map((entry) => ({
    key: entry.value,
    label: (
      <span
        className={cn(
          "flex items-center justify-between gap-5 text-sm",
          entry.value === locale ? "font-semibold text-[var(--sm-link)]" : "text-[var(--sm-text)]",
        )}
      >
        <span>{entry.label}</span>
        <span className="font-mono text-[11px] opacity-60">{entry.shortLabel}</span>
      </span>
    ),
    onClick: () => handleLocaleChange(entry.value),
  }));

  const themeOptions: Array<{ key: ThemePreference; label: string }> = [
    { key: "light", label: messages.theme.light },
    { key: "dark", label: messages.theme.dark },
    { key: "system", label: messages.theme.system },
  ];

  const themeMenuItems = themeOptions.map((option) => ({
    key: option.key,
    label: option.label,
    onClick: () => setTheme(option.key),
  }));

  return (
    <header
      id="app-global-header"
      style={{
        background: "var(--sm-header-bg)",
        borderBottomColor: "var(--sm-header-border)",
      }}
      className="sticky top-0 z-50 border-b text-[var(--sm-text)] backdrop-blur-xl transition-colors"
    >
      <div
        aria-hidden="true"
        className="h-[2.5px] w-full bg-gradient-to-r from-[var(--sm-brand-600)] via-[var(--sm-brand-500)] to-[var(--sm-brand-300)]"
      />
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:gap-5 lg:px-8">
        <div className="flex min-w-0 flex-1 items-center gap-3 lg:gap-6">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label={messages.header.openMenu}
            aria-expanded={mobileMenuOpen}
            className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface)] text-[var(--sm-text)] transition hover:border-[var(--sm-border-strong)] hover:bg-[var(--sm-surface-subtle)] lg:hidden"
          >
            <MenuOutlined aria-hidden="true" className="text-sm" />
          </button>

          <Link
            href="/home"
            data-nav-link="true"
            aria-label="StingyMouse"
            className="group flex shrink-0 items-center gap-2.5 text-[var(--sm-text)] no-underline"
          >
            <span
              className={cn(
                "flex h-9 w-9 items-center justify-center rounded-[var(--sm-radius-md)] border transition-transform duration-200 group-hover:scale-105",
                isDark
                  ? "border-[var(--sm-border-strong)] bg-white/95"
                  : "border-[var(--sm-brand-200)] bg-[var(--sm-brand-50)]",
              )}
            >
              <Image
                src="/assets/theme-mouse/logo.svg"
                alt=""
                aria-hidden="true"
                width={32}
                height={32}
                className="h-7 w-7 object-contain"
                priority
              />
            </span>
            <span className="hidden text-[1.02rem] font-extrabold tracking-tight text-[var(--sm-text)] sm:inline">
              Stingy<span className="text-[var(--sm-link)]">Mouse</span>
            </span>
          </Link>

          <nav
            aria-label={messages.header.primaryNav}
            className="hidden min-w-0 items-center gap-1 lg:flex"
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
                    "relative shrink-0 rounded-[var(--sm-radius-md)] px-3 py-1.5 text-sm font-semibold transition-colors",
                    active
                      ? "bg-[var(--sm-surface-tint)] text-[var(--sm-link)]"
                      : "text-[var(--sm-text-secondary)] hover:bg-[var(--sm-surface-subtle)] hover:text-[var(--sm-text)]",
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
            className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface)] text-[var(--sm-text-secondary)] transition hover:border-[var(--sm-border-strong)] hover:text-[var(--sm-text)] lg:hidden"
          >
            {mobileSearchOpen ? (
              <CloseOutlined aria-hidden="true" className="text-sm" />
            ) : (
              <SearchOutlined aria-hidden="true" className="text-sm" />
            )}
          </button>

          <Dropdown
            menu={{ items: themeMenuItems, selectedKeys: [themePreference] }}
            trigger={["click"]}
            placement="bottomRight"
          >
            <button
              type="button"
              aria-label={messages.theme.label}
              className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface)] text-[var(--sm-text-secondary)] transition hover:border-[var(--sm-border-strong)] hover:bg-[var(--sm-surface-subtle)] hover:text-[var(--sm-text)]"
            >
              {isDark ? (
                <SunOutlined aria-hidden="true" className="text-[13px]" />
              ) : (
                <MoonOutlined aria-hidden="true" className="text-[13px]" />
              )}
            </button>
          </Dropdown>

          <Dropdown
            menu={{ items: localeMenuItems, selectedKeys: [locale] }}
            trigger={["click"]}
            placement="bottomRight"
          >
            <button
              type="button"
              aria-label={messages.header.switchLanguage}
              className="hidden h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface)] px-2.5 text-xs font-semibold text-[var(--sm-text-secondary)] transition hover:border-[var(--sm-border-strong)] hover:bg-[var(--sm-surface-subtle)] hover:text-[var(--sm-text)] sm:inline-flex"
            >
              <GlobalOutlined aria-hidden="true" className="text-[12px] text-[var(--sm-link)]" />
              <span>{currentLocaleMeta.shortLabel}</span>
              <DownOutlined aria-hidden="true" className="text-[9px] opacity-65" />
            </button>
          </Dropdown>

          {auth.user ? (
            <Tooltip title={messages.header.create}>
              <AppButtonLink
                href="/entity-create"
                type="primary"
                size="medium"
                aria-label={messages.header.create}
                icon={<PlusOutlined aria-hidden="true" className="text-[12px]" />}
                className="h-9 w-9 px-0 xl:w-auto xl:px-3"
              >
                <span className="hidden xl:inline">{messages.header.create}</span>
              </AppButtonLink>
            </Tooltip>
          ) : null}

          <span className="relative inline-flex">
            <AppButtonLink
              href={auth.profile ? "/settings" : loginHref}
              size="medium"
              icon={
                profileIcon ? (
                  <span className="block h-8 w-8 overflow-hidden rounded-full">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={profileIcon}
                      alt={profileName ?? "Profile image"}
                      className="h-full w-full object-cover"
                    />
                  </span>
                ) : (
                  <UserOutlined aria-hidden="true" className="text-[12px]" />
                )
              }
              className={
                auth.profile
                  ? "h-9 w-9 rounded-full p-0"
                  : "h-9 px-3.5"
              }
              aria-label={
                auth.profile
                  ? messages.header.openUserSettings
                  : messages.header.openLogin
              }
            >
              {auth.loading ? "..." : auth.profile ? null : messages.header.login}
            </AppButtonLink>
            <UserNotificationBadge enabled={Boolean(auth.profile)} />
          </span>
        </div>
      </div>

      {mobileSearchOpen ? (
        <div
          style={{
            borderTopColor: "var(--sm-header-border)",
          }}
          className="border-t bg-[var(--sm-surface)] px-4 py-3 lg:hidden"
        >
          {renderSearchForm(mobileSearchInputRef, true)}
        </div>
      ) : null}

      <Drawer
        title={
          <div className="flex items-center gap-2.5">
            <span className="flex h-7 w-7 items-center justify-center rounded-[var(--sm-radius-sm)] border border-[var(--sm-border)] bg-[var(--sm-brand-50)]">
              <Image
                src="/assets/theme-mouse/logo.svg"
                alt=""
                aria-hidden="true"
                width={20}
                height={20}
                className="h-5 w-5 object-contain"
              />
            </span>
            <span className="font-bold tracking-tight text-[var(--sm-text)]">
              Stingy<span className="text-[var(--sm-link)]">Mouse</span>
            </span>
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
            <div className="grid grid-cols-3 gap-1 rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] p-1">
              {themeOptions.map((option) => (
                <button
                  key={option.key}
                  type="button"
                  onClick={() => setTheme(option.key)}
                  aria-pressed={themePreference === option.key}
                  className={cn(
                    "cursor-pointer rounded-[var(--sm-radius-sm)] px-2 py-1.5 text-xs font-semibold transition",
                    themePreference === option.key
                      ? "bg-[var(--sm-primary)] text-[var(--sm-primary-contrast)]"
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
                      ? "border-[var(--sm-primary)] bg-[var(--sm-primary)] text-[var(--sm-primary-contrast)]"
                      : "border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] text-[var(--sm-text-secondary)] hover:border-[var(--sm-border-strong)]",
                  )}
                >
                  {entry.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2 pt-1">
            {auth.user ? (
              <AppButtonLink
                href="/entity-create"
                type="primary"
                block
                onClick={() => setMobileMenuOpen(false)}
              >
                {messages.header.create}
              </AppButtonLink>
            ) : null}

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
