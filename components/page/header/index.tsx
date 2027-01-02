"use client";

import * as React from "react";
import { Drawer, Dropdown, Tooltip, type MenuProps } from "antd";
import {
  CheckOutlined,
  CloseOutlined,
  DownOutlined,
  GlobalOutlined,
  MenuOutlined,
  PlusOutlined,
  SearchOutlined,
} from "@ant-design/icons";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

import { GlobalSearchBox } from "@/components/page/header/global-search-box";
import { AppButtonLink } from "@/components/page/shared/app-button-link";
import { UserNotificationBadge } from "@/components/page/header/user-notification-badge";
import { UserMenuDropdown } from "@/components/page/header/user-menu-dropdown";
import { useAuth } from "@/components/providers/auth-provider";
import { useLocale } from "@/components/providers/locale-provider";
import { useTheme } from "@/components/providers/theme-provider";
import { getCommonMessages } from "@/i18n/get-common-messages";
import { SUPPORTED_LOCALES, type SupportedLocale } from "@/i18n/locale";
import { buildLoginHref } from "@/lib/auth-redirect";
import { getPrimaryNav, type PrimaryNavItem } from "@/lib/navigation";
import type { ThemePreference } from "@/lib/theme-tokens";
import { cn } from "@/lib/utils";

const DIRECT_NAV_HREFS = new Set([
  "/news-list",
  "/item-list",
  "/site-list",
  "/brand-list",
  "/event-list",
]);

function isNavItemActive(item: PrimaryNavItem, pathname: string) {
  return item.matchers.some((matcher) => pathname.startsWith(matcher));
}

