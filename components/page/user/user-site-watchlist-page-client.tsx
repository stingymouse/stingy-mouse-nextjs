"use client";

import * as React from "react";

import { SiteNotificationPanel } from "@/components/page/shared/site-notification-panel";
import { useAuth } from "@/components/providers/auth-provider";
import { useLocale } from "@/components/providers/locale-provider";
import { getCommonMessages } from "@/i18n/get-common-messages";
import { getNewsDetailMessages } from "@/i18n/get-news-detail-messages";
import { getSiteRecentNews, type EntityRecord } from "@/lib/stingy-mouse-api";
import {
  WatchListBadges,
  WatchlistShell,
  WatchlistSignIn,
  WatchNewsSection,
} from "@/components/page/user/watchlist-page-parts";
import {
  useRecentNewsRows,
  useWatchlistRows,
} from "@/components/page/user/use-watchlist-data";

type SiteWatchRow = {
  pkey: string;
  site_id: string | null;
  enabled: boolean;
  frequency: string | null;
  method: string[];
  Site?: { pkey: string; name: string } | null;
};

type SiteNewsRow = {
  pkey: string;
  title: string;
  price: number | null;
  shipping: number | null;
  incentive_amount: number | null;
  created_at: string | null;
  bulk_deal?: boolean | null;
  bulk_quantity?: number | null;
};

function readRecordString(record: EntityRecord, key: string): string | null {
  const value = record[key];
  return typeof value === "string" && value.trim() ? value : null;
}

function readRecordNumber(record: EntityRecord, key: string): number | null {
  const value = record[key];
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function toSiteNewsRow(record: EntityRecord): SiteNewsRow | null {
  const pkey = readRecordString(record, "pkey");
  const title = readRecordString(record, "title");
  if (!pkey || !title) {
    return null;
  }
  return {
    pkey,
    title,
    price: readRecordNumber(record, "price"),
    shipping: readRecordNumber(record, "shipping"),
    incentive_amount: readRecordNumber(record, "incentive_amount"),
    created_at: readRecordString(record, "created_at"),
    bulk_deal:
      typeof record.bulk_deal === "boolean" ? record.bulk_deal : null,
    bulk_quantity: readRecordNumber(record, "bulk_quantity"),
  };
}

const SITE_NOTIFICATION_ENDPOINT = "/user/site-notification/get";

async function loadSiteNews(siteId: string): Promise<SiteNewsRow[]> {
  const records = await getSiteRecentNews(siteId);
  return records
    .map(toSiteNewsRow)
    .filter((row): row is SiteNewsRow => row !== null);
}

function selectFirstWatchedSite(rows: SiteWatchRow[]): string | null {
  return rows.find((row) => row.site_id)?.pkey ?? null;
}

export function UserSiteWatchlistPageClient() {
  const auth = useAuth();
  const { locale } = useLocale();
  const common = getCommonMessages(locale);
  const newsDetailMessages = getNewsDetailMessages(locale);
  const messages = common.siteWatch;

  const { rows, loadError, selectedPkey, setSelectedPkey } = useWatchlistRows(
    SITE_NOTIFICATION_ENDPOINT,
    selectFirstWatchedSite,
  );

  const selectedRow = React.useMemo(
    () => rows?.find((row) => row.pkey === selectedPkey) ?? null,
    [rows, selectedPkey],
  );
  const selectedSiteId = selectedRow?.site_id ?? null;

  const news = useRecentNewsRows(selectedSiteId, loadSiteNews);

  function frequencyLabel(row: SiteWatchRow): string {
    if (row.frequency === "day") {
      return messages.frequencyDay;
    }
    if (row.frequency === "week") {
      return messages.frequencyWeek;
    }
    return messages.frequencyNow;
  }

  if (!auth.profile) {
    return (
      <WatchlistSignIn
        dataComponent="UserSiteWatchlistPage"
        prompt={messages.signInPrompt}
        openLogin={common.header.openLogin}
      />
    );
  }

  const latestNews = news && news.length > 0 ? news[0] : null;

  return (
    <WatchlistShell
      dataComponent="UserSiteWatchlistPage"
      title={messages.title}
      loadError={loadError}
      rows={rows}
      loadErrorText={messages.loadError}
      emptyText={messages.empty}
      list={
        rows ? (
          <>
            {rows.map((row) => (
              <button
                key={row.pkey}
                type="button"
                onClick={() => setSelectedPkey(row.pkey)}
                aria-pressed={row.pkey === selectedPkey}
                className={[
                  "block w-full rounded-[var(--sm-radius-md)] border px-4 py-3 text-left transition",
                  row.pkey === selectedPkey
                    ? "border-[var(--sm-primary)] bg-[var(--sm-surface-tint)]"
                    : "border-[var(--sm-border)] bg-[var(--sm-surface)] hover:border-[var(--sm-border-strong)]",
                ].join(" ")}
              >
                <span className="block truncate text-sm font-semibold text-[var(--sm-text)]">
                  {row.Site?.name ?? row.site_id ?? "—"}
                </span>
                <WatchListBadges
                  enabled={row.enabled}
                  alertsOn={messages.alertsOn}
                  alertsOff={messages.alertsOff}
                  frequency={frequencyLabel(row)}
                />
              </button>
            ))}
          </>
        ) : null
      }
      detail={
        selectedRow && selectedSiteId ? (
          <>
            <h2 className="text-base font-semibold text-[var(--sm-text)]">
              {selectedRow.Site?.name ?? selectedSiteId}
            </h2>

            <div className="mt-4 rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface)] p-4">
              <SiteNotificationPanel
                siteId={selectedSiteId}
                messages={messages}
              />
            </div>

            <div className="mt-6">
              <WatchNewsSection
                headingTag="h3"
                heading={messages.newsHeading}
                latestNews={latestNews}
                latestUpdateText={messages.latestUpdate}
                news={news}
                noNewsText={messages.noNews}
                dealLabel={messages.colDeal}
                priceLabel={messages.colPrice}
                postedLabel={messages.colPosted}
                locale={locale}
                buyQuantityHint={newsDetailMessages.page.buyQuantityHint}
              />
            </div>
          </>
        ) : null
      }
    />
  );
}