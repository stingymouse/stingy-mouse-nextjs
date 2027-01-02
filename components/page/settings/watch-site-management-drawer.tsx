"use client";

import { ShopOutlined } from "@ant-design/icons";
import { App as AntdApp, Button, Drawer, Skeleton } from "antd";
import Link from "next/link";
import React from "react";

import { AppButtonLink } from "@/components/page/shared/app-button-link";
import { formatPrice, readNumber } from "@/components/page/shared/entity-detail-format";
import { EntityImage } from "@/components/page/shared/entity-image";
import { SiteNotificationPanel } from "@/components/page/shared/site-notification-panel";
import { useAuth } from "@/components/providers/auth-provider";
import { getCommonMessages } from "@/i18n/get-common-messages";
import { getEntityDetailMessages } from "@/i18n/get-entity-detail-messages";
import type { SupportedLocale } from "@/i18n/locale";
import {
  fetchBackendWithAuth,
  getBackendErrorMessage,
  unwrapBackendData,
} from "@/lib/auth-backend-client";
import {
  type EntityRecord,
  resolveEntityId,
  resolveEntityTitle,
} from "@/lib/stingy-mouse-api";

export type WatchSiteDrawerTarget = {
  siteId: string;
  siteName: string;
  siteImage: string | null;
};

type WatchSiteManagementDrawerProps = {
  open: boolean;
  site: WatchSiteDrawerTarget | null;
  locale: SupportedLocale;
  onClose: () => void;
  onAlertSaved?: () => void | Promise<void>;
  onRemoved?: () => void;
};

