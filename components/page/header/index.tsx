"use client";

import * as React from "react";
import { AutoComplete, Input, Tooltip } from "antd";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faChartColumn,
  faMagnifyingGlass,
  faPlus,
  faUser,
} from "@fortawesome/free-solid-svg-icons";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

import { AppButtonLink } from "@/components/page/shared/app-button-link";
import { useAuth } from "@/components/providers/auth-provider";
import { useLocale } from "@/components/providers/locale-provider";
import { getCommonMessages } from "@/i18n/get-common-messages";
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
  labels: {
    brands: string;
    news: string;
    items: string;
    sites: string;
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

  return groupedOptions;
}

export default function GlobalHeader() {
  const pathname = usePathname() ?? "";
  const router = useRouter();
  const auth = useAuth();
  const { locale } = useLocale();
  const messages = getCommonMessages(locale);
  const primaryNav = getPrimaryNav(locale);
  const [query, setQuery] = React.useState("");
  const [options, setOptions] = React.useState<
    Array<{ label: React.ReactNode; options: HeaderSearchOption[] }>
  >([]);
  const deferredQuery = React.useDeferredValue(query);
  const profileIcon = auth.profile ? readProfileString(auth.profile, "icon") : null;
  const profileName =
    auth.profile ? readProfileString(auth.profile, "name") ?? readProfileString(auth.profile, "email") : null;

  React.useEffect(() => {
    window.setTimeout(() => {
      setQuery(readKeywordFromPathname(pathname));
    }, 0);
  }, [pathname]);

  const submitSearch = React.useCallback((rawValue?: string) => {
    const cleaned = (rawValue ?? query).trim();
    if (!cleaned) {
      return;
    }

    startGlobalLoading();
    router.push(buildLegacySearchPath(cleaned));
  }, [query, router]);

  React.useEffect(() => {
    const keyword = deferredQuery.trim();

    if (keyword.length < MIN_SEARCH_LENGTH) {
      const timeoutId = window.setTimeout(() => {
        setOptions([]);
      }, 0);

      return () => window.clearTimeout(timeoutId);
    }

    let cancelled = false;
    const timeoutId = window.setTimeout(() => {
      void getSearchAutocomplete(keyword, readLegacyMouseUpdatePreference())
        .then((result) => {
          if (cancelled) {
            return;
          }

          setOptions(
            createSearchOptions(result, {
              brands: messages.header.searchGroups.brands,
              news: messages.header.searchGroups.news,
              items: messages.header.searchGroups.items,
              sites: messages.header.searchGroups.sites,
            }),
          );
        })
        .catch(() => {
          if (!cancelled) {
            setOptions([]);
          }
        });
    }, 250);

    return () => {
      cancelled = true;
      window.clearTimeout(timeoutId);
    };
  }, [deferredQuery, messages.header.searchGroups]);

  return (
    <header
      id="app-global-header"
      className="sticky top-0 z-50 border-b border-white/10 bg-[#00b3b3]/95 text-white shadow-[0_14px_40px_rgba(0,96,107,0.2)] backdrop-blur"
    >
      <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-4 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
        <div className="flex min-w-0 flex-1 items-center gap-4 lg:gap-6">
          <Link href="/home" className="shrink-0">
            <Image
              src="/assets/theme-mouse/logo.svg"
              alt="StingyMouse"
              width={88}
              height={64}
              className="h-14 w-auto"
              priority
            />
          </Link>

          <nav className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto">
            {primaryNav.map((item) => {
              const active = item.matchers.some((matcher) => pathname.startsWith(matcher));

              return (
                <Link
                  key={item.name}
                  href={item.href}
                  className="group shrink-0 px-2 py-2"
                >
                  <span
                    className={cn(
                      "relative inline-block pb-1 text-sm font-semibold uppercase tracking-[0.18em] transition-colors duration-300",
                      active ? "text-white" : "text-white group-hover:text-white/85",
                    )}
                  >
                    {item.name}
                    <span
                      aria-hidden="true"
                      style={{ height: "3px" }}
                      className={cn(
                        "absolute bottom-0 left-0 w-full bg-[#b9efec]/60 transition-transform duration-300 ease-out",
                        active ? "origin-left scale-x-100" : "origin-right scale-x-0 group-hover:origin-left group-hover:scale-x-100",
                      )}
                    />
                  </span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <form
            onSubmit={(event) => {
              event.preventDefault();
              submitSearch();
            }}
            className="sm:w-64"
          >
            <AutoComplete
              value={query}
              onChange={setQuery}
              onSearch={setQuery}
              onSelect={(_value, option) => {
                if (!("href" in option) || typeof option.href !== "string") {
                  return;
                }

                startGlobalLoading();
                router.push(option.href);
              }}
              options={options}
              filterOption={false}
              popupMatchSelectWidth={500}
              className="w-full [&_.ant-select-selector]:!border-0 [&_.ant-select-selector]:!bg-transparent [&_.ant-select-selector]:!shadow-none [&_.ant-select-selection-search-input]:!h-full"
              styles={{
                popup: {
                  root: {
                    paddingBlock: 8,
                  },
                },
              }}
            >
              <Input.Search
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                onSearch={submitSearch}
                placeholder={messages.header.searchPlaceholder}
                size="large"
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
          <div className="flex items-center gap-2">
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
                className="!flex !h-10 !w-10 !items-center !justify-center !px-0"
              />
            </Tooltip>
            <AppButtonLink
              href={auth.profile ? "/settings" : "/login"}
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
                background: auth.profile ? "rgba(255,255,255,0.06)" : "rgba(255,255,255,0.1)",
                borderColor: auth.profile ? "rgba(255,255,255,0.18)" : "rgba(255,255,255,0.2)",
                color: "#fff",
                boxShadow: "none",
              }}
              className={
                auth.profile
                  ? profileIcon
                    ? "!flex !h-10 !w-10 !items-center !justify-center !p-0 [&_.ant-btn-icon]:!m-0 [&_.ant-btn-icon]:!h-full [&_.ant-btn-icon]:!w-full"
                    : "!flex !h-10 !w-10 !items-center !justify-center !p-0 [&_.ant-btn-icon]:!m-0 [&_.ant-btn-icon]:!inline-flex [&_.ant-btn-icon]:!items-center [&_.ant-btn-icon]:!justify-center"
                  : undefined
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
      </div>
    </header>
  );
}
