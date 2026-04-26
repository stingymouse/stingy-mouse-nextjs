"use client";

import Link from "next/link";
import {
  App as AntdApp,
  Avatar,
  Button,
  Empty,
  Input,
  Select,
  Statistic,
  Switch,
  Table,
  Tabs,
} from "antd";
import React from "react";

import { AppButtonLink } from "@/components/page/shared/app-button-link";
import { useAuth } from "@/components/providers/auth-provider";
import { useLocale } from "@/components/providers/locale-provider";
import { PageIntro } from "@/components/page/shared/page-intro";
import { getCommonMessages } from "@/i18n/get-common-messages";
import {
  SUPPORTED_LOCALES,
  type SupportedLocale,
} from "@/i18n/locale";
import { fetchBackendWithAuth, unwrapBackendData } from "@/lib/auth-backend-client";
import {
  EntityRecord,
  resolveEntityDate,
  resolveEntityId,
  resolveEntityImage,
  resolveEntityTitle,
} from "@/lib/stingy-mouse-api";

type SettingsPageClientProps = {
  initialTab: string;
  watchOnly?: boolean;
};

type MessageThread = {
  pkey: string;
  name?: string;
  icon?: string;
  email?: string;
};

type MessageRecord = {
  pkey: string;
  content?: string;
  timestamp?: string;
  sender_id?: string;
};

type RequestRecord = {
  pkey: string;
  title?: string;
  description?: string;
  type?: string;
  completed?: boolean;
  reviewer_comment?: string | null;
};

type StatsRecord = Record<string, unknown> | null;
type ActivityRecord = Record<string, unknown>;
type ProfileRecord = Record<string, unknown> | null;
type LoadingSetter = (key: string, next: boolean) => void;

function asRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === "object" && value ? (value as Record<string, unknown>) : null;
}

function readString(record: Record<string, unknown> | null, key: string) {
  const value = record?.[key];
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function readNumber(record: Record<string, unknown> | null, key: string) {
  const value = record?.[key];
  if (typeof value === "number") {
    return value;
  }
  if (typeof value === "string") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : 0;
  }
  return 0;
}

function getProfileId(profile: ProfileRecord) {
  return readString(profile, "pkey");
}