function WatchSiteManagementBody({
  site,
  locale,
  onAlertSaved,
  onRemoved,
}: {
  site: WatchSiteDrawerTarget;
  locale: SupportedLocale;
  onAlertSaved?: () => void | Promise<void>;
  onRemoved?: () => void;
}) {
  const auth = useAuth();
  const { message } = AntdApp.useApp();
  const commonMessages = getCommonMessages(locale);
  const settingsMessages = commonMessages.settings;
  const siteWatchMessages = commonMessages.siteWatch;
  const removeBookmarkLabel =
    getEntityDetailMessages(locale).socialActions.tooltipBookmark(true);

  const [recentNews, setRecentNews] = React.useState<EntityRecord[]>([]);
  const [loadingNews, setLoadingNews] = React.useState(true);
  const [removing, setRemoving] = React.useState(false);

  const loadSeqRef = React.useRef(0);

  const loadRecentNews = React.useEffectEvent(async (targetSiteId: string) => {
    const requestId = ++loadSeqRef.current;
    setLoadingNews(true);
    try {
      const response = await fetchBackendWithAuth<{ data?: EntityRecord[] }>(
        `/site/recent-news/${encodeURIComponent(targetSiteId)}`,
      );
      if (requestId !== loadSeqRef.current) {
        return;
      }
      const rows = unwrapBackendData(response);
      setRecentNews(Array.isArray(rows) ? rows.slice(0, 5) : []);
    } catch {
      if (requestId !== loadSeqRef.current) {
        return;
      }
      setRecentNews([]);
    } finally {
      if (requestId === loadSeqRef.current) {
        setLoadingNews(false);
      }
    }
  });

  React.useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      void loadRecentNews(site.siteId);
    }, 0);
    return () => {
      loadSeqRef.current += 1;
      window.clearTimeout(timeoutId);
    };
  }, [site.siteId]);

  async function handleRemoveBookmark() {
    setRemoving(true);
    try {
      await fetchBackendWithAuth("/user-watch/watch", {
        method: "PUT",
        body: JSON.stringify({
          id: site.siteId,
          type: "site",
          enabled: false,
        }),
      });
      await auth.refreshProfile().catch(() => undefined);
      message.success(settingsMessages.watchList.unwatchSuccess);
      onRemoved?.();
    } catch (error) {
      console.error(error);
      message.error(
        getBackendErrorMessage(error, settingsMessages.watchList.unwatchError),
      );
      setRemoving(false);
    }
  }

  return (
    <div className="@container space-y-4">
      <div className="rounded-[var(--sm-radius-lg)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] p-4">
        <div className="flex flex-col gap-4 @[24rem]:flex-row @[24rem]:items-center">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface)] p-2">
            <EntityImage
              src={site.siteImage}
              alt={site.siteName}
              width={64}
              height={64}
              className="h-full w-full object-contain"
              unoptimized
              fallback={
                <ShopOutlined
                  aria-hidden="true"
                  className="text-xl text-[var(--sm-text-muted)]"
                />
              }
            />
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="m-0 text-lg leading-snug font-bold wrap-anywhere text-[var(--sm-text)]">
              {site.siteName}
            </h3>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <AppButtonLink href={`/site-detail/${encodeURIComponent(site.siteId)}`}>
                {settingsMessages.siteCta}
              </AppButtonLink>
              <Button
                danger
                loading={removing}
                onClick={() => void handleRemoveBookmark()}
                className="!rounded-[var(--sm-radius-md)] !bg-transparent !px-3.5 !font-semibold"
              >
                {removeBookmarkLabel}
              </Button>
            </div>
          </div>
        </div>
      </div>

      <div className="rounded-[var(--sm-radius-lg)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] p-4">
        <SiteNotificationPanel
          siteId={site.siteId}
          messages={siteWatchMessages}
          onSaved={onAlertSaved}
        />
      </div>

      <div className="rounded-[var(--sm-radius-lg)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] p-4">
        <h4 className="mb-3 text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--sm-text-muted)]">
          {siteWatchMessages.newsHeading}
        </h4>
        {loadingNews ? (
          <Skeleton active paragraph={{ rows: 3 }} />
        ) : recentNews.length === 0 ? (
          <p className="m-0 text-sm text-[var(--sm-text-muted)]">
            {siteWatchMessages.noNews}
          </p>
        ) : (
          <ul className="m-0 list-none space-y-2 p-0">
            {recentNews.map((news, index) => {
              const newsId = resolveEntityId(news, "");
              const title = resolveEntityTitle(
                news,
                `${siteWatchMessages.colDeal} ${index + 1}`,
              );
              const price = readNumber(news.price);

              return (
                <li
                  key={newsId || `site-news-${index}`}
                  className="flex items-center justify-between gap-3 rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface)] px-3 py-2 text-sm"
                >
                  {newsId ? (
                    <Link
                      href={`/news-detail/${encodeURIComponent(newsId)}`}
                      className="min-w-0 flex-1 truncate font-medium text-[var(--sm-text)] no-underline hover:text-[var(--sm-link)]"
                    >
                      {title}
                    </Link>
                  ) : (
                    <span className="min-w-0 flex-1 truncate font-medium text-[var(--sm-text)]">
                      {title}
                    </span>
                  )}
                  {price !== null ? (
                    <span className="sm-numeral shrink-0 text-xs font-bold text-[var(--sm-link)]">
                      {formatPrice(price) ?? `$${price}`}
                    </span>
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}

export function WatchSiteManagementDrawer({
  open,
  site,
  locale,
  onClose,
  onAlertSaved,
  onRemoved,
}: WatchSiteManagementDrawerProps) {
  const settingsMessages = getCommonMessages(locale).settings;

  return (
    <Drawer
      open={open && Boolean(site)}
      placement="right"
      destroyOnHidden
      onClose={onClose}
      size={640}
      title={settingsMessages.watchTabs.site}
    >
      {site ? (
        <WatchSiteManagementBody
          key={site.siteId}
          site={site}
          locale={locale}
          onAlertSaved={onAlertSaved}
          onRemoved={onRemoved}
        />
      ) : null}
    </Drawer>
  );
}
