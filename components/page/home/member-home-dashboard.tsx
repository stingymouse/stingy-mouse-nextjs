"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AppstoreOutlined,
  BarsOutlined,
  BellOutlined,
  CompassOutlined,
  HistoryOutlined,
  MessageOutlined,
  PlusOutlined,
  ReadOutlined,
  SettingOutlined,
  ShopOutlined,
  ShoppingOutlined,
  StarOutlined,
} from "@ant-design/icons";
import { App as AntdApp, Button, Pagination, Skeleton, Tag } from "antd";
import React from "react";

import {
  extractCommentedThreads,
  formatAlertFrequency,
  formatPriceAlertRule,
  mergeWatchedItemsWithAlerts,
  mergeWatchedSitesWithAlerts,
  resolveInitialConversationTab,
  type ActivityRecord,
  type CommentedEntityKind,
  type ConversationSubTab,
  type PriceAlertRow,
  type SiteAlertRow,
} from "@/components/page/home/member-home-helpers";
import { MemberHomeNewsFeed } from "@/components/page/home/member-home-news-feed";
import {
  SettingsEntityListPanel,
  SettingsStatsPanel,
} from "@/components/page/settings/settings-panels";
import { WatchItemManagementDrawer } from "@/components/page/settings/watch-item-management-drawer";
import {
  WatchSiteManagementDrawer,
  type WatchSiteDrawerTarget,
} from "@/components/page/settings/watch-site-management-drawer";
import { AlertStatusPill } from "@/components/page/user/watchlist-page-parts";
import { AppButtonLink } from "@/components/page/shared/app-button-link";
import { AppEmpty } from "@/components/page/shared/app-empty";
import { EntityImage } from "@/components/page/shared/entity-image";
import { PageIntro } from "@/components/page/shared/page-intro";
import { useAuth } from "@/components/providers/auth-provider";
import { useLocale } from "@/components/providers/locale-provider";
import { formatMessage } from "@/i18n/format";
import { getAppMessages } from "@/i18n/get-app-messages";
import { getCommonMessages } from "@/i18n/get-common-messages";
import { getIntlLocale, type SupportedLocale } from "@/i18n/locale";
import {
  fetchBackendWithAuth,
  unwrapBackendData,
} from "@/lib/auth-backend-client";
import { asRecord } from "@/lib/entity-management";
import {
  type EntityRecord,
  resolveEntityId,
  resolveEntityImage,
  resolveEntityTitle,
} from "@/lib/stingy-mouse-api";
import { cn } from "@/lib/utils";

type CountResponse<T> = {
  data?: T;
  totalCount?: number | null;
};

type MemberHomeDashboardProps = {
  initialSection?: string | null;
  initialTab?: string | null;
  initialWatchItemId?: string | null;
  onOpenPublicOverview: () => void;
};

function readString(record: Record<string, unknown> | null, key: string): string | null {
  const value = record?.[key];
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function readTotalCount(response: CountResponse<unknown> | null | undefined): number | null {
  if (!response || typeof response.totalCount !== "number") {
    return null;
  }
  return response.totalCount;
}

function formatDateTime(
  value: unknown,
  locale: SupportedLocale,
  options?: Intl.DateTimeFormatOptions,
): string | null {
  if (typeof value !== "string") {
    return null;
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return null;
  }
  return new Intl.DateTimeFormat(
    getIntlLocale(locale),
    options ?? {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    },
  ).format(date);
}

function toArray<T>(value: T[] | T | null | undefined): T[] {
  if (Array.isArray(value)) {
    return value;
  }
  return value ? [value] : [];
}

function getCommentKindTagColor(kind: CommentedEntityKind): string {
  if (kind === "discussion") return "purple";
  if (kind === "news") return "cyan";
  if (kind === "item") return "green";
  if (kind === "brand") return "gold";
  return "blue";
}

function MemberKpiTile({
  label,
  value,
  detail,
  href,
  icon,
  accentClass,
}: {
  label: string;
  value: string;
  detail: string;
  href: string;
  icon: React.ReactNode;
  accentClass: string;
}) {
  return (
    <a
      href={href}
      className="group relative flex flex-col justify-between overflow-hidden rounded-[var(--sm-radius-lg)] border border-[var(--sm-border)] bg-[var(--sm-surface)] p-4 no-underline shadow-[var(--sm-shadow-card)] transition hover:-translate-y-0.5 hover:border-[var(--sm-border-strong)] hover:shadow-[var(--sm-shadow-hover)]"
    >
      <div className="flex items-center justify-between gap-3">
        <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--sm-text-muted)]">
          {label}
        </span>
        <span
          className={cn(
            "flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--sm-radius-md)]",
            accentClass,
          )}
        >
          {icon}
        </span>
      </div>
      <div className="mt-3">
        <p className="sm-numeral m-0 text-2xl font-extrabold tracking-tight text-[var(--sm-text)] transition group-hover:text-[var(--sm-link)]">
          {value}
        </p>
        <p className="mt-1 mb-0 truncate text-xs text-[var(--sm-text-muted)]">
          {detail}
        </p>
      </div>
    </a>
  );
}

