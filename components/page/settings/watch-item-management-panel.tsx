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
      else router.replace("/user-panel/item");
    } catch (error) {
      console.error(error);
      message.error(getBackendErrorMessage(error, watchListMessages.unwatchError));
      setRemovingWatch(false);
    }
  }

  return (
    <div
      className={[
        "rounded-[1.35rem] border border-[#cfeeee] bg-[linear-gradient(180deg,#f6ffff,#edf7fb)] p-5 shadow-[0_18px_44px_rgba(15,23,42,0.08)]",
        embeddedInDrawer ? "h-full overflow-y-auto shadow-none" : "",
      ].join(" ")}
    >
      <div className="flex flex-col gap-5 xl:flex-row xl:items-start xl:justify-between">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-[1.5rem] bg-[#dff5f4]">
            <EntityImage
              src={itemImage}
              alt={itemTitle}
              width={96}
              height={96}
              className="h-full w-full object-cover"
              unoptimized
              fallback={
                <span className="px-3 text-center text-xs uppercase tracking-[0.18em] text-slate-400">
                  {watchListMessages.noImage}
                </span>
              }
            />
          </div>
          <div className="min-w-0">
            <h3 className="mt-3 text-xl font-semibold text-slate-900">{itemTitle}</h3>
            {itemDate ? <p className="mt-2 text-sm text-slate-500">{itemDate}</p> : null}
            <div className="mt-4 flex flex-wrap gap-2">
              <AppButtonLink href={`/item-detail/${encodeURIComponent(itemId)}`}>
                {settingsMessages.itemCta}
              </AppButtonLink>
              <Button
                danger
                loading={removingWatch}
                onClick={() => void handleUnwatch()}
                className="!rounded-full !border-[#f3b3bf] !px-4 !font-medium"
              >
                {watchListMessages.unwatch}
              </Button>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-5 space-y-5">
        <div className="rounded-[1.1rem] border border-white/80 bg-white/85 p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.6)]">
          {overviewLoading ? (
            <Skeleton active paragraph={{ rows: 5 }} />
          ) : (
            <div className="grid gap-4 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
              <div className="rounded-[1rem] border border-slate-100 bg-[#fbfefe] p-4">
                <h4 className="text-sm font-semibold uppercase tracking-[0.18em] text-slate-500">
                  {watchListMessages.lastPriceUpdate}
                </h4>
                {latestNews ? (
                  <div className="mt-4 space-y-2 text-sm text-slate-700">
                    {latestNewsTotal !== null ? (
                      <p className="text-lg font-semibold text-[#007c83]">
                        {formatPrice(latestNewsTotal) ?? latestNewsTotal.toString()}
                      </p>
                    ) : null}
                    {latestNewsSite ? (
                      <p>
                        <span className="font-medium text-slate-900">{watchListMessages.from}: </span>
                        <Link
                          href={`/site-detail/${encodeURIComponent(resolveEntityId(latestNewsSite, ""))}`}
                          className="text-[#007c83] hover:text-[#0a3940]"
                        >
                          {resolveEntityTitle(latestNewsSite, watchListMessages.from)}
                        </Link>
                      </p>
                    ) : null}
                    <p>
                      <span className="font-medium text-slate-900">{watchListMessages.posted}: </span>
                      {formatDate(readTrimmedString(latestNews, "created_at"), locale) ?? settingsMessages.unknownDate}
                    </p>
                  </div>
                ) : (
                  <p className="mt-4 text-sm text-slate-500">{watchListMessages.overviewEmpty}</p>
                )}
              </div>

              <div className="rounded-[1rem] border border-slate-100 bg-[#fbfefe] p-4 text-sm text-slate-700">
                <h4 className="text-sm font-semibold uppercase tracking-[0.18em] text-slate-500">
                  {watchListMessages.manage}
                </h4>
                <div className="mt-4 space-y-3">
                  {overviewBrand ? (
                    <p>
                      <span className="font-medium text-slate-900">{watchListMessages.brand}: </span>
                      <Link
                        href={`/brand-detail/${encodeURIComponent(resolveEntityId(overviewBrand, ""))}`}
                        className="text-[#007c83] hover:text-[#0a3940]"
                      >
                        {resolveEntityTitle(overviewBrand, watchListMessages.brand)}
                      </Link>
                    </p>
                  ) : null}
                  {overviewFamily && overviewBrand ? (
                    <p>
                      <span className="font-medium text-slate-900">{watchListMessages.family}: </span>
                      <Link
                        href={`/brand-detail/${encodeURIComponent(resolveEntityId(overviewBrand, ""))}/family/${encodeURIComponent(resolveEntityId(overviewFamily, ""))}`}
                        className="text-[#007c83] hover:text-[#0a3940]"
                      >
                        {resolveEntityTitle(overviewFamily, watchListMessages.family)}
                      </Link>
                    </p>
                  ) : null}
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="rounded-[1.1rem] border border-white/80 bg-white/85 p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.6)]">
          <PriceNotificationPanel itemId={itemId} messages={watchListMessages} />
        </div>
      </div>
    </div>
  );
}
