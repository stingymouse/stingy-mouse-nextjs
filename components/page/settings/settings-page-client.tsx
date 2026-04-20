"use client";

import Link from "next/link";
import {
  Avatar,
  Button,
  Checkbox,
  Empty,
  Input,
  List,
  Select,
  Statistic,
  Switch,
  Table,
  Tabs,
  message,
} from "antd";
import React from "react";

import { useAuth } from "@/components/providers/auth-provider";
import { PageIntro } from "@/components/page/shared/page-intro";
import { fetchBackendWithAuth, unwrapBackendData } from "@/lib/auth-backend-client";
import {
  LegacyEntity,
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

function getPermissionType(profile: ProfileRecord) {
  const permission = asRecord(profile?.Permission);
  return readString(permission, "type");
}

function formatDate(value: unknown, options?: Intl.DateTimeFormatOptions) {
  if (typeof value !== "string") {
    return null;
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return null;
  }

  return new Intl.DateTimeFormat("en-US", options ?? {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

function describeActivity(activity: ActivityRecord) {
  const entityType = readString(activity, "entity_type");

  if (entityType === "w") {
    const watch = asRecord(activity.User_watch);
    const entity = asRecord(watch?.Entity);
    const item =
      asRecord(entity?.News) ??
      asRecord(entity?.Item) ??
      asRecord(entity?.Brand) ??
      asRecord(entity?.Site);
    return item ? `Started watching ${resolveEntityTitle(item, "entity")}` : "Started watching an entity";
  }

  if (entityType === "p") {
    const notification = asRecord(activity.User_price_notification);
    const item = asRecord(notification?.Item);
    return item
      ? `Updated a price alert for ${resolveEntityTitle(item, "item")}`
      : "Updated a price alert";
  }

  if (entityType === "m") {
    const userMessage = asRecord(activity.User_message);
    const receiver = asRecord(userMessage?.User_UserToUser_message_receiver_id);
    return receiver
      ? `Messaged ${readString(receiver, "name") ?? "another user"}`
      : "Sent a message";
  }

  if (entityType === "q") {
    const request = asRecord(activity.User_request);
    return request
      ? `Submitted a ${readString(request, "type") ?? "catalog"} request`
      : "Submitted a request";
  }

  if (entityType === "r") {
    const rating = asRecord(activity.User_rating);
    const entity = asRecord(rating?.Entity);
    const item =
      asRecord(entity?.News) ??
      asRecord(entity?.Item) ??
      asRecord(entity?.Brand) ??
      asRecord(entity?.Site);
    return item ? `Rated ${resolveEntityTitle(item, "entity")}` : "Posted a rating";
  }

  if (entityType === "c") {
    return "Left a comment";
  }

  if (entityType === "e") {
    const experience = asRecord(activity.User_entity_experience);
    const exp = asRecord(experience?.Experience);
    return exp ? `Added experience tag: ${readString(exp, "name") ?? "experience"}` : "Updated experience tags";
  }

  if (entityType === "v") {
    return "Voted on an expired deal";
  }

  return "Activity recorded";
}

function renderEntityList(
  kind: "news" | "item" | "brand" | "site",
  items: LegacyEntity[],
) {
  if (items.length === 0) {
    return <Empty description="No items found." />;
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
        const date = formatDate(resolveEntityDate(item));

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
                    No image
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
  const auth = useAuth();
  const profile = asRecord(auth.profile);
  const profileId = getProfileId(profile);
  const [activeTab, setActiveTab] = React.useState(initialTab);

  const [stats, setStats] = React.useState<StatsRecord>(null);
  const [activities, setActivities] = React.useState<ActivityRecord[]>([]);
  const [watchNews, setWatchNews] = React.useState<LegacyEntity[]>([]);
  const [watchItems, setWatchItems] = React.useState<LegacyEntity[]>([]);
  const [watchBrands, setWatchBrands] = React.useState<LegacyEntity[]>([]);
  const [watchSites, setWatchSites] = React.useState<LegacyEntity[]>([]);
  const [threads, setThreads] = React.useState<MessageThread[]>([]);
  const [threadMessages, setThreadMessages] = React.useState<MessageRecord[]>([]);
  const [selectedThreadId, setSelectedThreadId] = React.useState<string | null>(null);
  const [postedNews, setPostedNews] = React.useState<LegacyEntity[]>([]);
  const [requests, setRequests] = React.useState<RequestRecord[]>([]);
  const [threadText, setThreadText] = React.useState("");
  const [notificationEnabled, setNotificationEnabled] = React.useState(false);
  const [tabLoading, setTabLoading] = React.useState<Record<string, boolean>>({});

  const setLoading = React.useCallback((key: string, next: boolean) => {
    setTabLoading((current) => ({ ...current, [key]: next }));
  }, []);

  React.useEffect(() => {
    const rawValue = profile?.notification;
    setNotificationEnabled(rawValue === 1 || rawValue === "1" || rawValue === true);
  }, [profile]);

  const loadStats = React.useCallback(async () => {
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
      message.error("We couldn't load your statistics.");
    } finally {
      setLoading("stats", false);
    }
  }, [profileId, setLoading]);

  const loadWatchList = React.useCallback(
    async (key: "news" | "item" | "brand" | "site") => {
      const endpointMap = {
        news: "/user-watch/watch-news",
        item: "/user-watch/watch-item",
        brand: "/user-watch/watch-brand",
        site: "/user-watch/watch-site",
      } as const;

      setLoading(key, true);
      try {
        const response = await fetchBackendWithAuth<{ data?: LegacyEntity[] }>(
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
        message.error(`We couldn't load your watched ${key}.`);
      } finally {
        setLoading(key, false);
      }
    },
    [setLoading],
  );

  const loadMessages = React.useCallback(async () => {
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
      message.error("We couldn't load your message threads.");
    } finally {
      setLoading("message", false);
    }
  }, [selectedThreadId, setLoading]);

  const loadThreadDetail = React.useCallback(
    async (threadId: string) => {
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
        message.error("We couldn't load that conversation.");
      } finally {
        setLoading("messageDetail", false);
      }
    },
    [setLoading],
  );

  const loadPostedNews = React.useCallback(async () => {
    setLoading("posted", true);
    try {
      const response = await fetchBackendWithAuth<{ data?: LegacyEntity[] }>(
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
      message.error("We couldn't load your posted news.");
    } finally {
      setLoading("posted", false);
    }
  }, [setLoading]);

  const loadRequests = React.useCallback(async () => {
    setLoading("request", true);
    try {
      const response = await fetchBackendWithAuth<{ data?: RequestRecord[] }>(
        "/request/get",
      );
      setRequests(unwrapBackendData(response) ?? []);
    } catch (error) {
      console.error(error);
      message.error("We couldn't load your requests.");
    } finally {
      setLoading("request", false);
    }
  }, [setLoading]);

  React.useEffect(() => {
    if (!profileId) {
      return;
    }

    if (activeTab === "stats") void loadStats();
    if (activeTab === "news") void loadWatchList("news");
    if (activeTab === "item") void loadWatchList("item");
    if (activeTab === "brand") void loadWatchList("brand");
    if (activeTab === "site") void loadWatchList("site");
    if (activeTab === "message") void loadMessages();
    if (activeTab === "posted") void loadPostedNews();
    if (activeTab === "request") void loadRequests();
  }, [
    activeTab,
    loadMessages,
    loadPostedNews,
    loadRequests,
    loadStats,
    loadWatchList,
    profileId,
  ]);

  React.useEffect(() => {
    if (selectedThreadId) {
      void loadThreadDetail(selectedThreadId);
    }
  }, [loadThreadDetail, selectedThreadId]);

  const saveNotification = React.useCallback(
    async (checked: boolean) => {
      setNotificationEnabled(checked);

      try {
        await fetchBackendWithAuth("/user/notification", {
          method: "PUT",
          body: JSON.stringify({
            notification: checked ? 1 : 0,
          }),
        });
        message.success("Notification preference updated.");
      } catch (error) {
        console.error(error);
        setNotificationEnabled(!checked);
        message.error("We couldn't update your notification preference.");
      }
    },
    [],
  );

  const sendMessage = React.useCallback(async () => {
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
      void loadThreadDetail(selectedThreadId);
      message.success("Message sent.");
    } catch (error) {
      console.error(error);
      message.error("We couldn't send that message.");
    }
  }, [loadThreadDetail, selectedThreadId, threadText]);

  const statsGrid = (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {[
          { key: "watch", label: "Watching" },
          { key: "message", label: "Messages" },
          { key: "pricewatch", label: "Price Watch" },
          { key: "rating", label: "Ratings" },
          { key: "review", label: "Reviews" },
          { key: "news", label: "Posted News" },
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
        <h3 className="text-lg font-semibold text-slate-900">Recent Activity</h3>
        <List
          className="mt-4"
          loading={tabLoading.stats}
          locale={{ emptyText: "No recent activity was found." }}
          dataSource={activities}
          renderItem={(item) => (
            <List.Item>
              <div>
                <p className="m-0 text-sm font-medium text-slate-900">
                  {describeActivity(item)}
                </p>
                {item.timestamp ? (
                  <p className="mt-1 text-xs uppercase tracking-[0.16em] text-slate-400">
                    {formatDate(item.timestamp)}
                  </p>
                ) : null}
              </div>
            </List.Item>
          )}
        />
      </div>
    </div>
  );

  const messageTab = (
    <div className="grid gap-4 lg:grid-cols-[18rem_minmax(0,1fr)]">
      <div className="rounded-[1.25rem] border border-slate-100 bg-[#fbfefe] p-4">
        <h3 className="text-lg font-semibold text-slate-900">Threads</h3>
        <List
          className="mt-4"
          loading={tabLoading.message}
          locale={{ emptyText: "No messages yet." }}
          dataSource={threads}
          renderItem={(item) => (
            <List.Item
              className={[
                "!cursor-pointer rounded-xl px-3 py-3 transition",
                selectedThreadId === item.pkey ? "bg-[#e9f8f7]" : "hover:bg-[#f4fbfb]",
              ].join(" ")}
              onClick={() => setSelectedThreadId(item.pkey)}
            >
              <List.Item.Meta
                avatar={<Avatar src={item.icon}>{item.name?.charAt(0)}</Avatar>}
                title={item.name ?? item.email ?? "Conversation"}
                description={item.email ?? ""}
              />
            </List.Item>
          )}
        />
      </div>

      <div className="rounded-[1.25rem] border border-slate-100 bg-[#fbfefe] p-4">
        <h3 className="text-lg font-semibold text-slate-900">Conversation</h3>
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
                      {formatDate(entry.timestamp)}
                    </p>
                  ) : null}
                </div>
              );
            })
          ) : (
            <Empty description="Select a thread to view messages." />
          )}
        </div>

        <div className="mt-4 space-y-3">
          <Input.TextArea
            rows={4}
            value={threadText}
            onChange={(event) => setThreadText(event.target.value)}
            placeholder="Write a reply"
            disabled={!selectedThreadId}
          />
          <Button type="primary" onClick={() => void sendMessage()} disabled={!selectedThreadId}>
            Send
          </Button>
        </div>
      </div>
    </div>
  );

  const tabItems = watchOnly
    ? [
        { key: "news", label: "Watching News", children: renderEntityList("news", watchNews) },
        { key: "item", label: "Watching Items", children: renderEntityList("item", watchItems) },
        { key: "brand", label: "Watching Brands", children: renderEntityList("brand", watchBrands) },
        { key: "site", label: "Watching Sites", children: renderEntityList("site", watchSites) },
      ]
    : [
        { key: "stats", label: "Statistics", children: statsGrid },
        { key: "news", label: "Watching News", children: renderEntityList("news", watchNews) },
        { key: "item", label: "Watching Items", children: renderEntityList("item", watchItems) },
        { key: "brand", label: "Watching Brands", children: renderEntityList("brand", watchBrands) },
        { key: "site", label: "Watching Sites", children: renderEntityList("site", watchSites) },
        { key: "message", label: "Messages", children: messageTab },
        {
          key: "posted",
          label: "Posted News",
          children: renderEntityList("news", postedNews),
        },
        {
          key: "request",
          label: "Requests",
          children: (
            <Table<RequestRecord>
              rowKey="pkey"
              loading={tabLoading.request}
              pagination={false}
              dataSource={requests}
              locale={{ emptyText: "No requests yet." }}
              columns={[
                { title: "Type", dataIndex: "type", key: "type" },
                {
                  title: "Status",
                  dataIndex: "completed",
                  key: "completed",
                  render: (value: boolean | undefined) => (value ? "Completed" : "In review"),
                },
                {
                  title: "Description",
                  dataIndex: "description",
                  key: "description",
                  render: (value: string | undefined) => (
                    <p className="m-0 line-clamp-3 max-w-xl text-sm leading-6 text-slate-600">
                      {value ?? "No description provided."}
                    </p>
                  ),
                },
                {
                  title: "Reviewer",
                  dataIndex: "reviewer_comment",
                  key: "reviewer_comment",
                  render: (value: string | null | undefined) =>
                    value && value.trim() ? value : "No reviewer comment yet.",
                },
              ]}
            />
          ),
        },
      ];

  return (
    <section className="space-y-8">
      <PageIntro
        eyebrow={watchOnly ? "Watch" : "Settings"}
        title={watchOnly ? "Price Watch" : "User Settings"}
        description={
          watchOnly
            ? "This footer route now restores the old personal watchlists for news, items, brands, and sites."
            : "This route now restores the old StingyMouse settings surface with profile state, statistics, watchlists, messages, posted news, and requests."
        }
      />

      {!auth.profile && !auth.loading ? (
        <div className="rounded-[1.5rem] border border-dashed border-[#b8dddd] bg-[#f6fbfb] px-6 py-10 text-sm leading-7 text-slate-600">
          Sign in to access this page.
          {" "}
          <Link href="/login" className="font-medium text-[#007c83] underline">
            Open login
          </Link>
        </div>
      ) : auth.loading ? (
        <div className="rounded-[1.5rem] border border-[#d9eeee] bg-white px-6 py-10 text-sm text-slate-600 shadow-[0_20px_50px_rgba(15,23,42,0.07)]">
          Loading your StingyMouse account…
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
                    {readString(profile, "name") ?? "StingyMouse User"}
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    {readString(profile, "email") ?? ""}
                  </p>
                </div>
              </div>

              <div className="mt-6 space-y-4 text-sm text-slate-600">
                <div>
                  <p className="m-0 font-medium text-slate-900">Provider</p>
                  <p className="mt-1">
                    {readString(profile, "provider") ?? "Unknown"}
                  </p>
                </div>
                <div>
                  <p className="m-0 font-medium text-slate-900">Permission</p>
                  <p className="mt-1">
                    {readString(asRecord(profile?.Permission), "name") ?? "User"}
                  </p>
                </div>
                <div>
                  <p className="m-0 font-medium text-slate-900">Notifications</p>
                  <div className="mt-2 flex items-center gap-3">
                    <Switch
                      checked={notificationEnabled}
                      onChange={(checked) => void saveNotification(checked)}
                    />
                    <span>{notificationEnabled ? "Enabled" : "Disabled"}</span>
                  </div>
                </div>
                <div className="rounded-[1rem] bg-[#f6fbfb] p-4">
                  <p className="m-0 text-sm leading-6 text-slate-600">
                    This Next page now uses the same protected backend routes the old
                    React settings page used, but with lighter UI while we finish the
                    form-heavy profile editor.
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