function SingleRowToggle<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: Array<{ key: T; label: string; count?: number }>;
  onChange: (next: T) => void;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className="inline-flex max-w-full flex-nowrap items-center gap-1 overflow-x-auto rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] p-1"
    >
      {options.map((option) => {
        const active = option.key === value;
        return (
          <button
            key={option.key}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(option.key)}
            className={cn(
              "relative inline-flex min-h-[32px] shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-[var(--sm-radius-sm)] border px-3 py-1 text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sm-brand-500)]",
              active
                ? "border-[var(--sm-primary)] bg-[var(--sm-primary)] text-[var(--sm-primary-contrast)]"
                : "border-transparent text-[var(--sm-text-secondary)] hover:bg-[var(--sm-surface)] hover:text-[var(--sm-text)]",
            )}
          >
            <span>{option.label}</span>
            {typeof option.count === "number" ? (
              <span
                className={cn(
                  "sm-numeral rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-none",
                  active
                    ? "bg-white/20 text-[var(--sm-primary-contrast)]"
                    : "bg-[var(--sm-surface)] text-[var(--sm-text-muted)]",
                )}
              >
                {option.count}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}

function ViewModeToggle({
  label,
  value,
  onChange,
  gridLabel,
  listLabel,
}: {
  label: string;
  value: "grid" | "list";
  onChange: (next: "grid" | "list") => void;
  gridLabel: string;
  listLabel: string;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className="inline-flex shrink-0 items-center gap-0.5 rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] p-1"
    >
      <button
        type="button"
        aria-pressed={value === "grid"}
        onClick={() => onChange("grid")}
        className={cn(
          "inline-flex min-h-[32px] cursor-pointer items-center gap-1.5 rounded-[var(--sm-radius-sm)] border px-2.5 py-1 text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sm-brand-500)]",
          value === "grid"
            ? "border-[var(--sm-primary)] bg-[var(--sm-primary)] text-[var(--sm-primary-contrast)]"
            : "border-transparent text-[var(--sm-text-secondary)] hover:bg-[var(--sm-surface)] hover:text-[var(--sm-text)]",
        )}
      >
        <AppstoreOutlined aria-hidden="true" className="text-xs" />
        <span>{gridLabel}</span>
      </button>
      <button
        type="button"
        aria-pressed={value === "list"}
        onClick={() => onChange("list")}
        className={cn(
          "inline-flex min-h-[32px] cursor-pointer items-center gap-1.5 rounded-[var(--sm-radius-sm)] border px-2.5 py-1 text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sm-brand-500)]",
          value === "list"
            ? "border-[var(--sm-primary)] bg-[var(--sm-primary)] text-[var(--sm-primary-contrast)]"
            : "border-transparent text-[var(--sm-text-secondary)] hover:bg-[var(--sm-surface)] hover:text-[var(--sm-text)]",
        )}
      >
        <BarsOutlined aria-hidden="true" className="text-xs" />
        <span>{listLabel}</span>
      </button>
    </div>
  );
}

const CONVERSATIONS_PAGE_SIZE = 10;
const ITEM_ALERTS_PAGE_SIZE = 5;
const SITE_ALERTS_PAGE_SIZE = 5;
const BRAND_WATCH_PAGE_SIZE = 5;

function resolveAlertStatusTag(
  alert: { enabled: boolean } | null,
  labels: { alertsOn: string; alertsOff: string; noAlertBadge: string },
): { active: boolean; label: string } {
  if (!alert) {
    return { active: false, label: labels.noAlertBadge };
  }
  return alert.enabled
    ? { active: true, label: labels.alertsOn }
    : { active: false, label: labels.alertsOff };
}

function renderInlinePagination(
  current: number,
  total: number,
  pageSize: number,
  onChange: (page: number) => void,
) {
  if (total <= pageSize) {
    return null;
  }

  return (
    <div className="mt-4 flex justify-end">
      <Pagination
        size="small"
        current={current}
        pageSize={pageSize}
        total={total}
        showSizeChanger={false}
        onChange={onChange}
      />
    </div>
  );
}

export function MemberHomeDashboard({
  initialSection = null,
  initialTab = null,
  initialWatchItemId = null,
  onOpenPublicOverview,
}: MemberHomeDashboardProps) {
  const auth = useAuth();
  const router = useRouter();
  const { locale } = useLocale();
  const { message: antdMessage } = AntdApp.useApp();

  const appMessages = getAppMessages(locale);
  const homeMessages = appMessages.home;
  const filterSortMessages = appMessages.filterSort;
  const memberMessages = homeMessages.member;
  const commonMessages = getCommonMessages(locale);
  const settingsMessages = commonMessages.settings;
  const watchlistMessages = commonMessages.watchlistPage;

  const profile = asRecord(auth.profile);
  const profileId = readString(profile, "pkey");
  const profileName = readString(profile, "name");

  const [loading, setLoading] = React.useState(true);
  const [likedLoading, setLikedLoading] = React.useState(false);
  const [partialError, setPartialError] = React.useState(false);
  const [activities, setActivities] = React.useState<ActivityRecord[]>([]);
  const [priceAlerts, setPriceAlerts] = React.useState<PriceAlertRow[]>([]);
  const [siteAlerts, setSiteAlerts] = React.useState<SiteAlertRow[]>([]);
  const [watchItems, setWatchItems] = React.useState<EntityRecord[]>([]);
  const [watchBrands, setWatchBrands] = React.useState<EntityRecord[]>([]);
  const [watchSites, setWatchSites] = React.useState<EntityRecord[]>([]);
  const [likedNews, setLikedNews] = React.useState<EntityRecord[]>([]);
  const [commentedPage, setCommentedPage] = React.useState(1);
  const [likedPage, setLikedPage] = React.useState(1);
  const [itemAlertsPage, setItemAlertsPage] = React.useState(1);
  const [siteAlertsPage, setSiteAlertsPage] = React.useState(1);
  const [brandWatchesPage, setBrandWatchesPage] = React.useState(1);
  const [counts, setCounts] = React.useState({
    items: 0,
    brands: 0,
    sites: 0,
    liked: 0,
  });

  const initialConvTab = resolveInitialConversationTab(initialSection, initialTab);
  const [convOverride, setConvOverride] = React.useState<{
    base: ConversationSubTab;
    value: ConversationSubTab;
  } | null>(null);
  const [conversationsView, setConversationsView] = React.useState<"grid" | "list">("list");
  const [drawerOverride, setDrawerOverride] = React.useState<{
    base: string | null;
    item: EntityRecord | null;
  } | null>(null);
  const [selectedSite, setSelectedSite] = React.useState<WatchSiteDrawerTarget | null>(
    null,
  );

  const conversationTab =
    convOverride && convOverride.base === initialConvTab
      ? convOverride.value
      : initialConvTab;

  const setConversationTab = React.useCallback(
    (next: ConversationSubTab) => {
      setConvOverride({ base: initialConvTab, value: next });
    },
    [initialConvTab],
  );

  const drawerItem = React.useMemo(() => {
    const rawDrawerItem =
      drawerOverride && drawerOverride.base === initialWatchItemId
        ? drawerOverride.item
        : initialWatchItemId
          ? { pkey: initialWatchItemId }
          : null;
    if (!rawDrawerItem) return null;
    const targetId = resolveEntityId(rawDrawerItem, "");
    if (!targetId) return rawDrawerItem;
    return (
      watchItems.find((item) => resolveEntityId(item, "") === targetId) ??
      rawDrawerItem
    );
  }, [drawerOverride, initialWatchItemId, watchItems]);

  const loadDashboard = React.useEffectEvent(async (targetProfileId: string) => {
    setLoading(true);
    setPartialError(false);

    const results = await Promise.allSettled([
      fetchBackendWithAuth<CountResponse<ActivityRecord[]>>("/user/activities", {
        method: "POST",
        body: JSON.stringify({
          offset: 0,
          num: 100,
          orderField: "timestamp",
          orderBy: "desc",
          getTotalCount: true,
          id: targetProfileId,
        }),
      }),
      fetchBackendWithAuth<{ data?: PriceAlertRow[] | PriceAlertRow | null }>(
        "/user/pricing-notification/get",
        { method: "POST", body: JSON.stringify({}) },
      ),
      fetchBackendWithAuth<{ data?: SiteAlertRow[] | SiteAlertRow | null }>(
        "/user/site-notification/get",
        { method: "POST", body: JSON.stringify({}) },
      ),
      fetchBackendWithAuth<CountResponse<EntityRecord[]>>("/user-watch/watch-item", {
        method: "POST",
        body: JSON.stringify({
          offset: 0,
          num: 50,
          orderField: "updated_at",
          orderBy: "desc",
          getTotalCount: true,
        }),
      }),
      fetchBackendWithAuth<CountResponse<EntityRecord[]>>("/user-watch/watch-brand", {
        method: "POST",
        body: JSON.stringify({
          offset: 0,
          num: 50,
          orderField: "updated_at",
          orderBy: "desc",
          getTotalCount: true,
        }),
      }),
      fetchBackendWithAuth<CountResponse<EntityRecord[]>>("/user-watch/watch-site", {
        method: "POST",
        body: JSON.stringify({
          offset: 0,
          num: 50,
          orderField: "updated_at",
          orderBy: "desc",
          getTotalCount: true,
        }),
      }),
      fetchBackendWithAuth<CountResponse<EntityRecord[]>>("/user-watch/liked-news", {
        method: "POST",
        body: JSON.stringify({
          offset: 0,
          num: CONVERSATIONS_PAGE_SIZE,
          orderField: "created_at",
          orderBy: "desc",
          getTotalCount: true,
        }),
      }),
    ]);

    let anyRejected = false;
    const [
      activitiesRes,
      priceAlertsRes,
      siteAlertsRes,
      watchItemsRes,
      watchBrandsRes,
      watchSitesRes,
      likedNewsRes,
    ] = results;

    if (activitiesRes.status === "fulfilled") {
      setActivities(unwrapBackendData(activitiesRes.value) ?? []);
    } else {
      anyRejected = true;
    }

    if (priceAlertsRes.status === "fulfilled") {
      setPriceAlerts(toArray(unwrapBackendData(priceAlertsRes.value)));
    } else {
      anyRejected = true;
    }

    if (siteAlertsRes.status === "fulfilled") {
      setSiteAlerts(toArray(unwrapBackendData(siteAlertsRes.value)));
    } else {
      anyRejected = true;
    }

    const nextItems =
      watchItemsRes.status === "fulfilled"
        ? (unwrapBackendData(watchItemsRes.value) ?? [])
        : [];
    if (watchItemsRes.status === "fulfilled") {
      setWatchItems(nextItems);
    } else {
      anyRejected = true;
    }

    const nextBrands =
      watchBrandsRes.status === "fulfilled"
        ? (unwrapBackendData(watchBrandsRes.value) ?? [])
        : [];
    if (watchBrandsRes.status === "fulfilled") {
      setWatchBrands(nextBrands);
    } else {
      anyRejected = true;
    }

    const nextSites =
      watchSitesRes.status === "fulfilled"
        ? (unwrapBackendData(watchSitesRes.value) ?? [])
        : [];
    if (watchSitesRes.status === "fulfilled") {
      setWatchSites(nextSites);
    } else {
      anyRejected = true;
    }

    const nextLiked =
      likedNewsRes.status === "fulfilled"
        ? (unwrapBackendData(likedNewsRes.value) ?? [])
        : [];
    if (likedNewsRes.status === "fulfilled") {
      setLikedNews(nextLiked);
    } else {
      anyRejected = true;
    }

    setCounts({
      items:
        watchItemsRes.status === "fulfilled"
          ? (readTotalCount(watchItemsRes.value) ?? nextItems.length)
          : 0,
      brands:
        watchBrandsRes.status === "fulfilled"
          ? (readTotalCount(watchBrandsRes.value) ?? nextBrands.length)
          : 0,
      sites:
        watchSitesRes.status === "fulfilled"
          ? (readTotalCount(watchSitesRes.value) ?? nextSites.length)
          : 0,
      liked:
        likedNewsRes.status === "fulfilled"
          ? (readTotalCount(likedNewsRes.value) ?? nextLiked.length)
          : 0,
    });

    setPartialError(anyRejected);
    setLoading(false);
  });

  React.useEffect(() => {
    if (!profileId) {
      return;
    }
    const timeoutId = window.setTimeout(() => {
      void loadDashboard(profileId);
    }, 0);
    return () => window.clearTimeout(timeoutId);
  }, [profileId]);

  const commentedThreads = React.useMemo(
    () => extractCommentedThreads(activities),
    [activities],
  );
  const mergedItemAlerts = React.useMemo(
    () => mergeWatchedItemsWithAlerts(watchItems, priceAlerts),
    [watchItems, priceAlerts],
  );
  const mergedSiteAlerts = React.useMemo(
    () => mergeWatchedSitesWithAlerts(watchSites, siteAlerts),
    [watchSites, siteAlerts],
  );

  const safeCommentedPage = Math.min(
    commentedPage,
    Math.max(1, Math.ceil(commentedThreads.length / CONVERSATIONS_PAGE_SIZE)),
  );
  const visibleCommentedThreads = commentedThreads.slice(
    (safeCommentedPage - 1) * CONVERSATIONS_PAGE_SIZE,
    safeCommentedPage * CONVERSATIONS_PAGE_SIZE,
  );
  const safeItemAlertsPage = Math.min(
    itemAlertsPage,
    Math.max(1, Math.ceil(mergedItemAlerts.length / ITEM_ALERTS_PAGE_SIZE)),
  );
  const visibleItemAlerts = mergedItemAlerts.slice(
    (safeItemAlertsPage - 1) * ITEM_ALERTS_PAGE_SIZE,
    safeItemAlertsPage * ITEM_ALERTS_PAGE_SIZE,
  );
  const safeSiteAlertsPage = Math.min(
    siteAlertsPage,
    Math.max(1, Math.ceil(mergedSiteAlerts.length / SITE_ALERTS_PAGE_SIZE)),
  );
  const visibleSiteAlerts = mergedSiteAlerts.slice(
    (safeSiteAlertsPage - 1) * SITE_ALERTS_PAGE_SIZE,
    safeSiteAlertsPage * SITE_ALERTS_PAGE_SIZE,
  );
  const safeBrandWatchesPage = Math.min(
    brandWatchesPage,
    Math.max(1, Math.ceil(watchBrands.length / BRAND_WATCH_PAGE_SIZE)),
  );
  const visibleWatchBrands = watchBrands.slice(
    (safeBrandWatchesPage - 1) * BRAND_WATCH_PAGE_SIZE,
    safeBrandWatchesPage * BRAND_WATCH_PAGE_SIZE,
  );

  const enabledAlertsCount =
    priceAlerts.filter((row) => row.enabled).length +
    siteAlerts.filter((row) => row.enabled).length;
  const totalAlertsCount = priceAlerts.length + siteAlerts.length;
  const totalWatchedEntities = counts.items + counts.brands + counts.sites;

  const loadLikedNewsPage = React.useCallback(async (page: number) => {
    setLikedPage(page);
    setLikedLoading(true);
    try {
      const response = await fetchBackendWithAuth<CountResponse<EntityRecord[]>>(
        "/user-watch/liked-news",
        {
          method: "POST",
          body: JSON.stringify({
            offset: (page - 1) * CONVERSATIONS_PAGE_SIZE,
            num: CONVERSATIONS_PAGE_SIZE,
            orderField: "created_at",
            orderBy: "desc",
            getTotalCount: true,
          }),
        },
      );
      const nextLiked = unwrapBackendData(response) ?? [];
      setLikedNews(nextLiked);
      setCounts((current) => ({
        ...current,
        liked: readTotalCount(response) ?? current.liked,
      }));
    } catch (error) {
      console.error(error);
    } finally {
      setLikedLoading(false);
    }
  }, []);

  const refreshAlertsOnly = React.useCallback(async () => {
    try {
      const response = await fetchBackendWithAuth<{
        data?: PriceAlertRow[] | PriceAlertRow | null;
      }>("/user/pricing-notification/get", {
        method: "POST",
        body: JSON.stringify({}),
      });
      setPriceAlerts(toArray(unwrapBackendData(response)));
    } catch {
      // Keep existing alert state on background refresh failure.
    }
  }, []);

  const refreshSiteAlertsOnly = React.useCallback(async () => {
    try {
      const response = await fetchBackendWithAuth<{
        data?: SiteAlertRow[] | SiteAlertRow | null;
      }>("/user/site-notification/get", {
        method: "POST",
        body: JSON.stringify({}),
      });
      setSiteAlerts(toArray(unwrapBackendData(response)));
    } catch {
      // Keep existing site alert state on background refresh failure.
    }
  }, []);

  const openWatchItemDrawer = React.useCallback(
    (item: EntityRecord) => {
      setDrawerOverride({ base: initialWatchItemId, item });
    },
    [initialWatchItemId],
  );

  function handleCloseWatchDrawer() {
    setDrawerOverride({ base: initialWatchItemId, item: null });
    if (initialWatchItemId) {
      router.replace("/home", { scroll: false });
    }
    if (profileId) {
      void refreshAlertsOnly();
    }
  }

  async function handleUnlikeNews(id: string) {
    if (!id) return;
    try {
      await fetchBackendWithAuth(`/news/like/${encodeURIComponent(id)}`, {
        method: "PUT",
        body: JSON.stringify({ enabled: false }),
      });
      await auth.refreshProfile().catch(() => undefined);
      antdMessage.success(settingsMessages.watchList.uninterestSuccess);
      const nextTotal = Math.max(0, counts.liked - 1);
      const nextPage = Math.min(
        likedPage,
        Math.max(1, Math.ceil(nextTotal / CONVERSATIONS_PAGE_SIZE)),
      );
      setLikedNews((current) =>
        current.filter((item) => resolveEntityId(item, "") !== id),
      );
      setCounts((current) => ({ ...current, liked: nextTotal }));
      if (nextTotal > 0 && (likedPage > 1 || nextTotal >= CONVERSATIONS_PAGE_SIZE)) {
        void loadLikedNewsPage(nextPage);
      }
    } catch (error) {
      console.error(error);
      antdMessage.error(settingsMessages.watchList.uninterestError);
    }
  }

  const ruleLabels = {
    anyPriceChange: settingsMessages.watchList.anyPriceChange,
    discountLabel: watchlistMessages.discountLabel,
    priceLabel: watchlistMessages.priceLabel,
    vsLowest: watchlistMessages.vsLowest,
    vsLast: watchlistMessages.vsLast,
  };
  const freqLabels = {
    frequencyNow: settingsMessages.watchList.frequencyNow,
    frequencyDay: settingsMessages.watchList.frequencyDay,
    frequencyWeek: settingsMessages.watchList.frequencyWeek,
  };

  const greetingTitle = profileName
    ? formatMessage(memberMessages.welcomeNamed, { name: profileName })
    : memberMessages.welcomeFallback;

  return (
    <div className="space-y-8">
      <PageIntro
        eyebrow={memberMessages.eyebrow}
        title={greetingTitle}
        description={memberMessages.subtitle}
        actions={
          <>
            <AppButtonLink
              href="/entity-create/news"
              type="primary"
              size="large"
              icon={<PlusOutlined aria-hidden="true" className="text-xs" />}
            >
              {homeMessages.ctaPostDeal}
            </AppButtonLink>
            <AppButtonLink
              href="/news-list"
              size="large"
              icon={<ReadOutlined aria-hidden="true" className="text-xs" />}
            >
              {homeMessages.ctaBrowseDeals}
            </AppButtonLink>
            <AppButtonLink
              href="/user-panel"
              size="large"
              icon={<SettingOutlined aria-hidden="true" className="text-xs" />}
            >
              {memberMessages.ctaUserSettings}
            </AppButtonLink>
          </>
        }
        aside={
          <div className="w-full max-w-sm rounded-[var(--sm-radius-lg)] border border-[var(--sm-border)] bg-[var(--sm-surface)] p-4 shadow-xs">
            <p className="m-0 text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--sm-link)]">
              {memberMessages.publicCardEyebrow}
            </p>
            <h2 className="mt-1 mb-0 text-base font-bold text-[var(--sm-text)]">
              {memberMessages.publicCardTitle}
            </h2>
            <p className="mt-1.5 mb-0 text-xs leading-5 text-[var(--sm-text-secondary)]">
              {memberMessages.publicCardDescription}
            </p>
            <div className="mt-3.5">
              <Button
                type="default"
                icon={<CompassOutlined aria-hidden="true" />}
                onClick={onOpenPublicOverview}
                className="!rounded-[var(--sm-radius-md)] !font-semibold"
              >
                {memberMessages.publicCardCta}
              </Button>
            </div>
          </div>
        }
      />

      {partialError ? (
        <div
          role="status"
          className="rounded-[var(--sm-radius-md)] border border-[var(--sm-border-strong)] bg-[var(--sm-surface-subtle)] px-4 py-2.5 text-xs font-medium text-[var(--sm-text-secondary)]"
        >
          {memberMessages.loadError}
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MemberKpiTile
          label={memberMessages.kpi.priceAlerts}
          value={enabledAlertsCount.toLocaleString()}
          detail={formatMessage(memberMessages.kpi.priceAlertsDetail, {
            enabled: enabledAlertsCount,
            total: totalAlertsCount,
          })}
          href="#price-watch"
          icon={<BellOutlined aria-hidden="true" className="text-xs" />}
          accentClass="bg-[var(--sm-surface-tint)] text-[var(--sm-link)]"
        />
        <MemberKpiTile
          label={memberMessages.kpi.watchedEntities}
          value={totalWatchedEntities.toLocaleString()}
          detail={formatMessage(memberMessages.kpi.watchedEntitiesDetail, {
            items: counts.items,
            brands: counts.brands,
            sites: counts.sites,
          })}
          href="#watchlists"
          icon={<StarOutlined aria-hidden="true" className="text-xs" />}
          accentClass="bg-amber-500/12 text-amber-600 dark:text-amber-400"
        />
        <MemberKpiTile
          label={memberMessages.kpi.engaged}
          value={(commentedThreads.length + counts.liked).toLocaleString()}
          detail={formatMessage(memberMessages.kpi.engagedDetail, {
            commented: commentedThreads.length,
            liked: counts.liked,
          })}
          href="#conversations"
          icon={<MessageOutlined aria-hidden="true" className="text-xs" />}
          accentClass="bg-sky-500/12 text-sky-600 dark:text-sky-400"
        />
        <MemberKpiTile
          label={memberMessages.kpi.recentActivity}
          value={activities.length.toLocaleString()}
          detail={memberMessages.kpi.recentActivityDetail}
          href="#activity-history"
          icon={<HistoryOutlined aria-hidden="true" className="text-xs" />}
          accentClass="bg-emerald-500/12 text-emerald-600 dark:text-emerald-400"
        />
      </div>

      {/* Section 1: Unified Watchlists & Active Alerts */}
      <section
        id="price-watch"
        className="scroll-mt-24 rounded-[var(--sm-radius-lg)] border border-[var(--sm-border)] bg-[var(--sm-surface)] p-5 shadow-[var(--sm-shadow-card)] sm:p-6"
      >
        <span id="watchlists" aria-hidden="true" className="block scroll-mt-24" />
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--sm-border-subtle)] pb-4">
          <div>
            <p className="m-0 text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--sm-link)]">
              {memberMessages.priceWatch.eyebrow}
            </p>
            <h2 className="mt-1 mb-0 text-xl font-bold tracking-tight text-[var(--sm-text)]">
              {memberMessages.priceWatch.title}
            </h2>
            <p className="mt-1 mb-0 text-sm text-[var(--sm-text-secondary)]">
              {memberMessages.priceWatch.description}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/bookmarks"
              className="inline-flex items-center gap-1 rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] px-3 py-1.5 text-xs font-semibold text-[var(--sm-link)] no-underline transition hover:border-[var(--sm-border-strong)] hover:bg-[var(--sm-surface-tint)]"
            >
              {memberMessages.priceWatch.manageAllLink} →
            </Link>
          </div>
        </div>

        {loading ? (
          <div className="mt-5">
            <Skeleton active paragraph={{ rows: 4 }} />
          </div>
        ) : (
          <div className="mt-5 grid gap-5 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
            <div className="min-w-0">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h3 className="m-0 text-xs font-bold uppercase tracking-[0.14em] text-[var(--sm-text-muted)]">
                  {memberMessages.priceWatch.itemAlertsTitle} ({mergedItemAlerts.length})
                </h3>
                <Link
                  href="/bookmarks?tab=item"
                  className="text-xs font-semibold text-[var(--sm-link)] no-underline transition hover:underline"
                >
                  {memberMessages.priceWatch.chartsLink} →
                </Link>
              </div>
              {mergedItemAlerts.length === 0 ? (
                <div className="flex min-h-[160px] flex-col items-center justify-center rounded-[var(--sm-radius-md)] border border-dashed border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] p-5">
                  <AppEmpty description={memberMessages.priceWatch.emptyItemAlerts}>
                    <AppButtonLink href="/item-list" size="small">
                      {memberMessages.priceWatch.browseItemsCta}
                    </AppButtonLink>
                  </AppEmpty>
                </div>
              ) : (
                <>
                  <ul className="m-0 list-none space-y-2.5 p-0">
                    {visibleItemAlerts.map((entry) => {
                      const { itemId, itemName, itemImage, alert } = entry;
                      const detailText = alert
                        ? `${formatPriceAlertRule(alert, ruleLabels)} · ${formatAlertFrequency(alert.frequency, freqLabels)}`
                        : memberMessages.priceWatch.noAlertSet;
                      const tag = resolveAlertStatusTag(alert, {
                        alertsOn: watchlistMessages.alertsOn,
                        alertsOff: watchlistMessages.alertsOff,
                        noAlertBadge: memberMessages.priceWatch.noAlertBadge,
                      });

                      return (
                        <li
                          key={entry.key}
                          className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] px-3.5 py-2.5 transition hover:border-[var(--sm-border-strong)]"
                        >
                          <div className="flex min-w-0 flex-1 items-center gap-3">
                            <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-[var(--sm-radius-sm)] border border-[var(--sm-border)] bg-[var(--sm-surface)] p-1">
                              <EntityImage
                                src={itemImage}
                                alt={itemName}
                                width={44}
                                height={44}
                                className="h-full w-full object-contain"
                                unoptimized
                                fallback={
                                  <ShoppingOutlined
                                    aria-hidden="true"
                                    className="text-base text-[var(--sm-text-muted)]"
                                  />
                                }
                              />
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                {itemId ? (
                                  <Link
                                    href={`/item-detail/${encodeURIComponent(itemId)}`}
                                    className="truncate text-sm font-semibold text-[var(--sm-text)] no-underline transition hover:text-[var(--sm-link)]"
                                  >
                                    {itemName}
                                  </Link>
                                ) : (
                                  <span className="truncate text-sm font-semibold text-[var(--sm-text)]">
                                    {itemName}
                                  </span>
                                )}
                                <AlertStatusPill
                                  active={tag.active}
                                  label={tag.label}
                                  size="sm"
                                />
                              </div>
                              <p className="sm-numeral mt-1 mb-0 truncate text-xs text-[var(--sm-text-secondary)]">
                                {detailText}
                              </p>
                            </div>
                          </div>
                          {itemId ? (
                            <Button
                              size="small"
                              onClick={() =>
                                openWatchItemDrawer({
                                  pkey: itemId,
                                  name: itemName,
                                })
                              }
                            >
                              {alert
                                ? memberMessages.priceWatch.manageAlert
                                : memberMessages.priceWatch.setAlert}
                            </Button>
                          ) : null}
                        </li>
                      );
                    })}
                  </ul>
                  {renderInlinePagination(
                    safeItemAlertsPage,
                    mergedItemAlerts.length,
                    ITEM_ALERTS_PAGE_SIZE,
                    setItemAlertsPage,
                  )}
                </>
              )}
            </div>

            <div className="min-w-0 space-y-5">
              <div>
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <h3 className="m-0 text-xs font-bold uppercase tracking-[0.14em] text-[var(--sm-text-muted)]">
                    {memberMessages.priceWatch.siteAlertsTitle} ({mergedSiteAlerts.length})
                  </h3>
                  <Link
                    href="/bookmarks?tab=site"
                    className="text-xs font-semibold text-[var(--sm-link)] no-underline transition hover:underline"
                  >
                    {memberMessages.priceWatch.siteAlertsLink} →
                  </Link>
                </div>
                {mergedSiteAlerts.length === 0 ? (
                  <div className="flex min-h-[120px] flex-col items-center justify-center rounded-[var(--sm-radius-md)] border border-dashed border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] p-4">
                    <AppEmpty compact description={memberMessages.priceWatch.emptySiteAlerts}>
                      <AppButtonLink href="/site-list" size="small">
                        {memberMessages.priceWatch.browseSitesCta}
                      </AppButtonLink>
                    </AppEmpty>
                  </div>
                ) : (
                  <>
                    <ul className="m-0 grid list-none grid-cols-3 gap-2 p-0 sm:grid-cols-5">
                      {visibleSiteAlerts.map((entry) => {
                        const { siteId, siteName, siteImage, alert } = entry;
                        const tag = resolveAlertStatusTag(alert, {
                          alertsOn: watchlistMessages.alertsOn,
                          alertsOff: watchlistMessages.alertsOff,
                          noAlertBadge: memberMessages.priceWatch.noAlertBadge,
                        });

                        return (
                          <li key={entry.key} className="min-w-0">
                            <button
                              type="button"
                              disabled={!siteId}
                              onClick={() => {
                                if (siteId) {
                                  setSelectedSite({ siteId, siteName, siteImage });
                                }
                              }}
                              className="group flex h-full w-full min-w-0 cursor-pointer flex-col items-center gap-1.5 rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] p-2 text-center transition hover:-translate-y-0.5 hover:border-[var(--sm-border-strong)] hover:bg-[var(--sm-surface)] hover:shadow-[var(--sm-shadow-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sm-brand-500)] disabled:cursor-default"
                            >
                              <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-[var(--sm-radius-sm)] border border-[var(--sm-border)] bg-[var(--sm-surface)] p-1">
                                <EntityImage
                                  src={siteImage}
                                  alt={siteName}
                                  width={40}
                                  height={40}
                                  className="h-full w-full object-contain"
                                  unoptimized
                                  fallback={
                                    <ShopOutlined
                                      aria-hidden="true"
                                      className="text-sm text-[var(--sm-text-muted)]"
                                    />
                                  }
                                />
                              </div>
                              <span
                                title={siteName}
                                className="block w-full truncate text-[11px] font-semibold leading-4 text-[var(--sm-text)] transition group-hover:text-[var(--sm-link)]"
                              >
                                {siteName}
                              </span>
                              <AlertStatusPill
                                active={tag.active}
                                label={tag.label}
                                size="xs"
                              />
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                    {renderInlinePagination(
                      safeSiteAlertsPage,
                      mergedSiteAlerts.length,
                      SITE_ALERTS_PAGE_SIZE,
                      setSiteAlertsPage,
                    )}
                  </>
                )}
              </div>

              <div className="border-t border-[var(--sm-border-subtle)] pt-4">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <h3 className="m-0 text-xs font-bold uppercase tracking-[0.14em] text-[var(--sm-text-muted)]">
                    {memberMessages.priceWatch.brandWatchesTitle} ({watchBrands.length})
                  </h3>
                  <Link
                    href="/bookmarks?tab=brand"
                    className="text-xs font-semibold text-[var(--sm-link)] no-underline transition hover:underline"
                  >
                    {memberMessages.priceWatch.brandBookmarksLink} →
                  </Link>
                </div>
                {watchBrands.length === 0 ? (
                  <div className="flex min-h-[120px] flex-col items-center justify-center rounded-[var(--sm-radius-md)] border border-dashed border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] p-4">
                    <AppEmpty compact description={memberMessages.priceWatch.emptyBrandWatches}>
                      <AppButtonLink href="/brand-list" size="small">
                        {memberMessages.priceWatch.browseBrandsCta}
                      </AppButtonLink>
                    </AppEmpty>
                  </div>
                ) : (
                  <>
                    <ul className="m-0 grid list-none grid-cols-3 gap-2 p-0 sm:grid-cols-5">
                      {visibleWatchBrands.map((brand, idx) => {
                        const brandId = resolveEntityId(brand, "");
                        const brandName = resolveEntityTitle(
                          brand,
                          `${memberMessages.conversations.entityTypes.brand} ${idx + 1}`,
                        );
                        const brandImage = resolveEntityImage(brand);

                        const brandCardBody = (
                          <>
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-[var(--sm-radius-sm)] border border-[var(--sm-border)] bg-[var(--sm-surface)] p-1">
                              <EntityImage
                                src={brandImage}
                                alt={brandName}
                                width={40}
                                height={40}
                                className="h-full w-full object-contain"
                                unoptimized
                                fallback={
                                  <StarOutlined
                                    aria-hidden="true"
                                    className="text-sm text-[var(--sm-text-muted)]"
                                  />
                                }
                              />
                            </div>
                            <span
                              title={brandName}
                              className="block w-full truncate text-[11px] font-semibold leading-4 text-[var(--sm-text)] transition group-hover:text-[var(--sm-link)]"
                            >
                              {brandName}
                            </span>
                          </>
                        );

                        return (
                          <li key={brandId || `brand-${idx}`} className="min-w-0">
                            {brandId ? (
                              <Link
                                href={`/brand-detail/${encodeURIComponent(brandId)}`}
                                className="group flex h-full min-w-0 flex-col items-center gap-1.5 rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] p-2 text-center no-underline transition hover:-translate-y-0.5 hover:border-[var(--sm-border-strong)] hover:bg-[var(--sm-surface)] hover:shadow-[var(--sm-shadow-hover)]"
                              >
                                {brandCardBody}
                              </Link>
                            ) : (
                              <div className="flex h-full min-w-0 flex-col items-center gap-1.5 rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] p-2 text-center">
                                {brandCardBody}
                              </div>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                    {renderInlinePagination(
                      safeBrandWatchesPage,
                      watchBrands.length,
                      BRAND_WATCH_PAGE_SIZE,
                      setBrandWatchesPage,
                    )}
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Section 2: Commented Threads & Liked Deals */}
      <section
        id="conversations"
        className="scroll-mt-24 rounded-[var(--sm-radius-lg)] border border-[var(--sm-border)] bg-[var(--sm-surface)] p-5 shadow-[var(--sm-shadow-card)] sm:p-6"
      >
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--sm-border-subtle)] pb-4">
          <div>
            <p className="m-0 text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--sm-link)]">
              {memberMessages.conversations.eyebrow}
            </p>
            <h2 className="mt-1 mb-0 text-xl font-bold tracking-tight text-[var(--sm-text)]">
              {memberMessages.conversations.title}
            </h2>
            <p className="mt-1 mb-0 text-sm text-[var(--sm-text-secondary)]">
              {memberMessages.conversations.description}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <SingleRowToggle<ConversationSubTab>
              label={memberMessages.conversations.title}
              value={conversationTab}
              onChange={setConversationTab}
              options={[
                {
                  key: "commented",
                  label: memberMessages.conversations.tabCommented,
                  count: commentedThreads.length,
                },
                {
                  key: "liked",
                  label: memberMessages.conversations.tabLiked,
                  count: counts.liked,
                },
              ]}
            />
            <ViewModeToggle
              label={`${memberMessages.conversations.title} ${filterSortMessages.view}`}
              value={conversationsView}
              onChange={setConversationsView}
              gridLabel={filterSortMessages.grid}
              listLabel={filterSortMessages.list}
            />
          </div>
        </div>

        <div className="mt-5">
          {loading ? (
            <Skeleton active paragraph={{ rows: 4 }} />
          ) : conversationTab === "commented" ? (
            commentedThreads.length === 0 ? (
              <div className="flex min-h-[200px] items-center justify-center rounded-[var(--sm-radius-md)] border border-dashed border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] p-6">
                <AppEmpty description={memberMessages.conversations.emptyCommented}>
                  <AppButtonLink href="/news-list" size="small">
                    {memberMessages.conversations.browseNewsCta}
                  </AppButtonLink>
                </AppEmpty>
              </div>
            ) : conversationsView === "list" ? (
              <>
                <ul className="m-0 list-none divide-y divide-[var(--sm-border-subtle)] overflow-hidden rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] p-0">
                  {visibleCommentedThreads.map((thread) => {
                    const formattedTime = formatDateTime(thread.timestamp, locale);
                    return (
                      <li key={thread.key}>
                        <Link
                          href={thread.href}
                          className="group flex flex-wrap items-center justify-between gap-3 px-4 py-3 no-underline transition hover:bg-[var(--sm-surface)]"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <Tag
                                color={getCommentKindTagColor(thread.kind)}
                                className="!m-0 shrink-0"
                              >
                                {memberMessages.conversations.entityTypes[thread.kind]}
                              </Tag>
                              <span className="truncate text-sm font-semibold text-[var(--sm-text)] transition group-hover:text-[var(--sm-link)]">
                                {thread.title}
                              </span>
                              {thread.commentCount > 1 ? (
                                <span className="sm-numeral shrink-0 text-[11px] font-semibold text-[var(--sm-text-muted)]">
                                  {formatMessage(memberMessages.conversations.commentCount, {
                                    count: thread.commentCount,
                                  })}
                                </span>
                              ) : null}
                            </div>
                            {thread.latestComment ? (
                              <p className="mt-1 mb-0 truncate text-xs text-[var(--sm-text-secondary)]">
                                “{thread.latestComment}”
                              </p>
                            ) : null}
                          </div>
                          {formattedTime ? (
                            <span className="sm-numeral shrink-0 text-[11px] text-[var(--sm-text-muted)]">
                              {formattedTime}
                            </span>
                          ) : null}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
                {renderInlinePagination(
                  safeCommentedPage,
                  commentedThreads.length,
                  CONVERSATIONS_PAGE_SIZE,
                  setCommentedPage,
                )}
              </>
            ) : (
              <>
                <ul className="m-0 grid list-none gap-3 p-0 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {visibleCommentedThreads.map((thread) => {
                    const formattedTime = formatDateTime(thread.timestamp, locale);
                    return (
                      <li key={thread.key}>
                        <Link
                          href={thread.href}
                          className="group flex h-full flex-col justify-between rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] p-3.5 no-underline transition hover:-translate-y-0.5 hover:border-[var(--sm-border-strong)] hover:bg-[var(--sm-surface)] hover:shadow-[var(--sm-shadow-hover)]"
                        >
                          <div>
                            <div className="flex flex-wrap items-center gap-1.5">
                              <Tag
                                color={getCommentKindTagColor(thread.kind)}
                                className="!m-0"
                              >
                                {memberMessages.conversations.entityTypes[thread.kind]}
                              </Tag>
                              {thread.commentCount > 1 ? (
                                <span className="sm-numeral text-[11px] font-semibold text-[var(--sm-text-muted)]">
                                  {formatMessage(memberMessages.conversations.commentCount, {
                                    count: thread.commentCount,
                                  })}
                                </span>
                              ) : null}
                            </div>
                            <h3 className="mt-2 mb-0 line-clamp-2 text-xs font-semibold leading-4 text-[var(--sm-text)] transition group-hover:text-[var(--sm-link)]">
                              {thread.title}
                            </h3>
                            {thread.latestComment ? (
                              <p className="mt-1.5 mb-0 line-clamp-2 text-xs leading-4 text-[var(--sm-text-secondary)]">
                                “{thread.latestComment}”
                              </p>
                            ) : null}
                          </div>
                          {formattedTime ? (
                            <p className="sm-numeral mt-2.5 mb-0 text-[10px] text-[var(--sm-text-muted)]">
                              {formattedTime}
                            </p>
                          ) : null}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
                {renderInlinePagination(
                  safeCommentedPage,
                  commentedThreads.length,
                  CONVERSATIONS_PAGE_SIZE,
                  setCommentedPage,
                )}
              </>
            )
          ) : likedLoading ? (
            <Skeleton active paragraph={{ rows: 4 }} />
          ) : (
            <>
              <SettingsEntityListPanel
                kind="news"
                items={likedNews}
                locale={locale}
                settingsMessages={settingsMessages}
                formatDate={formatDateTime}
                layout={conversationsView}
                onUnlike={(id) => void handleUnlikeNews(id)}
              />
              {renderInlinePagination(
                likedPage,
                counts.liked,
                CONVERSATIONS_PAGE_SIZE,
                (page) => void loadLikedNewsPage(page),
              )}
            </>
          )}
        </div>
      </section>

      {/* Section 3: Cached US Breaking & Local News Feed */}
      <MemberHomeNewsFeed
        locale={locale}
        zipcode={
          typeof auth.profile?.zipcode === "string"
            ? auth.profile.zipcode.trim()
            : null
        }
      />

      {/* Section 4: Activity History */}
      <section
        id="activity-history"
        className="scroll-mt-24 rounded-[var(--sm-radius-lg)] border border-[var(--sm-border)] bg-[var(--sm-surface)] p-5 shadow-[var(--sm-shadow-card)] sm:p-6"
      >
        <div className="border-b border-[var(--sm-border-subtle)] pb-4">
          <p className="m-0 text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--sm-link)]">
            {memberMessages.history.eyebrow}
          </p>
          <h2 className="mt-1 mb-0 text-xl font-bold tracking-tight text-[var(--sm-text)]">
            {memberMessages.history.title}
          </h2>
          <p className="mt-1 mb-0 text-sm text-[var(--sm-text-secondary)]">
            {memberMessages.history.description}
          </p>
        </div>

        <div className="mt-5">
          <SettingsStatsPanel
            activities={activities}
            locale={locale}
            loading={loading}
            settingsMessages={settingsMessages}
            formatDate={formatDateTime}
          />
        </div>
      </section>

      <WatchItemManagementDrawer
        open={Boolean(drawerItem)}
        item={drawerItem}
        locale={locale}
        onClose={handleCloseWatchDrawer}
        onUnwatched={() => {
          handleCloseWatchDrawer();
          if (profileId) {
            void loadDashboard(profileId);
          }
        }}
      />

      <WatchSiteManagementDrawer
        open={Boolean(selectedSite)}
        site={selectedSite}
        locale={locale}
        onClose={() => setSelectedSite(null)}
        onAlertSaved={refreshSiteAlertsOnly}
        onRemoved={() => {
          setSelectedSite(null);
          if (profileId) {
            void loadDashboard(profileId);
          }
        }}
      />
    </div>
  );
}