function readProfileString(
  profile: Record<string, unknown> | null,
  key: string,
) {
  const value = profile?.[key];
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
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

export default function GlobalHeader() {
  const pathname = usePathname() ?? "";
  const router = useRouter();
  const auth = useAuth();
  const { locale, setLocale } = useLocale();
  const { preference: themePreference, isDark, setTheme } = useTheme();
  const messages = getCommonMessages(locale);
  const baseNav = getPrimaryNav(locale);
  const directNav = baseNav.filter((item) => DIRECT_NAV_HREFS.has(item.href));
  const publicMoreNav = baseNav.filter((item) => !DIRECT_NAV_HREFS.has(item.href));
  const memberMoreNav: PrimaryNavItem[] =
    auth.user || auth.profile
      ? [
          {
            name: messages.header.categories,
            href: "/item-categories",
            icon: "/assets/theme-mouse/nav/item.svg",
            matchers: ["/item-categories"],
          },
          {
            name: messages.header.families,
            href: "/item-families",
            icon: "/assets/theme-mouse/nav/brand.svg",
            matchers: ["/item-families"],
          },
        ]
      : [];
  const moreNav = [...publicMoreNav, ...memberMoreNav];
  const isMoreActive = moreNav.some((item) => isNavItemActive(item, pathname));

  const renderMoreMenuItem = (item: PrimaryNavItem) => {
    const active = isNavItemActive(item, pathname);
    return {
      key: item.href,
      label: (
        <Link
          href={item.href}
          data-nav-link="true"
          aria-current={active ? "page" : undefined}
          className={cn(
            "flex w-full items-center justify-between gap-4 text-sm no-underline",
            active ? "font-semibold text-[var(--sm-link)]" : "text-inherit",
          )}
        >
          <span>{item.name}</span>
          {active ? <CheckOutlined aria-hidden="true" className="text-[10px]" /> : null}
        </Link>
      ),
    };
  };

  const moreMenuItems: MenuProps["items"] = [
    ...publicMoreNav.map(renderMoreMenuItem),
    ...(memberMoreNav.length > 0
      ? [{ type: "divider" as const }, ...memberMoreNav.map(renderMoreMenuItem)]
      : []),
  ];

  const handleMoreMenuClick: MenuProps["onClick"] = ({ key }) => {
    if (key && key !== pathname) {
      router.push(key);
    }
  };
  const [query, setQuery] = React.useState("");
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = React.useState(false);
  const desktopSearchInputRef = React.useRef<HTMLInputElement | null>(null);
  const mobileSearchInputRef = React.useRef<HTMLInputElement | null>(null);
  const profileIcon = auth.profile ? readProfileString(auth.profile, "icon") : null;
  const profileName =
    auth.profile
      ? readProfileString(auth.profile, "name") ?? readProfileString(auth.profile, "email")
      : null;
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

  const renderSearchForm = (
    searchRef: React.RefObject<HTMLInputElement | null>,
    isMobile = false,
  ) => (
    <GlobalSearchBox
      query={query}
      onQueryChange={setQuery}
      locale={locale}
      inputRef={searchRef}
      isMobile={isMobile}
      onNavigate={() => setMobileSearchOpen(false)}
    />
  );

  const themeOptions: Array<{ key: ThemePreference; label: string }> = [
    { key: "light", label: messages.theme.light },
    { key: "dark", label: messages.theme.dark },
    { key: "system", label: messages.theme.system },
  ];

  const guestPrefsMenuItems: MenuProps["items"] = [
    {
      key: "theme-group",
      label: messages.theme.label,
      children: themeOptions.map((option) => ({
        key: `theme:${option.key}`,
        label: (
          <span
            className={cn(
              "flex w-full items-center justify-between gap-4 text-sm",
              option.key === themePreference ? "font-semibold text-[var(--sm-link)]" : undefined,
            )}
          >
            <span>{option.label}</span>
            {option.key === themePreference ? (
              <CheckOutlined aria-hidden="true" className="text-[10px]" />
            ) : null}
          </span>
        ),
      })),
    },
    {
      key: "language-group",
      label: messages.header.language,
      children: SUPPORTED_LOCALES.map((entry) => ({
        key: `locale:${entry.value}`,
        label: (
          <span
            className={cn(
              "flex w-full items-center justify-between gap-4 text-sm",
              entry.value === locale ? "font-semibold text-[var(--sm-link)]" : undefined,
            )}
          >
            <span>{entry.label}</span>
            {entry.value === locale ? (
              <CheckOutlined aria-hidden="true" className="text-[10px]" />
            ) : null}
          </span>
        ),
      })),
    },
  ];

  const handleGuestPrefsClick: MenuProps["onClick"] = ({ key }) => {
    if (key.startsWith("theme:")) {
      setTheme(key.slice("theme:".length) as ThemePreference);
    } else if (key.startsWith("locale:")) {
      handleLocaleChange(key.slice("locale:".length) as SupportedLocale);
    }
  };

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
            className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface)] text-[var(--sm-text)] transition hover:border-[var(--sm-border-strong)] hover:bg-[var(--sm-surface-subtle)] lg:hidden"
          >
            <MenuOutlined aria-hidden="true" className="text-sm" />
          </button>

          <Link
            href="/home"
            data-nav-link="true"
            aria-label="StingyMouse"
            className="group flex min-h-11 shrink-0 items-center gap-2.5 text-[var(--sm-text)] no-underline lg:min-h-0"
          >
            <span
              className={cn(
                "flex h-9 w-9 items-center justify-center rounded-[var(--sm-radius-md)] border transition-transform duration-200 motion-safe:group-hover:scale-105",
                isDark
                  ? "border-[var(--sm-border-strong)] bg-[var(--sm-surface-tint)]"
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
                loading="eager"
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
            {directNav.map((item) => {
              const active = isNavItemActive(item, pathname);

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

            {moreNav.length > 0 ? (
              <Dropdown
                menu={{ items: moreMenuItems, onClick: handleMoreMenuClick }}
                trigger={["hover", "click"]}
                placement="bottomLeft"
              >
                <button
                  type="button"
                  aria-haspopup="menu"
                  data-active={isMoreActive ? "true" : undefined}
                  className={cn(
                    "relative inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-[var(--sm-radius-md)] px-3 py-1.5 text-sm font-semibold transition-colors",
                    isMoreActive
                      ? "bg-[var(--sm-surface-tint)] text-[var(--sm-link)]"
                      : "text-[var(--sm-text-secondary)] hover:bg-[var(--sm-surface-subtle)] hover:text-[var(--sm-text)]",
                  )}
                >
                  <span>{messages.header.more}</span>
                  <DownOutlined aria-hidden="true" className="text-[10px]" />
                </button>
              </Dropdown>
            ) : null}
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
            className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface)] text-[var(--sm-text-secondary)] transition hover:border-[var(--sm-border-strong)] hover:text-[var(--sm-text)] lg:hidden"
          >
            {mobileSearchOpen ? (
              <CloseOutlined aria-hidden="true" className="text-sm" />
            ) : (
              <SearchOutlined aria-hidden="true" className="text-sm" />
            )}
          </button>

          {!auth.profile ? (
            <Dropdown
              menu={{ items: guestPrefsMenuItems, onClick: handleGuestPrefsClick }}
              trigger={["hover", "click"]}
              placement="bottomRight"
            >
              <button
                type="button"
                aria-haspopup="menu"
                aria-label={`${messages.theme.label} / ${messages.header.language}`}
                className="hidden h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface)] text-[var(--sm-text-secondary)] transition hover:border-[var(--sm-border-strong)] hover:bg-[var(--sm-surface-subtle)] hover:text-[var(--sm-text)] lg:inline-flex"
              >
                <GlobalOutlined aria-hidden="true" className="text-sm" />
              </button>
            </Dropdown>
          ) : null}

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
            <UserMenuDropdown
              profile={auth.profile}
              profileIcon={profileIcon}
              profileName={profileName}
              loading={auth.loading}
              loginHref={loginHref}
              messages={{
                ...messages.header,
                themeLabel: messages.theme.label,
                languageLabel: messages.header.language,
              }}
              themePreference={themePreference}
              themeOptions={themeOptions}
              onThemeChange={setTheme}
              locale={locale}
              locales={SUPPORTED_LOCALES.map((entry) => ({
                value: entry.value,
                label: entry.label,
              }))}
              onLocaleChange={(value) => handleLocaleChange(value as SupportedLocale)}
            />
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
            <span className="flex h-7 w-7 items-center justify-center rounded-[var(--sm-radius-sm)] border border-[var(--sm-border)] bg-[var(--sm-surface-tint)]">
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
        styles={{
          wrapper: { maxWidth: "84vw", width: 310 },
          header: {
            background: "var(--sm-surface)",
            color: "var(--sm-text)",
            borderBottomColor: "var(--sm-border)",
          },
          body: {
            background: "var(--sm-surface)",
            color: "var(--sm-text)",
          },
        }}
      >
        <nav
          aria-label={messages.header.mobileNav}
          className="flex flex-col gap-1"
        >
          <Link
            href="/home"
            data-nav-link="true"
            aria-current={pathname === "/home" ? "page" : undefined}
            onClick={() => setMobileMenuOpen(false)}
            className={cn(
              "flex min-h-11 items-center rounded-[var(--sm-radius-md)] px-3 py-2.5 text-sm font-semibold transition",
              pathname === "/home"
                ? "bg-[var(--sm-surface-tint)] text-[var(--sm-link)]"
                : "text-[var(--sm-text-secondary)] hover:bg-[var(--sm-surface-subtle)] hover:text-[var(--sm-text)]",
            )}
          >
            {messages.header.home}
          </Link>
          {directNav.map((item) => {
            const active = isNavItemActive(item, pathname);

            return (
              <Link
                key={item.href}
                href={item.href}
                data-nav-link="true"
                aria-current={active ? "page" : undefined}
                onClick={() => setMobileMenuOpen(false)}
                className={cn(
                  "flex min-h-11 items-center rounded-[var(--sm-radius-md)] px-3 py-2.5 text-sm font-semibold transition",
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
            aria-current={pathname.startsWith("/search") ? "page" : undefined}
            onClick={() => setMobileMenuOpen(false)}
            className={cn(
              "flex min-h-11 items-center rounded-[var(--sm-radius-md)] px-3 py-2.5 text-sm font-semibold transition",
              pathname.startsWith("/search")
                ? "bg-[var(--sm-surface-tint)] text-[var(--sm-link)]"
                : "text-[var(--sm-text-secondary)] hover:bg-[var(--sm-surface-subtle)] hover:text-[var(--sm-text)]",
            )}
          >
            {messages.header.search}
          </Link>

          {moreNav.length > 0 ? (
            <div className="mt-2 border-t border-[var(--sm-border)] pt-2">
              <p className="px-3 pb-1 text-xs font-semibold uppercase tracking-[0.16em] text-[var(--sm-text-muted)]">
                {messages.header.more}
              </p>
              <div className="flex flex-col gap-1">
                {moreNav.map((item) => {
                  const active = isNavItemActive(item, pathname);

                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      data-nav-link="true"
                      aria-current={active ? "page" : undefined}
                      onClick={() => setMobileMenuOpen(false)}
                      className={cn(
                        "flex min-h-11 items-center rounded-[var(--sm-radius-md)] px-3 py-2.5 text-sm font-semibold transition",
                        active
                          ? "bg-[var(--sm-surface-tint)] text-[var(--sm-link)]"
                          : "text-[var(--sm-text-secondary)] hover:bg-[var(--sm-surface-subtle)] hover:text-[var(--sm-text)]",
                      )}
                    >
                      {item.name}
                    </Link>
                  );
                })}
              </div>
            </div>
          ) : null}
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
                    "min-h-10 cursor-pointer rounded-[var(--sm-radius-sm)] px-2 py-2 text-xs font-semibold transition",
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
            <div className="flex flex-wrap gap-2">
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
                    "min-h-10 cursor-pointer rounded-[var(--sm-radius-sm)] border px-3 py-2 text-xs font-semibold transition",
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
              href={auth.profile ? "/user-panel" : loginHref}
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
