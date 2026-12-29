"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  App as AntdApp,
  Button,
  Skeleton,
} from "antd";
import React from "react";

import { formatPrice, readNumber } from "@/components/page/shared/entity-detail-format";
import { AppButtonLink } from "@/components/page/shared/app-button-link";
import { EntityImage } from "@/components/page/shared/entity-image";
import { PriceNotificationPanel } from "@/components/page/shared/price-notification-panel";
import { useAuth } from "@/components/providers/auth-provider";
import { getCommonMessages } from "@/i18n/get-common-messages";
import type { SupportedLocale } from "@/i18n/locale";
import {
  fetchBackendWithAuth,
  getBackendErrorMessage,
  unwrapBackendData,
} from "@/lib/auth-backend-client";
import { asRecord } from "@/lib/entity-management";
import {
  EntityRecord,
  resolveEntityDate,
  resolveEntityId,
  resolveEntityImage,
  resolveEntityTitle,
} from "@/lib/stingy-mouse-api";

type WatchItemManagementPanelProps = {
  item: EntityRecord;
  itemId: string;
  locale: SupportedLocale;
  settingsMessages: ReturnType<typeof getCommonMessages>["settings"];
  embeddedInDrawer?: boolean;
  onUnwatched?: () => void;
  formatDate: (
    value: unknown,
    locale: SupportedLocale,
    options?: Intl.DateTimeFormatOptions,
  ) => string | null;
};

