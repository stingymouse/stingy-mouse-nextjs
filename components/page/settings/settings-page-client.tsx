"use client";

import Image from "next/image";
import Link from "next/link";
import {
  App as AntdApp,
  Avatar,
  Button,
  Empty,
  Input,
  Select,
  Switch,
  Table,
  Modal,
  Checkbox,
  Tag,
  type CheckboxChangeEvent,
} from "antd";
import React from "react";
import { Tooltip } from "antd";
import { PlusOutlined, InfoCircleOutlined, CheckOutlined, CloseOutlined } from "@ant-design/icons";

import { AppButtonLink } from "@/components/page/shared/app-button-link";
import { MarkdownContent } from "@/components/page/shared/markdown-content";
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
  EntityKind,
  EntityRecord,
  resolveEntityDate,
  resolveEntityId,
  resolveEntityImage,
  resolveEntityTitle,
} from "@/lib/stingy-mouse-api";

type SettingsPageClientProps = {
  initialTab: string;
  initialSelectedWatchItemId?: string | null;
  initialSelectedWatchItemSubTab?: string | null;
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

type ActivityRecord = Record<string, unknown>;
type ProfileRecord = Record<string, unknown> | null;
type LoadingSetter = (key: string, next: boolean) => void;

type UserType = {
  pkey: string;
  name: string | null;
};

type StateTax = {
  pkey: string;
  name: string | null;
  state_rate: number;
  average_local_rate: number;
};

type CountResponse<T> = {
  data?: T;
  totalCount?: number | null;
};

type TabCountKey = "news" | "item" | "brand" | "site" | "message" | "posted" | "request";
type ActivityTypeKey =
  | "watch"
  | "priceAlert"
  | "reaction"
  | "message"
  | "request"
  | "rating"
  | "comment"
  | "experience"
  | "vote"
  | "other";

type ProfileFormState = {
  sourceKey: string;
  name: string;
  email: string;
  specialOccupation: string | null;
  selectedState: string | null;
  dirty: boolean;
};

type UploadUrlResponse = {
  data?: string;
};

const FALLBACK_USER_TYPES: UserType[] = [
  { pkey: "student", name: "Student" },
  { pkey: "teacher", name: "Teacher" },
  { pkey: "senior", name: "Senior Citizen" },
  { pkey: "veteran", name: "Veteran" },
  { pkey: "military", name: "Military Personnel" },
];

const FALLBACK_STATE_TAXES: StateTax[] = [
  { pkey: "ca", name: "California", state_rate: 7.25, average_local_rate: 1.5 },
  { pkey: "ny", name: "New York", state_rate: 4, average_local_rate: 4 },
  { pkey: "tx", name: "Texas", state_rate: 6.25, average_local_rate: 2 },
  { pkey: "fl", name: "Florida", state_rate: 6, average_local_rate: 1.5 },
];

function asRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === "object" && value ? (value as Record<string, unknown>) : null;
}