function formatDate(
  value: unknown,
  locale: SupportedLocale,
  options?: Intl.DateTimeFormatOptions,
) {
  if (typeof value !== "string") {
    return null;
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return null;
  }

  return new Intl.DateTimeFormat(locale === "zh-Hant" ? "zh-TW" : "en-US", options ?? {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

function describeActivity(
  activity: ActivityRecord,
  messages: ReturnType<typeof getCommonMessages>["settings"]["activities"],
) {
  const entityType = readString(activity, "entity_type");

  if (entityType === "w") {
    const watch = asRecord(activity.User_watch);
    const entity = asRecord(watch?.Entity);
    const item =
      asRecord(entity?.News) ??
      asRecord(entity?.Item) ??
      asRecord(entity?.Brand) ??
      asRecord(entity?.Site);
    return item
      ? messages.startedWatching.replace("{entity}", resolveEntityTitle(item, "entity"))
      : messages.startedWatchingEntity;
  }

  if (entityType === "p") {
    const notification = asRecord(activity.User_price_notification);
    const item = asRecord(notification?.Item);
    return item
      ? messages.updatedPriceAlert.replace("{item}", resolveEntityTitle(item, "item"))
      : messages.updatedPriceAlertGeneric;
  }

  if (entityType === "m") {
    const userMessage = asRecord(activity.User_message);
    const receiver = asRecord(userMessage?.User_UserToUser_message_receiver_id);
    return receiver
      ? messages.messaged.replace(
          "{user}",
          readString(receiver, "name") ?? messages.anotherUser,
        )
      : messages.sentMessage;
  }

  if (entityType === "q") {
    const request = asRecord(activity.User_request);
    return request
      ? messages.submittedRequest.replace(
          "{type}",
          readString(request, "type") ?? messages.catalog,
        )
      : messages.submittedRequestGeneric;
  }

  if (entityType === "r") {
    const rating = asRecord(activity.User_rating);
    const entity = asRecord(rating?.Entity);
    const item =
      asRecord(entity?.News) ??
      asRecord(entity?.Item) ??
      asRecord(entity?.Brand) ??
      asRecord(entity?.Site);
    return item
      ? messages.rated.replace("{entity}", resolveEntityTitle(item, "entity"))
      : messages.postedRating;
  }

  if (entityType === "c") {
    return messages.leftComment;
  }

  if (entityType === "e") {
    const experience = asRecord(activity.User_entity_experience);
    const exp = asRecord(experience?.Experience);
    return exp
      ? messages.addedExperienceTag.replace(
          "{name}",
          readString(exp, "name") ?? messages.experience,
        )
      : messages.updatedExperienceTags;
  }

  if (entityType === "v") {
    return messages.votedExpired;
  }

  return messages.activityRecorded;
}

async function fetchThreadDetail({
  threadId,
  setLoading,
  setThreadMessages,
  message,
  loadConversationErrorMessage,
}: {
  threadId: string;
  setLoading: LoadingSetter;
  setThreadMessages: React.Dispatch<React.SetStateAction<MessageRecord[]>>;
  message: ReturnType<typeof AntdApp.useApp>["message"];
  loadConversationErrorMessage: string;
}) {
  setLoading("messageDetail", true);
  try {
    const response = await fetchBackendWithAuth<{ data?: MessageRecord[] }>(
      "/user-message/detail",
      {
        method: "POST",
        body: JSON.stringify({
          id: threadId,
          offset: 0,
          num: 50,
          orderField: "timestamp",
          orderBy: "asc",
          getTotalCount: true,
        }),
      },
    );

    setThreadMessages(unwrapBackendData(response) ?? []);
  } catch (error) {
    console.error(error);
    message.error(loadConversationErrorMessage);
  } finally {
    setLoading("messageDetail", false);
  }
}

function renderEntityList(
  kind: "news" | "item" | "brand" | "site",
  items: EntityRecord[],
  locale: SupportedLocale,
  messages: ReturnType<typeof getCommonMessages>["settings"],
) {
  if (items.length === 0) {
    return <Empty description={messages.watchList.empty} />;
  }

  const detailBase =
    kind === "news"
      ? "/news-detail"
      : kind === "item"
        ? "/item-detail"
        : kind === "brand"
          ? "/brand-detail"
          : "/site-detail";

  return (
    <div className="grid gap-4 md:grid-cols-2">
      {items.map((item, index) => {
        const id = resolveEntityId(item, `${kind}-${index + 1}`);
        const image = resolveEntityImage(item);
        const title = resolveEntityTitle(item, `${kind} ${index + 1}`);
        const date = formatDate(resolveEntityDate(item), locale);

        return (
          <Link
            key={id}
            href={`${detailBase}/${encodeURIComponent(id)}`}
            className="block rounded-[1.25rem] border border-slate-100 bg-[linear-gradient(180deg,#ffffff,#fbffff)] p-4 transition hover:border-[#b1e7e7] hover:shadow-[0_14px_34px_rgba(0,179,179,0.1)]"
          >
            <div className="flex gap-4">
              <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-[#eef7f7]">
                {image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={image} alt={title} className="h-full w-full object-cover" />
                ) : (
                  <span className="text-xs uppercase tracking-[0.18em] text-slate-400">
                    {messages.watchList.noImage}
                  </span>
                )}
              </div>
              <div className="min-w-0">
                <h3 className="text-base font-semibold text-slate-900">{title}</h3>
                {date ? (
                  <p className="mt-2 text-sm text-slate-500">{date}</p>
                ) : null}
                {kind === "news" && typeof item.price === "number" ? (
                  <p className="mt-2 text-sm font-medium text-[#007c83]">
                    ${item.price}
                  </p>
                ) : null}
              </div>
            </div>
          </Link>
        );
      })}
    </div>
  );
}

export function SettingsPageClient({
  initialTab,
  watchOnly = false,
}: SettingsPageClientProps) {
  const { message } = AntdApp.useApp();
  const auth = useAuth();
  const { locale, setLocale } = useLocale();
  const commonMessages = getCommonMessages(locale);
  const settingsMessages = commonMessages.settings;
  const statsLoadErrorMessage = settingsMessages.statsLoadError;
  const watchListLoadErrorPrefix = settingsMessages.watchList.loadErrorPrefix;
  const loadThreadsErrorMessage = settingsMessages.messages.loadThreadsError;
  const loadConversationErrorMessage = settingsMessages.messages.loadConversationError;
  const sendSuccessMessage = settingsMessages.messages.sendSuccess;
  const sendErrorMessage = settingsMessages.messages.sendError;
  const postedNewsLoadErrorMessage = settingsMessages.postedNewsLoadError;
  const requestsLoadErrorMessage = settingsMessages.requests.loadError;
  const notificationsUpdatedMessage = settingsMessages.notificationsUpdated;
  const notificationsUpdateErrorMessage = settingsMessages.notificationsUpdateError;
  const profile = asRecord(auth.profile);
  const profileId = getProfileId(profile);
  const [activeTab, setActiveTab] = React.useState(initialTab);

  const [stats, setStats] = React.useState<StatsRecord>(null);
  const [activities, setActivities] = React.useState<ActivityRecord[]>([]);
  const [watchNews, setWatchNews] = React.useState<EntityRecord[]>([]);
  const [watchItems, setWatchItems] = React.useState<EntityRecord[]>([]);
  const [watchBrands, setWatchBrands] = React.useState<EntityRecord[]>([]);
  const [watchSites, setWatchSites] = React.useState<EntityRecord[]>([]);
  const [threads, setThreads] = React.useState<MessageThread[]>([]);
  const [threadMessages, setThreadMessages] = React.useState<MessageRecord[]>([]);
  const [selectedThreadId, setSelectedThreadId] = React.useState<string | null>(null);
  const [postedNews, setPostedNews] = React.useState<EntityRecord[]>([]);
  const [requests, setRequests] = React.useState<RequestRecord[]>([]);
  const [threadText, setThreadText] = React.useState("");
  const [notificationOverride, setNotificationOverride] = React.useState<boolean | null>(null);
  const [tabLoading, setTabLoading] = React.useState<Record<string, boolean>>({});
  const profileNotificationEnabled =
    profile?.notification === 1 || profile?.notification === "1" || profile?.notification === true;
  const notificationEnabled = notificationOverride ?? profileNotificationEnabled;

  const setLoading = React.useCallback((key: string, next: boolean) => {
    setTabLoading((current) => ({ ...current, [key]: next }));
  }, []);

  const loadStats = React.useEffectEvent(async () => {
    if (!profileId) {
      return;
    }

    setLoading("stats", true);
    try {
      const [statsResponse, activityResponse] = await Promise.all([
        fetchBackendWithAuth<{ data?: StatsRecord }>(`/user/stats/${profileId}`),
        fetchBackendWithAuth<{ data?: ActivityRecord[] }>("/user/activities", {
          method: "POST",
          body: JSON.stringify({
            offset: 0,
            num: 20,
            orderField: "timestamp",
            orderBy: "desc",
            getTotalCount: true,
            id: profileId,
          }),
        }),
      ]);

      setStats(unwrapBackendData(statsResponse));
      setActivities(unwrapBackendData(activityResponse) ?? []);
    } catch (error) {
      console.error(error);
      message.error(statsLoadErrorMessage);
    } finally {
      setLoading("stats", false);
    }
  });

  const loadWatchList = React.useEffectEvent(async (key: "news" | "item" | "brand" | "site") => {
    const endpointMap = {
      news: "/user-watch/watch-news",
      item: "/user-watch/watch-item",
      brand: "/user-watch/watch-brand",
      site: "/user-watch/watch-site",
    } as const;

    setLoading(key, true);
    try {
      const response = await fetchBackendWithAuth<{ data?: EntityRecord[] }>(
        endpointMap[key],
        {
          method: "POST",
          body: JSON.stringify({
            offset: 0,
            num: key === "news" ? 12 : 24,
            orderField: key === "news" ? "created_at" : "updated_at",
            orderBy: "desc",
            getTotalCount: true,
          }),
        },
      );

      const items = unwrapBackendData(response) ?? [];
      if (key === "news") setWatchNews(items);
      if (key === "item") setWatchItems(items);
      if (key === "brand") setWatchBrands(items);
      if (key === "site") setWatchSites(items);
    } catch (error) {
      console.error(error);
      message.error(`${watchListLoadErrorPrefix} ${key}.`);
    } finally {
      setLoading(key, false);
    }
  });

  const loadMessages = React.useEffectEvent(async () => {
    setLoading("message", true);
    try {
      const response = await fetchBackendWithAuth<{ data?: MessageThread[] }>(
        "/user-message/threads",
      );
      const nextThreads = unwrapBackendData(response) ?? [];
      setThreads(nextThreads);
      if (!selectedThreadId && nextThreads[0]?.pkey) {
        setSelectedThreadId(nextThreads[0].pkey);
      }
    } catch (error) {
      console.error(error);
      message.error(loadThreadsErrorMessage);
    } finally {
      setLoading("message", false);
    }
  });

  const loadPostedNews = React.useEffectEvent(async () => {
    setLoading("posted", true);
    try {
      const response = await fetchBackendWithAuth<{ data?: EntityRecord[] }>(
        "/user/posted-news",
        {
          method: "POST",
          body: JSON.stringify({
            offset: 0,
            num: 20,
            orderField: "created_at",
            orderBy: "desc",
            getTotalCount: true,
          }),
        },
      );
      setPostedNews(unwrapBackendData(response) ?? []);
    } catch (error) {
      console.error(error);
      message.error(postedNewsLoadErrorMessage);
    } finally {
      setLoading("posted", false);
    }
  });

  const loadRequests = React.useEffectEvent(async () => {
    setLoading("request", true);
    try {
      const response = await fetchBackendWithAuth<{ data?: RequestRecord[] }>(
        "/request/get",
      );
      setRequests(unwrapBackendData(response) ?? []);
    } catch (error) {
      console.error(error);
      message.error(requestsLoadErrorMessage);
    } finally {
      setLoading("request", false);
    }
  });

  React.useEffect(() => {
    if (!profileId) {
      return;
    }

    const timeoutId = window.setTimeout(() => {
      if (activeTab === "stats") void loadStats();
      if (activeTab === "news") void loadWatchList("news");
      if (activeTab === "item") void loadWatchList("item");
      if (activeTab === "brand") void loadWatchList("brand");
      if (activeTab === "site") void loadWatchList("site");
      if (activeTab === "message") void loadMessages();
      if (activeTab === "posted") void loadPostedNews();
      if (activeTab === "request") void loadRequests();
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, [activeTab, profileId]);

  React.useEffect(() => {
    if (selectedThreadId) {
      const timeoutId = window.setTimeout(() => {
        void fetchThreadDetail({
          threadId: selectedThreadId,
          setLoading,
          setThreadMessages,
          message,
          loadConversationErrorMessage,
        });
      }, 0);

      return () => window.clearTimeout(timeoutId);
    }
  }, [loadConversationErrorMessage, message, selectedThreadId, setLoading]);

  async function saveNotification(checked: boolean) {
    setNotificationOverride(checked);

    try {
      await fetchBackendWithAuth("/user/notification", {
        method: "PUT",
        body: JSON.stringify({
          notification: checked ? 1 : 0,
        }),
      });
      message.success(notificationsUpdatedMessage);
    } catch (error) {
      console.error(error);
      setNotificationOverride(null);
      message.error(notificationsUpdateErrorMessage);
    }
  }

  const saveLocale = React.useCallback(
    (nextLocale: SupportedLocale) => {
      setLocale(nextLocale);
      message.success(getCommonMessages(nextLocale).settings.languageUpdated);
    },
    [message, setLocale],
  );

  async function sendMessage() {
    if (!selectedThreadId || !threadText.trim()) {
      return;
    }

    try {
      await fetchBackendWithAuth("/user-message/post", {
        method: "POST",
        body: JSON.stringify({
          id: selectedThreadId,
          content: threadText,
        }),
      });
      setThreadText("");
      void fetchThreadDetail({
        threadId: selectedThreadId,
        setLoading,
        setThreadMessages,
        message,
        loadConversationErrorMessage,
      });
      message.success(sendSuccessMessage);
    } catch (error) {
      console.error(error);
      message.error(sendErrorMessage);
    }
  }

  const statsGrid = (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {[
          { key: "watch", label: settingsMessages.stats.watch },
          { key: "message", label: settingsMessages.stats.message },
          { key: "pricewatch", label: settingsMessages.stats.pricewatch },
          { key: "rating", label: settingsMessages.stats.rating },
          { key: "review", label: settingsMessages.stats.review },
          { key: "news", label: settingsMessages.stats.news },
        ].map((entry) => (
          <div
            key={entry.key}
            className="rounded-[1.25rem] border border-slate-100 bg-[linear-gradient(180deg,#ffffff,#fbffff)] p-5"
          >
            <Statistic title={entry.label} value={readNumber(stats, entry.key)} />
          </div>
        ))}
      </div>

      <div className="rounded-[1.25rem] border border-slate-100 bg-[#fbfefe] p-5">
        <h3 className="text-lg font-semibold text-slate-900">{settingsMessages.stats.recentActivity}</h3>
        <div className="mt-4">
          {tabLoading.stats ? (
            <p className="text-sm text-slate-500">{settingsMessages.stats.loading}</p>
          ) : activities.length > 0 ? (
            <div className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-100 bg-white">
              {activities.map((item, index) => (
                <div
                  key={typeof item.pkey === "string" ? item.pkey : `activity-${index + 1}`}
                  className="px-4 py-3"
                >
                  <p className="m-0 text-sm font-medium text-slate-900">
                    {describeActivity(item, settingsMessages.activities)}
                  </p>
                  {item.timestamp ? (
                    <p className="mt-1 text-xs uppercase tracking-[0.16em] text-slate-400">
                      {formatDate(item.timestamp, locale)}
                    </p>
                  ) : null}
                </div>
              ))}
            </div>
          ) : (
            <Empty description={settingsMessages.stats.empty} />
          )}
        </div>
      </div>
    </div>
  );

  const messageTab = (
    <div className="grid gap-4 lg:grid-cols-[18rem_minmax(0,1fr)]">
      <div className="rounded-[1.25rem] border border-slate-100 bg-[#fbfefe] p-4">
        <h3 className="text-lg font-semibold text-slate-900">{settingsMessages.messages.threads}</h3>
        <div className="mt-4">
          {tabLoading.message ? (
            <p className="text-sm text-slate-500">{settingsMessages.messages.loadingThreads}</p>
          ) : threads.length > 0 ? (
            <div className="space-y-2">
              {threads.map((item) => (
                <button
                  key={item.pkey}
                  type="button"
                  className={[
                    "flex w-full cursor-pointer items-center gap-3 rounded-xl border border-transparent px-3 py-3 text-left transition",
                    selectedThreadId === item.pkey
                      ? "bg-[#e9f8f7]"
                      : "hover:bg-[#f4fbfb]",
                  ].join(" ")}
                  onClick={() => setSelectedThreadId(item.pkey)}
                >
                  <Avatar src={item.icon}>{item.name?.charAt(0)}</Avatar>
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium text-slate-900">
                      {item.name ?? item.email ?? settingsMessages.messages.conversationFallback}
                    </span>
                    <span className="block truncate text-sm text-slate-500">
                      {item.email ?? ""}
                    </span>
                  </span>
                </button>
              ))}
            </div>
          ) : (
            <Empty description={settingsMessages.messages.noMessages} />
          )}
        </div>
      </div>

      <div className="rounded-[1.25rem] border border-slate-100 bg-[#fbfefe] p-4">
        <h3 className="text-lg font-semibold text-slate-900">{settingsMessages.messages.conversation}</h3>
        <div className="mt-4 max-h-[28rem] space-y-4 overflow-y-auto rounded-2xl border border-slate-100 bg-white p-4">
          {threadMessages.length > 0 ? (
            threadMessages.map((entry) => {
              const selfAuthored = entry.sender_id === profileId;

              return (
                <div
                  key={entry.pkey}
                  className={[
                    "max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-6",
                    selfAuthored
                      ? "ml-auto bg-[#daf6f4] text-slate-700"
                      : "bg-[#f7fbfb] text-slate-700",
                  ].join(" ")}
                >
                  <p className="m-0">{entry.content ?? ""}</p>
                  {entry.timestamp ? (
                    <p className="mt-2 text-xs uppercase tracking-[0.16em] text-slate-400">
                      {formatDate(entry.timestamp, locale)}
                    </p>
                  ) : null}
                </div>
              );
            })
          ) : (
            <Empty description={settingsMessages.messages.selectThread} />
          )}
        </div>

        <div className="mt-4 space-y-3">
          <Input.TextArea
            rows={4}
            value={threadText}
            onChange={(event) => setThreadText(event.target.value)}
            placeholder={settingsMessages.messages.replyPlaceholder}
            disabled={!selectedThreadId}
          />
          <Button type="primary" onClick={() => void sendMessage()} disabled={!selectedThreadId}>
            {settingsMessages.messages.send}
          </Button>
        </div>
      </div>
    </div>
  );

  const tabItems = watchOnly
    ? [
        { key: "news", label: settingsMessages.watchTabs.news, children: renderEntityList("news", watchNews, locale, settingsMessages) },
        { key: "item", label: settingsMessages.watchTabs.item, children: renderEntityList("item", watchItems, locale, settingsMessages) },
        { key: "brand", label: settingsMessages.watchTabs.brand, children: renderEntityList("brand", watchBrands, locale, settingsMessages) },
        { key: "site", label: settingsMessages.watchTabs.site, children: renderEntityList("site", watchSites, locale, settingsMessages) },
      ]
    : [
        { key: "stats", label: settingsMessages.fullTabs.stats, children: statsGrid },
        { key: "news", label: settingsMessages.fullTabs.news, children: renderEntityList("news", watchNews, locale, settingsMessages) },
        { key: "item", label: settingsMessages.fullTabs.item, children: renderEntityList("item", watchItems, locale, settingsMessages) },
        { key: "brand", label: settingsMessages.fullTabs.brand, children: renderEntityList("brand", watchBrands, locale, settingsMessages) },
        { key: "site", label: settingsMessages.fullTabs.site, children: renderEntityList("site", watchSites, locale, settingsMessages) },
        { key: "message", label: settingsMessages.fullTabs.message, children: messageTab },
        {
          key: "posted",
          label: settingsMessages.fullTabs.posted,
          children: renderEntityList("news", postedNews, locale, settingsMessages),
        },
        {
          key: "request",
          label: settingsMessages.fullTabs.request,
          children: (
            <Table<RequestRecord>
              rowKey="pkey"
              loading={tabLoading.request}
              pagination={false}
              dataSource={requests}
              locale={{ emptyText: settingsMessages.requests.empty }}
              columns={[
                { title: settingsMessages.requests.type, dataIndex: "type", key: "type" },
                {
                  title: settingsMessages.requests.status,
                  dataIndex: "completed",
                  key: "completed",
                  render: (value: boolean | undefined) =>
                    value
                      ? settingsMessages.requests.completed
                      : settingsMessages.requests.inReview,
                },
                {
                  title: settingsMessages.requests.description,
                  dataIndex: "description",
                  key: "description",
                  render: (value: string | undefined) => (
                    <p className="m-0 line-clamp-3 max-w-xl text-sm leading-6 text-slate-600">
                      {value ?? settingsMessages.requests.noDescription}
                    </p>
                  ),
                },
                {
                  title: settingsMessages.requests.reviewer,
                  dataIndex: "reviewer_comment",
                  key: "reviewer_comment",
                  render: (value: string | null | undefined) =>
                    value && value.trim()
                      ? value
                      : settingsMessages.requests.noReviewerComment,
                },
              ]}
            />
          ),
        },
      ];

  return (
    <section className="space-y-8">
      <PageIntro
        eyebrow={watchOnly ? settingsMessages.watchEyebrow : settingsMessages.introEyebrow}
        title={watchOnly ? settingsMessages.watchTitle : settingsMessages.introTitle}
        description={watchOnly ? settingsMessages.watchDescription : undefined}
        aside={
          !watchOnly && auth.profile ? (
            <AppButtonLink href="/logout">{settingsMessages.logout}</AppButtonLink>
          ) : undefined
        }
      />

      {!auth.profile && !auth.loading ? (
        <div className="rounded-[1.5rem] border border-dashed border-[#b8dddd] bg-[#f6fbfb] px-6 py-10 text-sm leading-7 text-slate-600">
          {settingsMessages.signinRequired}
          {" "}
          <Link href="/login" className="font-medium text-[#007c83] underline">
            {settingsMessages.openLogin}
          </Link>
        </div>
      ) : auth.loading ? (
        <div className="rounded-[1.5rem] border border-[#d9eeee] bg-white px-6 py-10 text-sm text-slate-600 shadow-[0_20px_50px_rgba(15,23,42,0.07)]">
          {settingsMessages.loading}
        </div>
      ) : (
        <div className={watchOnly ? "" : "grid gap-6 xl:grid-cols-[21rem_minmax(0,1fr)]"}>
          {!watchOnly ? (
            <div className="rounded-[1.5rem] border border-[#d9eeee] bg-white p-6 shadow-[0_20px_50px_rgba(15,23,42,0.07)]">
              <div className="flex items-center gap-4">
                <Avatar
                  size={80}
                  src={readString(profile, "icon") ?? undefined}
                >
                  {(readString(profile, "name") ?? readString(profile, "email") ?? "U")
                    .charAt(0)
                    .toUpperCase()}
                </Avatar>
                <div>
                  <h2 className="text-xl font-semibold text-slate-900">
                    {readString(profile, "name") ?? settingsMessages.defaultUserName}
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    {readString(profile, "email") ?? ""}
                  </p>
                </div>
              </div>

              <div className="mt-6 space-y-4 text-sm text-slate-600">
                <div>
                  <p className="m-0 font-medium text-slate-900">{settingsMessages.provider}</p>
                  <p className="mt-1">
                    {readString(profile, "provider") ?? settingsMessages.providerUnknown}
                  </p>
                </div>
                <div>
                  <p className="m-0 font-medium text-slate-900">{settingsMessages.permission}</p>
                  <p className="mt-1">
                    {readString(asRecord(profile?.Permission), "name") ?? settingsMessages.permissionUser}
                  </p>
                </div>
                <div>
                  <p className="m-0 font-medium text-slate-900">{settingsMessages.notifications}</p>
                  <div className="mt-2 flex items-center gap-3">
                    <Switch
                      checked={notificationEnabled}
                      onChange={(checked) => void saveNotification(checked)}
                    />
                    <span>
                      {notificationEnabled
                        ? settingsMessages.notificationEnabled
                        : settingsMessages.notificationDisabled}
                    </span>
                  </div>
                </div>
                <div>
                  <p className="m-0 font-medium text-slate-900">{commonMessages.settings.language}</p>
                  <div className="mt-2">
                    <Select<SupportedLocale>
                      value={locale}
                      onChange={saveLocale}
                      className="w-full"
                      options={SUPPORTED_LOCALES.map((entry) => ({
                        value: entry.value,
                        label: entry.label,
                      }))}
                    />
                  </div>
                </div>
                <div className="rounded-[1rem] bg-[#f6fbfb] p-4">
                  <p className="m-0 text-sm leading-6 text-slate-600">
                    {settingsMessages.pageNote}
                  </p>
                </div>
              </div>
            </div>
          ) : null}

          <div className="rounded-[1.5rem] border border-[#d9eeee] bg-white p-6 shadow-[0_20px_50px_rgba(15,23,42,0.07)]">
            <Tabs
              activeKey={activeTab}
              onChange={setActiveTab}
              items={tabItems}
            />
          </div>
        </div>
      )}
    </section>
  );
}