function readTrimmedString(record: EntityRecord | null, key: string) {
  const value = record?.[key];
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function resolveLatestNews(overview: EntityRecord | null) {
  const news = overview?.News;
  if (!Array.isArray(news) || news.length === 0) {
    return null;
  }

  return asRecord(news[0]);
}

function readLatestNewsTotal(news: EntityRecord | null) {
  if (!news) {
    return null;
  }

  const price = readNumber(news.price) ?? 0;
  const shipping = readNumber(news.shipping) ?? 0;
  const incentive = readNumber(news.incentive_amount) ?? 0;
  return price + shipping - incentive;
}

export function WatchItemManagementPanel({
  item,
  itemId,
  locale,
  settingsMessages,
  embeddedInDrawer = false,
  onUnwatched,
  formatDate,
}: WatchItemManagementPanelProps) {
  const router = useRouter();
  const auth = useAuth();
  const { message } = AntdApp.useApp();
  const watchListMessages = settingsMessages.watchList;
  const [overview, setOverview] = React.useState<EntityRecord | null>(null);
  const [overviewLoading, setOverviewLoading] = React.useState(false);
  const [removingWatch, setRemovingWatch] = React.useState(false);

  const overviewSeqRef = React.useRef(0);

  const loadOverview = React.useEffectEvent(async () => {
    const requestId = ++overviewSeqRef.current;
    setOverviewLoading(true);
    try {
      const response = await fetchBackendWithAuth<{ data?: EntityRecord }>(
        `/item/overview/${encodeURIComponent(itemId)}`,
      );
      if (requestId !== overviewSeqRef.current) {
        return;
      }
      setOverview(unwrapBackendData(response));
    } catch (error) {
      if (requestId !== overviewSeqRef.current) {
        return;
      }
      console.error(error);
      message.error(watchListMessages.overviewLoadError);
      setOverview(null);
    } finally {
      if (requestId === overviewSeqRef.current) {
        setOverviewLoading(false);
      }
    }
  });

  React.useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      void loadOverview();
    }, 0);

    return () => {
      overviewSeqRef.current += 1;
      window.clearTimeout(timeoutId);
    };
  }, [itemId]);

  const selectedItem = { ...item, ...overview };
  const itemImage = resolveEntityImage(selectedItem);
  const itemTitle = resolveEntityTitle(selectedItem, settingsMessages.watchList.watched);
  const itemDate = formatDate(resolveEntityDate(selectedItem), locale);
  const latestNews = resolveLatestNews(overview);
  const latestNewsSite = asRecord(latestNews?.Site);
  const overviewBrand = asRecord(overview?.Brand);
  const overviewFamily = asRecord(overview?.Item_family);
  const latestNewsTotal = readLatestNewsTotal(latestNews);

  async function handleUnwatch() {
    setRemovingWatch(true);
    try {
      await fetchBackendWithAuth("/user-watch/watch", {
        method: "PUT",
        body: JSON.stringify({
          id: itemId,
          type: "item",
          enabled: false,
        }),
      });
      await auth.refreshProfile().catch(() => undefined);
      message.success(watchListMessages.unwatchSuccess);
      if (onUnwatched) onUnwatched();
      else router.replace("/home?section=watchlists&tab=item#watchlists");
    } catch (error) {
      console.error(error);
      message.error(getBackendErrorMessage(error, watchListMessages.unwatchError));
      setRemovingWatch(false);
    }
  }

  return (
    <div
      className={[
        "@container",
        embeddedInDrawer
          ? "space-y-4"
          : "sm-card p-5",
      ].join(" ")}
    >
      <div className="rounded-[var(--sm-radius-lg)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] p-4">
        <div className="flex flex-col gap-4 @[24rem]:flex-row @[24rem]:items-center">
          <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface)]">
            <EntityImage
              src={itemImage}
              alt={itemTitle}
              width={80}
              height={80}
              className="h-full w-full object-cover"
              unoptimized
              fallback={
                <span className="px-2 text-center text-[11px] font-medium uppercase tracking-[0.14em] text-[var(--sm-text-muted)]">
                  {watchListMessages.noImage}
                </span>
              }
            />
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="text-lg leading-snug font-bold wrap-anywhere text-[var(--sm-text)]">
              {itemTitle}
            </h3>
            {itemDate ? (
              <p className="sm-numeral mt-1 text-xs text-[var(--sm-text-muted)]">{itemDate}</p>
            ) : null}
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <AppButtonLink href={`/item-detail/${encodeURIComponent(itemId)}`}>
                {settingsMessages.itemCta}
              </AppButtonLink>
              <Button
                danger
                loading={removingWatch}
                onClick={() => void handleUnwatch()}
                className="!rounded-[var(--sm-radius-md)] !bg-transparent !px-3.5 !font-semibold"
              >
                {watchListMessages.unwatch}
              </Button>
            </div>
          </div>
        </div>
      </div>

      <div className={embeddedInDrawer ? "space-y-4" : "mt-5 space-y-5"}>
        <div className="rounded-[var(--sm-radius-lg)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] p-4">
          {overviewLoading ? (
            <Skeleton active paragraph={{ rows: 5 }} />
          ) : (
            <div className="grid gap-3.5 @[28rem]:grid-cols-2">
              <div className="min-w-0 rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface)] p-4">
                <h4 className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--sm-text-muted)]">
                  {watchListMessages.lastPriceUpdate}
                </h4>
                {latestNews ? (
                  <div className="mt-3 space-y-2 text-sm text-[var(--sm-text-secondary)]">
                    {latestNewsTotal !== null ? (
                      <p className="sm-numeral text-xl font-bold text-[var(--sm-link)]">
                        {formatPrice(latestNewsTotal) ?? latestNewsTotal.toString()}
                      </p>
                    ) : null}
                    {latestNewsSite ? (
                      <p className="wrap-anywhere">
                        <span className="font-semibold text-[var(--sm-text)]">
                          {watchListMessages.from}:{" "}
                        </span>
                        <Link
                          href={`/site-detail/${encodeURIComponent(resolveEntityId(latestNewsSite, ""))}`}
                          className="font-semibold text-[var(--sm-link)] hover:underline"
                        >
                          {resolveEntityTitle(latestNewsSite, watchListMessages.from)}
                        </Link>
                      </p>
                    ) : null}
                    <p className="sm-numeral wrap-anywhere">
                      <span className="font-semibold text-[var(--sm-text)]">
                        {watchListMessages.posted}:{" "}
                      </span>
                      {formatDate(readTrimmedString(latestNews, "created_at"), locale) ??
                        settingsMessages.unknownDate}
                    </p>
                  </div>
                ) : (
                  <p className="mt-3 text-sm text-[var(--sm-text-muted)]">
                    {watchListMessages.overviewEmpty}
                  </p>
                )}
              </div>

              <div className="min-w-0 rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface)] p-4 text-sm text-[var(--sm-text-secondary)]">
                <h4 className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--sm-text-muted)]">
                  {watchListMessages.manage}
                </h4>
                <div className="mt-3 space-y-2.5">
                  {overviewBrand ? (
                    <p className="wrap-anywhere">
                      <span className="font-semibold text-[var(--sm-text)]">
                        {watchListMessages.brand}:{" "}
                      </span>
                      <Link
                        href={`/brand-detail/${encodeURIComponent(resolveEntityId(overviewBrand, ""))}`}
                        className="font-semibold text-[var(--sm-link)] hover:underline"
                      >
                        {resolveEntityTitle(overviewBrand, watchListMessages.brand)}
                      </Link>
                    </p>
                  ) : null}
                  {overviewFamily && overviewBrand ? (
                    <p className="wrap-anywhere">
                      <span className="font-semibold text-[var(--sm-text)]">
                        {watchListMessages.family}:{" "}
                      </span>
                      <Link
                        href={`/brand-detail/${encodeURIComponent(resolveEntityId(overviewBrand, ""))}/family/${encodeURIComponent(resolveEntityId(overviewFamily, ""))}`}
                        className="font-semibold text-[var(--sm-link)] hover:underline"
                      >
                        {resolveEntityTitle(overviewFamily, watchListMessages.family)}
                      </Link>
                    </p>
                  ) : null}
                  {!overviewBrand ? (
                    <p className="text-sm text-[var(--sm-text-muted)]">—</p>
                  ) : null}
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="rounded-[var(--sm-radius-lg)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] p-4">
          <PriceNotificationPanel itemId={itemId} messages={watchListMessages} />
        </div>
      </div>
    </div>
  );
}