function readString(record: Record<string, unknown> | null, key: string) {
  const value = record?.[key];
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function normalizeStateValue(rawState: string | null, states: StateTax[]) {
  if (!rawState) {
    return null;
  }

  const matchedByPkey = states.find((state) => state.pkey === rawState);
  if (matchedByPkey) {
    return matchedByPkey.pkey;
  }

  const matchedByName = states.find((state) => state.name === rawState);
  if (matchedByName) {
    return matchedByName.pkey;
  }

  return rawState;
}

function buildOptionsKey(items: Array<{ pkey: string; name: string | null }>) {
  return items.map((item) => `${item.pkey}:${item.name ?? ""}`).join("|");
}

function readBooleanLike(record: Record<string, unknown> | null, key: string) {
  const value = record?.[key];
  return value === true || value === 1 || value === "1";
}

function resolveActivityEntity(record: Record<string, unknown> | null) {
  const entity = asRecord(record?.Entity);
  return (
    asRecord(entity?.News) ??
    asRecord(entity?.Item) ??
    asRecord(entity?.Brand) ??
    asRecord(entity?.Site)
  );
}

function resolveActivityEntityTarget(record: Record<string, unknown> | null): {
  kind: EntityKind;
  entity: EntityRecord;
} | null {
  const entity = asRecord(record?.Entity);
  const news = asRecord(entity?.News);
  if (news) {
    return { kind: "news", entity: news };
  }

  const item = asRecord(entity?.Item);
  if (item) {
    return { kind: "item", entity: item };
  }

  const brand = asRecord(entity?.Brand);
  if (brand) {
    return { kind: "brand", entity: brand };
  }

  const site = asRecord(entity?.Site);
  if (site) {
    return { kind: "site", entity: site };
  }

  return null;
}

function resolveDetailHref(kind: EntityKind, entity: EntityRecord) {
  const entityId = resolveEntityId(entity, "");
  if (!entityId) {
    return null;
  }

  const basePath =
    kind === "news"
      ? "/news-detail"
      : kind === "item"
        ? "/item-detail"
        : kind === "brand"
          ? "/brand-detail"
          : "/site-detail";

  return `${basePath}/${encodeURIComponent(entityId)}`;
}

function resolveActivityHref(activity: ActivityRecord) {
  const entityType = readString(activity, "entity_type");

  if (entityType === "w") {
    const watch = asRecord(activity.User_watch);
    const target = resolveActivityEntityTarget(watch);
    return target ? resolveDetailHref(target.kind, target.entity) : null;
  }

  if (entityType === "p") {
    const notification = asRecord(activity.User_price_notification);
    const item = asRecord(notification?.Item);
    const itemId = item ? resolveEntityId(item, "") : "";
    return itemId ? `/settings/item/${encodeURIComponent(itemId)}/notification` : null;
  }

  if (entityType === "l") {
    const moodActivity = asRecord(activity.User_mood_foreign_activity);
    if (moodActivity) {
      const nestedActivity = asRecord(moodActivity.Activity);
      const nestedComment = asRecord(nestedActivity?.User_comment);
      const nestedRating = asRecord(nestedActivity?.User_rating);
      const target =
        resolveActivityEntityTarget(nestedComment) ?? resolveActivityEntityTarget(nestedRating);
      return target ? resolveDetailHref(target.kind, target.entity) : null;
    }

    const moodEntity = asRecord(activity.User_mood_foreign_entity);
    const target = resolveActivityEntityTarget(moodEntity);
    return target ? resolveDetailHref(target.kind, target.entity) : null;
  }

  if (entityType === "m") {
    const userMessage = asRecord(activity.User_message);
    const receiver = asRecord(userMessage?.User_UserToUser_message_receiver_id);
    const receiverId = readString(receiver, "pkey");
    return receiverId ? `/user/${encodeURIComponent(receiverId)}` : null;
  }

  if (entityType === "q") {
    return "/settings/request";
  }

  if (entityType === "r") {
    const rating = asRecord(activity.User_rating);
    const target = resolveActivityEntityTarget(rating);
    return target ? resolveDetailHref(target.kind, target.entity) : null;
  }

  if (entityType === "c") {
    const comment = asRecord(activity.User_comment);
    const target = resolveActivityEntityTarget(comment);
    return target ? resolveDetailHref(target.kind, target.entity) : null;
  }

  if (entityType === "e") {
    const experience = asRecord(activity.User_entity_experience);
    const target = resolveActivityEntityTarget(experience);
    return target ? resolveDetailHref(target.kind, target.entity) : null;
  }

  if (entityType === "v") {
    const vote = asRecord(activity.User_vote_expire);
    const news = asRecord(asRecord(vote?.Entity)?.News);
    return news ? resolveDetailHref("news", news) : null;
  }

  return null;
}

function readTotalCount(payload: { totalCount?: unknown } | null | undefined) {
  const value = payload?.totalCount;
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }
  if (typeof value === "string") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

function formatTabLabel(label: string, count?: number | null) {
  return typeof count === "number" ? `${label} (${count.toLocaleString()})` : label;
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

  if (entityType === "l") {
    const moodActivity = asRecord(activity.User_mood_foreign_activity);
    const moodEntity = asRecord(activity.User_mood_foreign_entity);

    if (moodActivity) {
      const nestedActivity = asRecord(moodActivity.Activity);
      const nestedComment = asRecord(nestedActivity?.User_comment);
      const nestedRating = asRecord(nestedActivity?.User_rating);
      const relatedEntity =
        resolveActivityEntity(nestedComment) ?? resolveActivityEntity(nestedRating);
      const moodPositive = readBooleanLike(moodActivity, "mood");

      if (nestedComment) {
        return relatedEntity
          ? (moodPositive ? messages.likedCommentOn : messages.dislikedCommentOn).replace(
              "{entity}",
              resolveEntityTitle(relatedEntity, "entity"),
            )
          : moodPositive
            ? messages.likedComment
            : messages.dislikedComment;
      }

      if (nestedRating) {
        const hasReview = typeof nestedRating.review === "string";
        if (hasReview) {
          return relatedEntity
            ? (moodPositive ? messages.likedReviewOn : messages.dislikedReviewOn).replace(
                "{entity}",
                resolveEntityTitle(relatedEntity, "entity"),
              )
            : moodPositive
              ? messages.likedReview
              : messages.dislikedReview;
        }

        return relatedEntity
          ? (moodPositive ? messages.likedRatingOn : messages.dislikedRatingOn).replace(
              "{entity}",
              resolveEntityTitle(relatedEntity, "entity"),
            )
          : moodPositive
            ? messages.likedRating
            : messages.dislikedRating;
      }
    }

    if (moodEntity) {
      const targetEntity = resolveActivityEntity(moodEntity);
      const moodPositive = readBooleanLike(moodEntity, "mood");

      return targetEntity
        ? (moodPositive ? messages.likedEntity : messages.unlikedEntity).replace(
            "{entity}",
            resolveEntityTitle(targetEntity, "entity"),
          )
        : moodPositive
          ? messages.likedAnEntity
          : messages.unlikedAnEntity;
    }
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

function getActivityTypeKey(activity: ActivityRecord): ActivityTypeKey {
  const entityType = readString(activity, "entity_type");

  if (entityType === "w") {
    return "watch";
  }

  if (entityType === "p") {
    return "priceAlert";
  }

  if (entityType === "l") {
    return "reaction";
  }

  if (entityType === "m") {
    return "message";
  }

  if (entityType === "q") {
    return "request";
  }

  if (entityType === "r") {
    return "rating";
  }

  if (entityType === "c") {
    return "comment";
  }

  if (entityType === "e") {
    return "experience";
  }

  if (entityType === "v") {
    return "vote";
  }

  return "other";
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
    return (
      <div className="flex min-h-[320px] items-center justify-center rounded-[1.25rem] border border-slate-100 bg-[#fbfefe]">
        <Empty description={messages.watchList.empty} />
      </div>
    );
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
                  <>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={image} alt={title} className="h-full w-full object-cover" />
                  </>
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
  initialSelectedWatchItemId = null,
  initialSelectedWatchItemSubTab = null,
  watchOnly = false,
}: SettingsPageClientProps) {
  const { message: antdMessage } = AntdApp.useApp();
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
  const profileFormMessages = settingsMessages.profileForm;
  const feedbackModalMessages = settingsMessages.feedbackModal;
  const deleteAccountModalMessages = settingsMessages.deleteAccountModal;
  const profile = asRecord(auth.profile);
  const profileId = getProfileId(profile);
  const [activeTab, setActiveTab] = React.useState(initialTab);
  const selectedWatchItemId = initialSelectedWatchItemId ?? null;
  const selectedWatchItemSubTab = initialSelectedWatchItemSubTab ?? null;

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
  const [tabCounts, setTabCounts] = React.useState<Record<TabCountKey, number | null>>({
    news: null,
    item: null,
    brand: null,
    site: null,
    message: null,
    posted: null,
    request: null,
  });
  const [threadText, setThreadText] = React.useState("");
  const [notificationOverride, setNotificationOverride] = React.useState<boolean | null>(null);
  const [tabLoading, setTabLoading] = React.useState<Record<string, boolean>>({});
  const [userTypes, setUserTypes] = React.useState<UserType[]>(FALLBACK_USER_TYPES);
  const [stateTaxes, setStateTaxes] = React.useState<StateTax[]>(FALLBACK_STATE_TAXES);
  const profileNotificationEnabled =
    profile?.notification === 1 || profile?.notification === "1" || profile?.notification === true;
  const emailVerified = readBooleanLike(profile, "email_verified");
  const notificationEnabled = notificationOverride ?? profileNotificationEnabled;

  const profileName = readString(profile, "name") ?? "";
  const profileEmail = readString(profile, "email") ?? "";
  const profileSpecialOccupation = readString(profile, "type") ?? null;
  const profileState = readString(profile, "state") ?? null;
  const initialProfileFormState: ProfileFormState = {
    sourceKey: JSON.stringify([
      profileId,
      profileName,
      profileEmail,
      profileSpecialOccupation,
      profileState,
      buildOptionsKey(stateTaxes),
    ]),
    name: profileName,
    email: profileEmail,
    specialOccupation: profileSpecialOccupation,
    selectedState: normalizeStateValue(profileState, stateTaxes),
    dirty: false,
  };
  const [profileForm, setProfileForm] = React.useState<ProfileFormState>(initialProfileFormState);
  const currentProfileForm =
    profileForm.sourceKey === initialProfileFormState.sourceKey
      ? profileForm
      : initialProfileFormState;
  const {
    name,
    email,
    specialOccupation,
    selectedState,
  } = currentProfileForm;
  const nameChanged = name !== profileName;
  const [feedbackModalVisible, setFeedbackModalVisible] = React.useState(false);
  const [deleteAccountModalVisible, setDeleteAccountModalVisible] = React.useState(false);
  const [feedbackCategory, setFeedbackCategory] = React.useState("");
  const [feedbackContent, setFeedbackContent] = React.useState("");
  const [deleteReason, setDeleteReason] = React.useState("");
  const [profileUploadLoading, setProfileUploadLoading] = React.useState(false);
  const [nameSaveLoading, setNameSaveLoading] = React.useState(false);
  const profileUploadInputRef = React.useRef<HTMLInputElement | null>(null);
  
  const selectedWatchItem = selectedWatchItemId
    ? watchItems.find((item) => resolveEntityId(item) === selectedWatchItemId) ?? null
    : null;

  const selectedWatchItemPanel = selectedWatchItem ? (
    <div className="rounded-[1.25rem] border border-slate-100 bg-[#eef7fb] p-4">
      <div className="flex flex-col gap-4 md:flex-row md:items-center">
        <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-3xl bg-[#dff5f4]">
          {resolveEntityImage(selectedWatchItem) ? (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={resolveEntityImage(selectedWatchItem)}
              alt={resolveEntityTitle(selectedWatchItem, "Selected item")}
              className="h-full w-full object-cover"
            />
            </>
          ) : (
            <span className="text-xs uppercase tracking-[0.18em] text-slate-400">
              No image
            </span>
          )}
        </div>
        <div className="min-w-0">
          <h3 className="text-lg font-semibold text-slate-900">
            {resolveEntityTitle(selectedWatchItem, "Selected item")}
          </h3>
          <p className="mt-2 text-sm text-slate-500">
            {formatDate(resolveEntityDate(selectedWatchItem), locale) ?? ""}
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <AppButtonLink href={`/item-detail/${encodeURIComponent(selectedWatchItemId ?? "")}`}>
              {settingsMessages.itemCta}
            </AppButtonLink>
            {selectedWatchItemSubTab ? (
              <span className="rounded-full bg-white px-3 py-1 text-xs font-medium text-slate-600 shadow-sm">
                {selectedWatchItemSubTab}
              </span>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  ) : null;

  const targetState = stateTaxes.find((r) => r.pkey === selectedState);
  function updateProfileForm(updater: (current: ProfileFormState) => ProfileFormState) {
    setProfileForm((current) => {
      const base =
        current.sourceKey === initialProfileFormState.sourceKey
          ? current
          : initialProfileFormState;
      return updater(base);
    });
  }

  const setTabCount = React.useCallback((key: TabCountKey, count: number | null) => {
    setTabCounts((current) => (
      current[key] === count
        ? current
        : { ...current, [key]: count }
    ));
  }, []);

  const setLoading = React.useCallback((key: string, next: boolean) => {
    setTabLoading((current) => ({ ...current, [key]: next }));
  }, []);

  const loadStats = React.useEffectEvent(async () => {
    if (!profileId) {
      return;
    }

    setLoading("stats", true);
    try {
      const activityResponse = await fetchBackendWithAuth<{ data?: ActivityRecord[] }>("/user/activities", {
        method: "POST",
        body: JSON.stringify({
          offset: 0,
          num: 20,
          orderField: "timestamp",
          orderBy: "desc",
          getTotalCount: true,
          id: profileId,
        }),
      });

      setActivities(unwrapBackendData(activityResponse) ?? []);
    } catch (error) {
      console.error(error);
      antdMessage.error(statsLoadErrorMessage);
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
      const response = await fetchBackendWithAuth<CountResponse<EntityRecord[]>>(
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
      setTabCount(key, readTotalCount(response) ?? items.length);
      if (key === "news") setWatchNews(items);
      if (key === "item") setWatchItems(items);
      if (key === "brand") setWatchBrands(items);
      if (key === "site") setWatchSites(items);
    } catch (error) {
      console.error(error);
      antdMessage.error(`${watchListLoadErrorPrefix} ${key}.`);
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
      setTabCount("message", nextThreads.length);
      if (!selectedThreadId && nextThreads[0]?.pkey) {
        setSelectedThreadId(nextThreads[0].pkey);
      }
    } catch (error) {
      console.error(error);
      antdMessage.error(loadThreadsErrorMessage);
    } finally {
      setLoading("message", false);
    }
  });

  const loadPostedNews = React.useEffectEvent(async () => {
    setLoading("posted", true);
    try {
      const response = await fetchBackendWithAuth<CountResponse<EntityRecord[]>>(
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
      const nextPostedNews = unwrapBackendData(response) ?? [];
      setPostedNews(nextPostedNews);
      setTabCount("posted", readTotalCount(response) ?? nextPostedNews.length);
    } catch (error) {
      console.error(error);
      antdMessage.error(postedNewsLoadErrorMessage);
    } finally {
      setLoading("posted", false);
    }
  });

  const loadRequests = React.useEffectEvent(async () => {
    setLoading("request", true);
    try {
      const response = await fetchBackendWithAuth<CountResponse<RequestRecord[]>>(
        "/request/get",
      );
      const nextRequests = unwrapBackendData(response) ?? [];
      setRequests(nextRequests);
      setTabCount("request", readTotalCount(response) ?? nextRequests.length);
    } catch (error) {
      console.error(error);
      antdMessage.error(requestsLoadErrorMessage);
    } finally {
      setLoading("request", false);
    }
  });

  React.useEffect(() => {
    const timeoutId = window.setTimeout(async () => {
      try {
        const [userTypeResponse, stateTaxResponse] = await Promise.all([
          fetchBackendWithAuth<{ data?: UserType[] }>("/user-type/"),
          fetchBackendWithAuth<{ data?: StateTax[] }>("/state-sales-tax/"),
        ]);

        const nextUserTypes = unwrapBackendData(userTypeResponse);
        const nextStateTaxes = unwrapBackendData(stateTaxResponse);

        if (nextUserTypes?.length) {
          setUserTypes(nextUserTypes);
        }

        if (nextStateTaxes?.length) {
          setStateTaxes(nextStateTaxes);
        }
      } catch (error) {
        console.error(error);
      }
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, []);

  React.useEffect(() => {
    if (!profileId) {
      return;
    }

    const timeoutId = window.setTimeout(async () => {
      try {
        const [
          watchNewsResponse,
          watchItemResponse,
          watchBrandResponse,
          watchSiteResponse,
          postedNewsResponse,
          messageThreadsResponse,
          requestsResponse,
        ] = await Promise.all([
          fetchBackendWithAuth<CountResponse<EntityRecord[]>>("/user-watch/watch-news", {
            method: "POST",
            body: JSON.stringify({
              offset: 0,
              num: 1,
              orderField: "created_at",
              orderBy: "desc",
              getTotalCount: true,
            }),
          }),
          fetchBackendWithAuth<CountResponse<EntityRecord[]>>("/user-watch/watch-item", {
            method: "POST",
            body: JSON.stringify({
              offset: 0,
              num: 1,
              orderField: "updated_at",
              orderBy: "desc",
              getTotalCount: true,
            }),
          }),
          fetchBackendWithAuth<CountResponse<EntityRecord[]>>("/user-watch/watch-brand", {
            method: "POST",
            body: JSON.stringify({
              offset: 0,
              num: 1,
              orderField: "updated_at",
              orderBy: "desc",
              getTotalCount: true,
            }),
          }),
          fetchBackendWithAuth<CountResponse<EntityRecord[]>>("/user-watch/watch-site", {
            method: "POST",
            body: JSON.stringify({
              offset: 0,
              num: 1,
              orderField: "updated_at",
              orderBy: "desc",
              getTotalCount: true,
            }),
          }),
          fetchBackendWithAuth<CountResponse<EntityRecord[]>>("/user/posted-news", {
            method: "POST",
            body: JSON.stringify({
              offset: 0,
              num: 1,
              orderField: "created_at",
              orderBy: "desc",
              getTotalCount: true,
            }),
          }),
          fetchBackendWithAuth<{ data?: MessageThread[] }>("/user-message/threads"),
          fetchBackendWithAuth<CountResponse<RequestRecord[]>>("/request/get"),
        ]);

        setTabCount(
          "news",
          readTotalCount(watchNewsResponse) ?? unwrapBackendData(watchNewsResponse)?.length ?? 0,
        );
        setTabCount(
          "item",
          readTotalCount(watchItemResponse) ?? unwrapBackendData(watchItemResponse)?.length ?? 0,
        );
        setTabCount(
          "brand",
          readTotalCount(watchBrandResponse) ?? unwrapBackendData(watchBrandResponse)?.length ?? 0,
        );
        setTabCount(
          "site",
          readTotalCount(watchSiteResponse) ?? unwrapBackendData(watchSiteResponse)?.length ?? 0,
        );
        setTabCount(
          "posted",
          readTotalCount(postedNewsResponse) ?? unwrapBackendData(postedNewsResponse)?.length ?? 0,
        );
        setTabCount("message", unwrapBackendData(messageThreadsResponse)?.length ?? 0);
        setTabCount(
          "request",
          readTotalCount(requestsResponse) ?? unwrapBackendData(requestsResponse)?.length ?? 0,
        );
      } catch (error) {
        console.error(error);
      }
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, [profileId, setTabCount]);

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
          message: antdMessage,
          loadConversationErrorMessage,
        });
      }, 0);

      return () => window.clearTimeout(timeoutId);
    }
  }, [loadConversationErrorMessage, antdMessage, selectedThreadId, setLoading]);

  async function saveNotification(checked: boolean) {
    setNotificationOverride(checked);

    try {
      await fetchBackendWithAuth("/user/notification", {
        method: "PUT",
        body: JSON.stringify({
          notification: checked ? 1 : 0,
        }),
      });
      antdMessage.success(notificationsUpdatedMessage);
    } catch (error) {
      console.error(error);
      setNotificationOverride(null);
      antdMessage.error(notificationsUpdateErrorMessage);
    }
  }

  const saveLocale = React.useCallback(
    (nextLocale: SupportedLocale) => {
      setLocale(nextLocale);
      antdMessage.success(getCommonMessages(nextLocale).settings.languageUpdated);
    },
    [antdMessage, setLocale],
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
        message: antdMessage,
        loadConversationErrorMessage,
      });
      antdMessage.success(sendSuccessMessage);
    } catch (error) {
      console.error(error);
      antdMessage.error(sendErrorMessage);
    }
  }

  async function saveProfilePatch(
    payload: Record<string, unknown>,
    rollback?: () => void,
  ) {
    try {
      await fetchBackendWithAuth("/user/profile", {
        method: "PUT",
        body: JSON.stringify(payload),
      });
      antdMessage.success(settingsMessages.profileUpdated);
    } catch (error) {
      console.error(error);
      rollback?.();
      antdMessage.error(settingsMessages.profileUpdateFailed);
    }
  }

  async function handleNameSave() {
    const trimmedName = name.trim();
    if (!trimmedName) {
      antdMessage.error(settingsMessages.nameRequired);
      return;
    }

    setNameSaveLoading(true);

    try {
      await fetchBackendWithAuth("/user/profile", {
        method: "PUT",
        body: JSON.stringify({
          name: trimmedName,
        }),
      });
      await auth.refreshProfile();
      antdMessage.success(settingsMessages.profileUpdated);
    } catch (error) {
      console.error(error);
      antdMessage.error(settingsMessages.profileUpdateFailed);
    } finally {
      setNameSaveLoading(false);
    }
  }

  function handleNameDiscard() {
    updateProfileForm((current) => ({
      ...current,
      name: profileName,
      dirty: false,
    }));
  }

  async function handleProfileImageSelection(
    event: React.ChangeEvent<HTMLInputElement>,
  ) {
    const file = event.target.files?.[0];
    event.target.value = "";

    if (!file) {
      return;
    }

    const isSupportedType =
      file.type === "image/jpeg" || file.type === "image/png";
    if (!isSupportedType) {
      antdMessage.error(settingsMessages.imageTypeError);
      return;
    }

    const isUnderLimit = file.size / 1024 / 1024 < 2;
    if (!isUnderLimit) {
      antdMessage.error(settingsMessages.imageSizeError);
      return;
    }

    const extension = file.name.split(".").pop()?.toLowerCase();
    if (!extension) {
      antdMessage.error(settingsMessages.imageExtensionError);
      return;
    }

    setProfileUploadLoading(true);

    try {
      const uploadUrlResponse = await fetchBackendWithAuth<UploadUrlResponse>(
        "/user/profile-image-upload-url",
        {
          method: "POST",
          body: JSON.stringify({
            image: {
              extension,
              filetype: file.type,
            },
          }),
        },
      );

      const uploadUrl = unwrapBackendData(uploadUrlResponse);
      if (!uploadUrl) {
        throw new Error(settingsMessages.imageUploadUrlError);
      }

      const uploadResponse = await fetch(uploadUrl, {
        method: "PUT",
        mode: "cors",
        body: file,
        headers: {
          "Content-Type": file.type,
        },
      });

      if (!uploadResponse.ok) {
        throw new Error(`${uploadResponse.status} ${uploadResponse.statusText}`);
      }

      const publicUrl = new URL(uploadUrl);
      const profileImageUrl = `${publicUrl.protocol}//${publicUrl.host}${publicUrl.pathname}`;

      await fetchBackendWithAuth("/user/profile", {
        method: "PUT",
        body: JSON.stringify({
          icon: profileImageUrl,
        }),
      });

      await auth.refreshProfile();
      antdMessage.success(settingsMessages.imageUpdated);
    } catch (error) {
      console.error(error);
      antdMessage.error(settingsMessages.imageUpdateFailed);
    } finally {
      setProfileUploadLoading(false);
    }
  }

  function handleFeedbackSubmit() {
    // Submit feedback via API
    fetchBackendWithAuth("/request/feedback", {
      method: "POST",
      body: JSON.stringify({
        category: feedbackCategory,
        feedback: feedbackContent,
      }),
    }).then(() => {
      antdMessage.info(feedbackModalMessages.success, 3000);
      setFeedbackModalVisible(false);
      setFeedbackCategory("");
      setFeedbackContent("");
    }).catch(() => {
      antdMessage.info(feedbackModalMessages.failure, 3000);
    });
  }

  function handleDeleteAccountSubmit() {
    // Submit delete account request via API
    fetchBackendWithAuth("/request/delete-account", {
      method: "POST",
      body: JSON.stringify({
        reason: deleteReason,
      }),
    }).then(() => {
      antdMessage.info(deleteAccountModalMessages.success, 5000);
      setDeleteAccountModalVisible(false);
      setDeleteReason("");
    }).catch(() => {
      antdMessage.info(deleteAccountModalMessages.failure, 3000);
    });
  }

function handleNewsletterToggle(e: CheckboxChangeEvent) {
  // Update newsletter preference
  fetchBackendWithAuth("/user/newsletter", {
    method: "PUT",
    body: JSON.stringify({ newsletter: e.target.checked ? 1 : 0 }),
  }).catch(console.error);
}

function getActivityRowKey(record: ActivityRecord) {
  const directKey =
    (typeof record.pkey === "string" && record.pkey) ||
    (typeof record.id === "string" && record.id) ||
    (typeof record.uuid === "string" && record.uuid);

  if (directKey) {
    return directKey;
  }

  const timestamp =
    (typeof record.timestamp === "string" && record.timestamp) ||
    (typeof record.created_at === "string" && record.created_at) ||
    "unknown-time";
  const type =
    (typeof record.type === "string" && record.type) ||
    (typeof record.activity_type === "string" && record.activity_type) ||
    "activity";
  const target =
    (typeof record.entity_id === "string" && record.entity_id) ||
    (typeof record.target_id === "string" && record.target_id) ||
    "unknown-target";

  return `${type}-${target}-${timestamp}`;
}

  const statsGrid = (
    <div className="space-y-6">
      <div className="rounded-[1.25rem] border border-slate-100 bg-[#fbfefe] p-5">
        <h3 className="text-lg font-semibold text-slate-900">{settingsMessages.stats.recentActivities}</h3>
        <div className="mt-4">
          <Table<ActivityRecord>
            rowKey={getActivityRowKey}
            loading={tabLoading.stats}
            pagination={{ pageSize: 10, hideOnSinglePage: true }}
            dataSource={activities}
            locale={{ emptyText: settingsMessages.stats.empty }}
            columns={[
              {
                title: settingsMessages.activities.time,
                dataIndex: "timestamp",
                key: "timestamp",
                width: 220,
                render: (value: unknown) => (
                  <span className="text-sm text-slate-600">
                    {formatDate(value, locale) ?? settingsMessages.unknownDate}
                  </span>
                ),
              },
              {
                title: settingsMessages.activities.type,
                key: "type",
                width: 180,
                filters: [
                  { text: settingsMessages.activities.types.watch, value: "watch" },
                  { text: settingsMessages.activities.types.priceAlert, value: "priceAlert" },
                  { text: settingsMessages.activities.types.reaction, value: "reaction" },
                  { text: settingsMessages.activities.types.message, value: "message" },
                  { text: settingsMessages.activities.types.request, value: "request" },
                  { text: settingsMessages.activities.types.rating, value: "rating" },
                  { text: settingsMessages.activities.types.comment, value: "comment" },
                  { text: settingsMessages.activities.types.experience, value: "experience" },
                  { text: settingsMessages.activities.types.vote, value: "vote" },
                  { text: settingsMessages.activities.types.other, value: "other" },
                ],
                onFilter: (value, record) => getActivityTypeKey(record) === value,
                render: (_: unknown, record) => {
                  const typeKey = getActivityTypeKey(record);
                  const typeLabelMap = settingsMessages.activities.types;
                  return (
                    <Tag color="cyan">
                      {typeLabelMap[typeKey]}
                    </Tag>
                  );
                },
              },
              {
                title: settingsMessages.activities.activity,
                key: "activity",
                render: (_: unknown, record) => {
                  const activityText = describeActivity(record, settingsMessages.activities);
                  const activityHref = resolveActivityHref(record);
                  const content = (
                    <div className="line-clamp-2 text-sm font-medium leading-6 text-slate-900">
                      {activityText}
                    </div>
                  );
                  return (
                    <Tooltip title={activityText}>
                      {activityHref ? (
                        <Link
                          href={activityHref}
                          data-nav-link="true"
                          className="block text-inherit no-underline transition hover:text-[#007c83]"
                        >
                          {content}
                        </Link>
                      ) : (
                        content
                      )}
                    </Tooltip>
                  );
                },
              },
            ]}
          />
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

  // Profile settings content - from legacy
  const profileSettings = (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-[240px_1fr]">
        {/* Left column: Avatar and member info */}
        <div className="space-y-4">
          <div className="flex justify-center">
            <div className="flex flex-col items-center gap-3">
              <input
                ref={profileUploadInputRef}
                type="file"
                accept="image/jpeg,image/png"
                className="hidden"
                onChange={(event) => void handleProfileImageSelection(event)}
              />
              <button
                type="button"
                onClick={() => profileUploadInputRef.current?.click()}
                className="group relative h-48 w-48 cursor-pointer overflow-hidden rounded-[2rem] border border-[#d9eeee] bg-white shadow-[0_16px_40px_rgba(15,23,42,0.06)] transition hover:border-[#9dd8d8]"
              >
                {readString(profile, "icon") ? (
                  <>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={readString(profile, "icon") ?? ""}
                      alt={readString(profile, "name") ?? "Profile image"}
                      className="h-full w-full object-cover transition-opacity duration-300 group-hover:opacity-20"
                    />
                  </>
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-[linear-gradient(180deg,#ffffff,#eef8f8)] transition-opacity duration-300 group-hover:opacity-20">
                    <Avatar size={120}>
                      {(readString(profile, "name") ?? readString(profile, "email") ?? "U").charAt(0).toUpperCase()}
                    </Avatar>
                  </div>
                )}

                <div className="pointer-events-none absolute inset-0 flex cursor-pointer flex-col items-center justify-center bg-white/70 text-[#007c83] opacity-0 transition-opacity duration-300 group-hover:opacity-100">
                  <PlusOutlined className="text-2xl" />
                  <span className="mt-3 text-sm font-semibold">{settingsMessages.uploadModify}</span>
                </div>

                {profileUploadLoading ? (
                  <div className="absolute inset-0 z-10 flex items-center justify-center bg-white/90 text-sm font-semibold text-[#007c83]">
                    {settingsMessages.uploading}
                  </div>
                ) : null}
              </button>
              <p className="text-center text-xs text-slate-500">
                {settingsMessages.imageUploadHint}
              </p>
            </div>
          </div>
          
          <div className="text-center">
            <p className="text-sm text-slate-600">
              {settingsMessages.memberSince}: <strong>{formatDate(readString(profile, "created_at"), locale, { month: "short", year: "numeric" })}</strong>
            </p>
          <div className="mt-2 space-y-2">
            <div>
              <Tag color={emailVerified ? "success" : "error"}>
                {emailVerified ? settingsMessages.emailVerified : settingsMessages.emailNotVerified}
              </Tag>
            </div>
            <div className="text-left text-sm text-slate-600">
              <div>
                <span className="font-medium text-slate-900">{settingsMessages.provider}:</span>
                <span className="ml-2">{readString(profile, "provider") ?? settingsMessages.providerUnknown}</span>
              </div>
              <div>
                <span className="font-medium text-slate-900">{settingsMessages.permission}:</span>
                <span className="ml-2">{readString(asRecord(profile?.Permission), "name") ?? settingsMessages.permissionUser}</span>
              </div>
              <div>
                <span className="font-medium text-slate-900">{settingsMessages.lastSignedIn}:</span>
                <span className="ml-2">
                  {formatDate(readString(profile, "last_signed_in_time"), locale, { dateStyle: "long" }) ?? settingsMessages.unknownDate}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

        {/* Right column: Profile form */}
        <div className="flex h-full flex-col">
          <div className="space-y-4">
            <div className="grid gap-4 md:grid-cols-3">
              {/* Name input */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  {profileFormMessages.name}
                  <Tooltip title={profileFormMessages.nameTooltip}>
                    <InfoCircleOutlined className="ml-1 text-slate-400 cursor-help" />
                  </Tooltip>
                </label>
                <div className="flex items-center gap-2">
                  <Input 
                    value={name}
                    onChange={(e) => {
                      updateProfileForm((current) => ({
                        ...current,
                        name: e.target.value,
                        dirty: true,
                      }));
                    }}
                    placeholder={profileFormMessages.namePlaceholder}
                  />
                  {nameChanged ? (
                    <>
                      <Button
                        type="primary"
                        size="small"
                        icon={<CheckOutlined />}
                        loading={nameSaveLoading}
                        onClick={() => void handleNameSave()}
                      />
                      <Button
                        size="small"
                        icon={<CloseOutlined />}
                        disabled={nameSaveLoading}
                        onClick={handleNameDiscard}
                      />
                    </>
                  ) : null}
                </div>
              </div>

              {/* Email input (disabled) */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  {profileFormMessages.email}
                  <Tooltip title={profileFormMessages.emailTooltip}>
                    <InfoCircleOutlined className="ml-1 text-slate-400 cursor-help" />
                  </Tooltip>
                </label>
                <Input value={email} disabled />
              </div>

              {/* Special Occupation */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  {profileFormMessages.occupation}
                  <Tooltip title={profileFormMessages.occupationTooltip}>
                    <InfoCircleOutlined className="ml-1 text-slate-400 cursor-help" />
                  </Tooltip>
                </label>
                <Select 
                  value={specialOccupation}
                  onChange={(value) => {
                    const previousValue = specialOccupation;
                    const nextValue = value ?? null;
                    updateProfileForm((current) => ({
                      ...current,
                      specialOccupation: nextValue,
                    }));
                    void saveProfilePatch(
                      { type: nextValue },
                      () => {
                        updateProfileForm((current) => ({
                          ...current,
                          specialOccupation: previousValue,
                        }));
                      },
                    );
                  }}
                  allowClear
                  placeholder={profileFormMessages.occupationPlaceholder}
                  className="w-full"
                  style={{ minHeight: '42px' }}
                >
                  {userTypes.map((type) => (
                    <Select.Option key={type.pkey} value={type.pkey}>{type.name ?? type.pkey}</Select.Option>
                  ))}
                </Select>
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-3">
              {/* Language select */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  {settingsMessages.language}
                  <Tooltip title={profileFormMessages.languageTooltip}>
                    <InfoCircleOutlined className="ml-1 text-slate-400 cursor-help" />
                  </Tooltip>
                </label>
                <Select<SupportedLocale>
                  value={locale}
                  onChange={saveLocale}
                  className="w-full"
                  style={{ minHeight: '42px' }}
                  options={SUPPORTED_LOCALES.map((entry) => ({
                    value: entry.value,
                    label: entry.label,
                  }))}
                />
              </div>

              {/* Include Sales Tax */}
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  {profileFormMessages.includeTax}
                  <Tooltip title={
                    <div>
                      <p>{profileFormMessages.includeTaxTooltip}</p>
                      {selectedState && targetState && (
                        <div className="mt-2">
                          <strong>{targetState.name}:</strong>
                          <table className="mt-1 text-xs">
                            <tbody>
                              <tr>
                                <td>{profileFormMessages.stateTax}:</td>
                                <td>{targetState.state_rate}%</td>
                              </tr>
                              <tr>
                                <td>{profileFormMessages.avgLocal}:</td>
                                <td>{targetState.average_local_rate}%</td>
                              </tr>
                              <tr>
                                <td>{profileFormMessages.total}:</td>
                                <td>{(targetState.state_rate + targetState.average_local_rate)}%</td>
                              </tr>
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  }>
                    <InfoCircleOutlined className="ml-1 cursor-help text-slate-400" />
                  </Tooltip>
                </label>
                <Select
                  value={selectedState}
                  onChange={(value) => {
                    const previousSelectedState = selectedState;
                    const nextValue = value ?? null;
                    updateProfileForm((current) => ({
                      ...current,
                      selectedState: nextValue,
                    }));
                    void saveProfilePatch(
                      { state: nextValue },
                      () => {
                        updateProfileForm((current) => ({
                          ...current,
                          selectedState: previousSelectedState,
                        }));
                      },
                    );
                  }}
                  allowClear
                  placeholder={profileFormMessages.selectState}
                  className="w-full"
                  style={{ minHeight: "42px" }}
                >
                  {stateTaxes.map((state) => (
                    <Select.Option key={state.pkey} value={state.pkey}>{state.name ?? state.pkey}</Select.Option>
                  ))}
                </Select>
              </div>

              <div className="flex items-end">
                <div className="flex min-h-[42px] w-full items-center rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
                  <Checkbox onChange={handleNewsletterToggle} className="whitespace-nowrap">
                    <span className="whitespace-nowrap">{settingsMessages.newsletter}</span>
                  </Checkbox>
                </div>
              </div>
            </div>

          </div>

          <div className="mt-6 grid gap-4 md:grid-cols-3">
            <div className="md:col-span-3">
              <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex min-h-[42px] items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
                    <Switch
                      checked={notificationEnabled}
                      checkedChildren={settingsMessages.on}
                      onChange={(checked) => void saveNotification(checked)}
                      className="settings-switch"
                      unCheckedChildren={settingsMessages.off}
                    />
                    <span className="text-sm font-medium text-slate-700">
                      {settingsMessages.notifications}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 rounded-xl border border-[#b8dddd] bg-[#e8f6f6] px-3 py-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.7)] lg:min-w-[320px]">
                  <Button
                    type="dashed"
                    onClick={() => setFeedbackModalVisible(true)}
                    icon={<PlusOutlined />}
                  >
                    {settingsMessages.actions.feedback}
                  </Button>
                  <Button danger onClick={() => setDeleteAccountModalVisible(true)}>
                    {settingsMessages.actions.deleteAccount}
                  </Button>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-6 flex justify-start lg:mt-auto lg:justify-end">
            <AppButtonLink
              href="/logout"
              size="large"
              className="!h-12 !rounded-xl px-6 text-base font-semibold"
            >
              {settingsMessages.logout}
            </AppButtonLink>
          </div>

        </div>
      </div>
    </div>
  );

  const tabItems = watchOnly
    ? [
        {
          key: "news",
          label: formatTabLabel(settingsMessages.watchTabs.news, tabCounts.news),
          children: renderEntityList("news", watchNews, locale, settingsMessages),
        },
        {
          key: "item",
          label: formatTabLabel(settingsMessages.watchTabs.item, tabCounts.item),
          children: (
            <div className="space-y-6">
              {selectedWatchItemPanel}
              {renderEntityList("item", watchItems, locale, settingsMessages)}
            </div>
          ),
        },
        {
          key: "brand",
          label: formatTabLabel(settingsMessages.watchTabs.brand, tabCounts.brand),
          children: renderEntityList("brand", watchBrands, locale, settingsMessages),
        },
        {
          key: "site",
          label: formatTabLabel(settingsMessages.watchTabs.site, tabCounts.site),
          children: renderEntityList("site", watchSites, locale, settingsMessages),
        },
      ]
    : [
        { key: "stats", label: settingsMessages.fullTabs.stats, children: statsGrid },
        {
          key: "news",
          label: formatTabLabel(settingsMessages.fullTabs.news, tabCounts.news),
          children: renderEntityList("news", watchNews, locale, settingsMessages),
        },
        {
          key: "item",
          label: formatTabLabel(settingsMessages.fullTabs.item, tabCounts.item),
          children: (
            <div className="space-y-6">
              {selectedWatchItemPanel}
              {renderEntityList("item", watchItems, locale, settingsMessages)}
            </div>
          ),
        },
        {
          key: "brand",
          label: formatTabLabel(settingsMessages.fullTabs.brand, tabCounts.brand),
          children: renderEntityList("brand", watchBrands, locale, settingsMessages),
        },
        {
          key: "site",
          label: formatTabLabel(settingsMessages.fullTabs.site, tabCounts.site),
          children: renderEntityList("site", watchSites, locale, settingsMessages),
        },
        {
          key: "message",
          label: formatTabLabel(settingsMessages.fullTabs.message, tabCounts.message),
          children: messageTab,
        },
        {
          key: "posted",
          label: formatTabLabel(settingsMessages.fullTabs.posted, tabCounts.posted),
          children: renderEntityList("news", postedNews, locale, settingsMessages),
        },
        {
          key: "request",
          label: formatTabLabel(settingsMessages.fullTabs.request, tabCounts.request),
          children: (
            <Table<RequestRecord>
              rowKey="pkey"
              loading={tabLoading.request}
              pagination={false}
              dataSource={requests}
              locale={{ emptyText: settingsMessages.requests.empty }}
              columns={[
                {
                  title: settingsMessages.requests.title,
                  dataIndex: "title",
                  key: "title",
                  render: (value: string | undefined) => (
                    <p className="m-0 line-clamp-2 max-w-xl text-sm leading-6 text-slate-600">
                      {value ?? settingsMessages.requests.noTitle}
                    </p>
                  ),
                },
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
              expandable={{
                expandedRowRender: (record) => (
                  <div className="space-y-3 px-4 py-3 text-sm text-slate-600">
                    <div>
                      <p className="text-sm font-medium text-slate-900 mb-1">
                        {settingsMessages.requests.description}
                      </p>
                      <MarkdownContent
                        content={record.description ?? settingsMessages.requests.noDescription}
                        className="text-sm leading-6 text-slate-600"
                      />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-slate-900 mb-1">
                        {settingsMessages.requests.reviewer}
                      </p>
                      <p className="m-0">
                        {record.reviewer_comment?.trim()
                          ? record.reviewer_comment
                          : settingsMessages.requests.noReviewerComment}
                      </p>
                    </div>
                  </div>
                ),
                rowExpandable: (record) => Boolean(record.description || record.reviewer_comment),
              }}
            />
          ),
        },
      ];

  // Feedback modal
  const feedbackModal = (
    <Modal
      open={feedbackModalVisible}
      onCancel={() => setFeedbackModalVisible(false)}
      onOk={handleFeedbackSubmit}
      title={feedbackModalMessages.title}
    >
      <div className="space-y-4 pt-2">
        <div>
          <label className="block text-sm font-medium mb-1">{feedbackModalMessages.category}</label>
          <Select 
            value={feedbackCategory}
            onChange={setFeedbackCategory}
            placeholder={feedbackModalMessages.categoryPlaceholder}
            style={{ width: '100%' }}
          >
            <Select.Option value="suggestion">{feedbackModalMessages.suggestion}</Select.Option>
            <Select.Option value="bug">{feedbackModalMessages.bug}</Select.Option>
            <Select.Option value="enhancement">{feedbackModalMessages.enhancement}</Select.Option>
          </Select>
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">{feedbackModalMessages.feedback}</label>
          <Input.TextArea 
            value={feedbackContent}
            onChange={(e) => setFeedbackContent(e.target.value)}
            placeholder={feedbackModalMessages.feedbackPlaceholder}
            rows={10}
          />
        </div>
      </div>
    </Modal>
  );

  // Delete account modal
  const deleteAccountModal = (
    <Modal
      open={deleteAccountModalVisible}
      onCancel={() => setDeleteAccountModalVisible(false)}
      onOk={handleDeleteAccountSubmit}
      title={deleteAccountModalMessages.title}
    >
      <div className="space-y-4 pt-2">
        <h3 className="text-center text-base">{deleteAccountModalMessages.prompt}</h3>
        <Select 
          value={deleteReason}
          onChange={setDeleteReason}
          placeholder={deleteAccountModalMessages.placeholder}
          style={{ width: '100%' }}
        >
          <Select.Option value="no longer using stingymouse">{deleteAccountModalMessages.noLongerUsing}</Select.Option>
          <Select.Option value="concern of privacy">{deleteAccountModalMessages.privacyConcern}</Select.Option>
          <Select.Option value="others">{deleteAccountModalMessages.others}</Select.Option>
        </Select>
      </div>
    </Modal>
  );

  return (
    <section className="space-y-8">
      {(watchOnly || auth.profile || auth.loading) ? (
        <PageIntro
          eyebrow={watchOnly ? settingsMessages.watchEyebrow : settingsMessages.introTitle}
          title={watchOnly ? settingsMessages.watchTitle : undefined}
          description={watchOnly ? settingsMessages.watchDescription : undefined}
          subtitle={
            !watchOnly && auth.profile ? profileSettings : null
          }
        />
      ) : null}

      {!auth.profile && !auth.loading ? (
        <div className="flex justify-center">
          <div className="relative w-full max-w-2xl overflow-hidden rounded-[2rem] border border-[#cfe8e7] bg-[radial-gradient(circle_at_top,_rgba(255,255,255,0.96),_rgba(232,248,247,0.94)_52%,_rgba(217,241,239,0.92)_100%)] px-6 py-12 text-center shadow-[0_28px_70px_rgba(0,96,107,0.12)] sm:px-10">
            <div
              aria-hidden="true"
              className="absolute inset-x-10 top-0 h-24 rounded-full bg-white/50 blur-3xl"
            />
            <div className="relative flex flex-col items-center">
              <div className="mb-6 rounded-full border border-white/80 bg-white/85 p-4 shadow-[0_16px_40px_rgba(0,96,107,0.12)]">
                <Image
                  src="/assets/theme-mouse/logo.svg"
                  alt="StingyMouse"
                  width={96}
                  height={72}
                  className="h-[72px] w-auto"
                  priority
                />
              </div>
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#007c83]/80">
                {settingsMessages.introEyebrow}
              </p>
              <h2 className="mt-3 text-3xl font-semibold tracking-tight text-slate-900">
                {settingsMessages.signinPromptTitle}
              </h2>
              <p className="mt-4 max-w-xl text-base leading-7 text-slate-600">
                {settingsMessages.signinPromptDescription}
              </p>
              <AppButtonLink
                href="/login"
                type="primary"
                size="large"
                loadingOnNavigate
                className="mt-8 !h-12 !rounded-full !border-0 !bg-[#007c83] px-8 font-semibold shadow-[0_14px_30px_rgba(0,124,131,0.24)] hover:!bg-[#006970]"
              >
                {settingsMessages.signinPromptCta}
              </AppButtonLink>
            </div>
          </div>
        </div>
      ) : auth.loading ? (
        <div className="rounded-[1.5rem] border border-[#d9eeee] bg-white px-6 py-10 text-sm text-slate-600 shadow-[0_20px_50px_rgba(15,23,42,0.07)]">
          {settingsMessages.loading}
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-[18rem_1fr]">
          {/* Vertical Tab Navigation */}
          <div className="rounded-[1.25rem] border border-slate-100 bg-[#fbfefe]">
            <nav className="flex flex-col">
              {tabItems.map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setActiveTab(tab.key)}
                  className={[
                    "flex items-center gap-2 border-b border-transparent px-4 py-3 text-left transition-last",
                    activeTab === tab.key
                      ? "border-[#1890ff] bg-white text-[#1890ff] shadow-sm"
                      : "hover:border-slate-200 hover:bg-white/50 text-slate-700",
                  ].join(" ")}
                >
                  <span className="text-sm font-medium">{tab.label}</span>
                </button>
              ))}
            </nav>
          </div>

          {/* Tab Content */}
          <div className="rounded-[1.5rem] border border-[#d9eeee] bg-white p-6 shadow-[0_20px_50px_rgba(15,23,42,0.07)]">
            {tabItems.find((tab) => tab.key === activeTab)?.children}
          </div>
        </div>
      )}

      {/* Modals */}
      {feedbackModal}
      {deleteAccountModal}
    </section>
  );
}
