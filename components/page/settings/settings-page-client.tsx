"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  App as AntdApp,
  Avatar,
  Button,
  Input,
  Select,
  Switch,
  Modal,
  Tag,
} from "antd";
import React from "react";
import { Tooltip } from "antd";
import {
  AuditOutlined,
  BellOutlined,
  CheckOutlined,
  CloseOutlined,
  CommentOutlined,
  FileTextOutlined,
  HomeOutlined,
  InboxOutlined,
  InfoCircleOutlined,
  MessageOutlined,
  PlusOutlined,
  ReadOutlined,
  ShopOutlined,
  TagOutlined,
} from "@ant-design/icons";

import { BrandSavePageClient } from "@/components/page/brand/brand-save-page-client";
import { ItemSavePageClient } from "@/components/page/item/item-save-page-client";
import { NewsSavePageClient } from "@/components/page/news/news-save-page-client";
import { useAuth } from "@/components/providers/auth-provider";
import { useLocale } from "@/components/providers/locale-provider";
import { SiteSavePageClient } from "@/components/page/site/site-save-page-client";
import { AppButtonLink } from "@/components/page/shared/app-button-link";
import { PageIntro } from "@/components/page/shared/page-intro";
import {
  PanelLoadingSkeleton,
  PanelWorkspaceShell,
  type PanelNavItem,
} from "@/components/page/shared/panel-workspace-shell";
import {
  SettingsEntityListPanel,
  SettingsMessagesPanel,
  SettingsPostedNewsTable,
  SettingsRequestsPanel,
  SettingsSignInPrompt,
  SettingsWatchItemsPanel,
} from "@/components/page/settings/settings-panels";
import { WatchItemManagementDrawer } from "@/components/page/settings/watch-item-management-drawer";
import { UserNotificationsCenter } from "@/components/page/user/user-notifications-center";
import { getCommonMessages } from "@/i18n/get-common-messages";
import {
  getIntlLocale,
  type SupportedLocale,
} from "@/i18n/locale";
import { fetchBackendWithAuth, unwrapBackendData } from "@/lib/auth-backend-client";
import { buildPublicUploadUrl } from "@/lib/entity-image-files";
import { asRecord } from "@/lib/entity-management";
import { refreshNotifications, useNotifications } from "@/lib/notifications";
import {
  buildItemRequestDraft,
  buildNewsRequestDraft,
  buildRequestEntityHref,
  buildSiteRequestDraft,
  canOpenRequestDraftEditor,
  enrichRequestsWithEntityNames,
  formatTabLabel,
  formatRequestDisplayTitle,
  formatRequestStatusLabel,
  normalizeRequestStatus,
  readBooleanLike,
  readTotalCount,
  resolveRequestEditorInitialId,
} from "@/components/page/settings/settings-page-client.helpers";
import {
  extractUserSalesTax,
  formatProgramBenefitBadge,
  isValidUsZipcode,
  normalizeProgramRecord,
  type ProgramSummary,
} from "@/lib/program-pricing";
import {
  EntityRecord,
  resolveEntityId,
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
  name?: string | null;
  icon?: string | null;
  lastMessageAt?: string | null;
  preview?: string | null;
  unreadCount?: number;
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
  raw_description?: string;
  type?: string;
  status?: string | null;
  completed?: boolean;
  reviewer_comment?: string | null;
  User?: Record<string, unknown> | null;
  entity_id?: string | null;
  target_id?: string | null;
  display_title?: string;
  display_type?: string;
  display_action?: "create" | "update" | "change" | null;
};

type ProfileRecord = Record<string, unknown> | null;
type LoadingSetter = (key: string, next: boolean) => void;

type UserType = {
  pkey: string;
  name: string | null;
};

type CountResponse<T> = {
  data?: T;
  totalCount?: number | null;
};

type TabCountKey =
  | "news"
  | "item"
  | "brand"
  | "site"
  | "message"
  | "posted"
  | "request";

type ProfileFormState = {
  sourceKey: string;
  name: string;
  email: string;
  specialOccupation: string | null;
  zipcode: string;
  dirty: boolean;
};

type UploadUrlResponse = {
  data?: string;
  publicUrl?: string;
};

type RequestEditorState =
  | {
      kind: "brand";
      request: RequestRecord;
      initialId: string | null;
    }
  | {
      kind: "item";
      request: RequestRecord;
      draft: ReturnType<typeof buildItemRequestDraft>;
      initialId: string | null;
    }
  | {
      kind: "site";
      request: RequestRecord;
      draft: ReturnType<typeof buildSiteRequestDraft>;
      initialId: string | null;
    }
  | {
      kind: "news";
      request: RequestRecord;
      draft: ReturnType<typeof buildNewsRequestDraft>;
      initialId?: string | null;
    };

const FALLBACK_USER_TYPES: UserType[] = [
  { pkey: "student", name: "Student" },
  { pkey: "teacher", name: "Teacher" },
  { pkey: "senior", name: "Senior Citizen" },
  { pkey: "veteran", name: "Veteran" },
  { pkey: "military", name: "Military Personnel" },
];

function readString(record: Record<string, unknown> | null, key: string) {
  const value = record?.[key];
  return typeof value === "string" && value.trim() ? value.trim() : null;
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

  return new Intl.DateTimeFormat(getIntlLocale(locale), options ?? {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

function resolveRequestReviewerRecord(request: RequestRecord) {
  const directReviewer = asRecord(
    (request as Record<string, unknown>).User_User_request_reviewerToUser,
  );
  if (directReviewer) {
    return directReviewer;
  }

  const entries = Object.entries(request as Record<string, unknown>);
  for (const [key, value] of entries) {
    if (!key.toLowerCase().includes("reviewer")) {
      continue;
    }

    const record = asRecord(value);
    if (!record) {
      continue;
    }

    if (readString(record, "name") || readString(record, "email") || readString(record, "pkey")) {
      return record;
    }
  }

  return null;
}

function renderRequestReviewer(request: RequestRecord, fallbackLabel: string) {
  const user = resolveRequestReviewerRecord(request);
  const userId = readString(user, "pkey");
  const userName = readString(user, "name") ?? readString(user, "email");

  if (!userName) {
    return fallbackLabel;
  }

  if (!userId) {
    return userName;
  }

  return (
    <Link href={`/user/${encodeURIComponent(userId)}`} className="text-[var(--sm-link)] underline">
      {userName}
    </Link>
  );
}

const NO_REVIEWER_LABEL = "No reviewer assigned yet.";

async function fetchThreadDetail({
  threadId,
  setLoading,
  setThreadMessages,
  onMarkRead,
  isStale,
  antdMessage,
  loadConversationErrorMessage,
}: {
  threadId: string;
  setLoading: LoadingSetter;
  setThreadMessages: React.Dispatch<React.SetStateAction<MessageRecord[]>>;
  onMarkRead?: (threadId: string) => void;
  isStale?: () => boolean;
  antdMessage: ReturnType<typeof AntdApp.useApp>["message"];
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

    if (isStale?.()) {
      return;
    }

    setThreadMessages(unwrapBackendData(response) ?? []);

    void fetchBackendWithAuth("/user-message/read", {
      method: "POST",
      body: JSON.stringify({ id: threadId }),
    })
      .then(() => {
        if (!isStale?.()) {
          onMarkRead?.(threadId);
        }
      })
      .catch(() => undefined);
  } catch (error) {
    if (isStale?.()) {
      return;
    }
    console.error(error);
    antdMessage.error(loadConversationErrorMessage);
  } finally {
    if (!isStale?.()) {
      setLoading("messageDetail", false);
    }
  }
}

export function SettingsPageClient({
  initialTab,
  initialSelectedWatchItemId = null,
  watchOnly = false,
}: SettingsPageClientProps) {
  const { message: antdMessage } = AntdApp.useApp();
  const auth = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const { locale } = useLocale();
  const commonMessages = getCommonMessages(locale);
  const settingsMessages = commonMessages.settings;
  const watchListLoadErrorPrefix = settingsMessages.watchList.loadErrorPrefix;
  const newsLoadErrorMessage = settingsMessages.watchList.newsLoadError;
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
  const { unreadCount: unreadNotificationsCount, loaded: notificationsLoaded } =
    useNotifications(Boolean(profileId) && !watchOnly);
  const [activeTab, setActiveTab] = React.useState(initialTab);
  const selectedWatchItemId = initialSelectedWatchItemId ?? null;
  const watchItemUrlMatch = pathname.match(
    /\/user-panel\/item\/([^/]+)(?:\/(overview|notification))?$/,
  );
  const effectiveSelectedWatchItemId =
    watchItemUrlMatch?.[1] ?? selectedWatchItemId;

  const [likedNews, setLikedNews] = React.useState<EntityRecord[]>([]);
  const [watchItems, setWatchItems] = React.useState<EntityRecord[]>([]);
  const [watchBrands, setWatchBrands] = React.useState<EntityRecord[]>([]);
  const [watchSites, setWatchSites] = React.useState<EntityRecord[]>([]);
  const [threads, setThreads] = React.useState<MessageThread[]>([]);
  const [threadMessages, setThreadMessages] = React.useState<MessageRecord[]>([]);
  const [selectedThreadId, setSelectedThreadId] = React.useState<string | null>(null);
  const [postedNews, setPostedNews] = React.useState<EntityRecord[]>([]);
  const [requests, setRequests] = React.useState<RequestRecord[]>([]);
  const [requestEditor, setRequestEditor] = React.useState<RequestEditorState | null>(null);
  const [requestStatusFilters, setRequestStatusFilters] = React.useState<string[]>(["pending"]);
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
  const [externalNotificationOverride, setExternalNotificationOverride] = React.useState<boolean | null>(null);
  const [tabLoading, setTabLoading] = React.useState<Record<string, boolean>>({});
  const [userTypes, setUserTypes] = React.useState<UserType[]>(FALLBACK_USER_TYPES);
  const [availablePrograms, setAvailablePrograms] = React.useState<ProgramSummary[]>([]);
  const [joinedProgramIds, setJoinedProgramIds] = React.useState<string[]>([]);
  const [programsLoading, setProgramsLoading] = React.useState(false);
  const [programsSaving, setProgramsSaving] = React.useState(false);
  const profileNotificationEnabled =
    profile?.notification === 1 || profile?.notification === "1" || profile?.notification === true;
  const profileExternalNotificationEnabled =
    profile?.external_notification === undefined || profile?.external_notification === null
      ? true
      : profile.external_notification === 1 ||
        profile.external_notification === "1" ||
        profile.external_notification === true;
  const emailVerified = readBooleanLike(profile, "email_verified");
  const notificationEnabled = notificationOverride ?? profileNotificationEnabled;
  const externalNotificationEnabled =
    externalNotificationOverride ?? profileExternalNotificationEnabled;
  const filteredRequests = React.useMemo(
    () =>
      requests.filter((request) => {
        if (requestStatusFilters.length === 0) {
          return true;
        }

        return requestStatusFilters.includes(normalizeRequestStatus(request.status));
      }),
    [requestStatusFilters, requests],
  );

  const profileName = readString(profile, "name") ?? "";
  const profileEmail = readString(profile, "email") ?? "";
  const profileSpecialOccupation = readString(profile, "type") ?? null;
  const profileZipcode = readString(profile, "zipcode") ?? "";
  const resolvedSalesTax = extractUserSalesTax(profile);
  const initialProfileFormState: ProfileFormState = {
    sourceKey: JSON.stringify([
      profileId,
      profileName,
      profileEmail,
      profileSpecialOccupation,
      profileZipcode,
    ]),
    name: profileName,
    email: profileEmail,
    specialOccupation: profileSpecialOccupation,
    zipcode: profileZipcode,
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
    zipcode,
  } = currentProfileForm;
  const nameChanged = name !== profileName;
  const zipcodeChanged = zipcode.trim() !== profileZipcode;
  const [feedbackModalVisible, setFeedbackModalVisible] = React.useState(false);
  const [deleteAccountModalVisible, setDeleteAccountModalVisible] = React.useState(false);
  const [feedbackCategory, setFeedbackCategory] = React.useState("");
  const [feedbackContent, setFeedbackContent] = React.useState("");
  const [deleteReason, setDeleteReason] = React.useState("");
  const [profileUploadLoading, setProfileUploadLoading] = React.useState(false);
  const [nameSaveLoading, setNameSaveLoading] = React.useState(false);
  const [zipcodeSaveLoading, setZipcodeSaveLoading] = React.useState(false);
  const profileUploadInputRef = React.useRef<HTMLInputElement | null>(null);
  
  const selectedWatchItem = effectiveSelectedWatchItemId
    ? watchItems.find((item) => resolveEntityId(item) === effectiveSelectedWatchItemId) ?? null
    : null;

  function handleCloseWatchItemDrawer() {
    router.replace("/user-panel/item");
  }

  const requestEditorModal = requestEditor ? (
    <Modal
      open
      title={
        requestEditor.request.display_title ??
        requestEditor.request.title ??
        commonMessages.ui.requestDraftTitle
      }
      footer={null}
      width={1200}
      destroyOnHidden
      onCancel={() => setRequestEditor(null)}
    >
      {requestEditor.kind === "brand" ? (
        <BrandSavePageClient
          initialId={requestEditor.initialId}
          showIntro={false}
          onViewBrand={() => setRequestEditor(null)}
        />
      ) : requestEditor.kind === "item" ? (
        <ItemSavePageClient
          initialType="item"
          initialId={requestEditor.initialId ?? null}
          initialDraft={requestEditor.draft}
          showIntro={false}
          submissionMode="request"
        />
      ) : requestEditor.kind === "site" ? (
        <SiteSavePageClient
          initialId={requestEditor.initialId ?? null}
          initialDraft={requestEditor.draft}
          showIntro={false}
          submissionMode="request"
        />
      ) : (
        <NewsSavePageClient
          initialType="news"
          initialId={requestEditor.initialId ?? null}
          initialDraft={requestEditor.draft}
          showIntro={false}
        />
      )}
    </Modal>
  ) : null;

  function updateProfileForm(updater: (current: ProfileFormState) => ProfileFormState) {
    setProfileForm((current) => {
      const base =
        current.sourceKey === initialProfileFormState.sourceKey
          ? current
          : initialProfileFormState;
      return updater(base);
    });
  }

  function setTabCount(key: TabCountKey, count: number | null) {
    setTabCounts((current) => (
      current[key] === count
        ? current
        : { ...current, [key]: count }
    ));
  }

  function setLoading(key: string, next: boolean) {
    setTabLoading((current) => ({ ...current, [key]: next }));
  }

  const loadSavedEntities = React.useEffectEvent(async (key: "news" | "item" | "brand" | "site") => {
    const endpointMap = {
      news: "/user-watch/liked-news",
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
      if (key === "news") setLikedNews(items);
      if (key === "item") setWatchItems(items);
      if (key === "brand") setWatchBrands(items);
      if (key === "site") setWatchSites(items);
    } catch (error) {
      console.error(error);
      if (key === "news") {
        antdMessage.error(newsLoadErrorMessage);
      } else {
        antdMessage.error(`${watchListLoadErrorPrefix} ${key}.`);
      }
    } finally {
      setLoading(key, false);
    }
  });

  const unlikeNews = React.useEffectEvent(async (id: string) => {
      if (!id) {
        return;
      }

      try {
        await fetchBackendWithAuth(`/news/like/${encodeURIComponent(id)}`, {
          method: "PUT",
          body: JSON.stringify({ enabled: false }),
        });
        await auth.refreshProfile().catch(() => undefined);
        antdMessage.success(settingsMessages.watchList.uninterestSuccess);
        setLikedNews((current) =>
          current.filter((item) => resolveEntityId(item, "") !== id),
        );
        void loadSavedEntities("news");
      } catch (error) {
        console.error(error);
        antdMessage.error(settingsMessages.watchList.uninterestError);
      }
  });

  const loadMessages = React.useEffectEvent(async () => {
    setLoading("message", true);
    try {
      const response = await fetchBackendWithAuth<
        CountResponse<MessageThread[]> & { total?: number }
      >("/user-message/threads");
      const nextThreads = unwrapBackendData(response) ?? [];
      setThreads(nextThreads);
      const total =
        typeof response?.total === "number"
          ? response.total
          : readTotalCount(response) ?? nextThreads.length;
      setTabCount("message", total);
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
      const rawRequests = unwrapBackendData(response) ?? [];
      const nextRequests = await enrichRequestsWithEntityNames(rawRequests, {
        fetchBackendWithAuth,
        unwrapBackendData,
        resolveEntityId,
        resolveEntityTitle,
      });
      setRequests(nextRequests);
      setTabCount("request", readTotalCount(response) ?? nextRequests.length);
    } catch (error) {
      console.error(error);
      antdMessage.error(requestsLoadErrorMessage);
    } finally {
      setLoading("request", false);
    }
  });

  async function openRequestEditor(record: RequestRecord) {
    if (record.display_type === "brand") {
      const initialId = resolveRequestEditorInitialId(record, "brand");
      if (record.display_action !== "create" && !initialId) {
        antdMessage.error(commonMessages.ui.missingEntityIdBrand);
        return;
      }
      setRequestEditor({
        kind: "brand",
        request: record,
        initialId,
      });
      return;
    }

    if (record.display_type === "item") {
      const initialId = resolveRequestEditorInitialId(record, "item");
      if (record.display_action !== "create" && !initialId) {
        antdMessage.error(commonMessages.ui.missingEntityIdItem);
        return;
      }
      setRequestEditor({
        kind: "item",
        request: record,
        draft: buildItemRequestDraft(record),
        initialId,
      });
      return;
    }

    if (record.display_type === "site") {
      const initialId = resolveRequestEditorInitialId(record, "site");
      if (record.display_action !== "create" && !initialId) {
        antdMessage.error(commonMessages.ui.missingEntityIdSite);
        return;
      }
      setRequestEditor({
        kind: "site",
        request: record,
        draft: buildSiteRequestDraft(record),
        initialId,
      });
      return;
    }

    if (record.display_type === "news") {
      const initialId = resolveRequestEditorInitialId(record, "news");
      if (record.display_action !== "create" && !initialId) {
        antdMessage.error(commonMessages.ui.missingEntityIdNews);
        return;
      }
      setRequestEditor({
        kind: "news",
        request: record,
        draft: buildNewsRequestDraft(record),
        initialId,
      });
    }
  }

  React.useEffect(() => {
    const timeoutId = window.setTimeout(async () => {
      try {
        const userTypeResponse = await fetchBackendWithAuth<{ data?: UserType[] }>("/user-type/");
        const nextUserTypes = unwrapBackendData(userTypeResponse);

        if (nextUserTypes?.length) {
          setUserTypes(nextUserTypes);
        }
      } catch (error) {
        console.error(error);
      }
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, []);

  React.useEffect(() => {
    if (!profileId || watchOnly) {
      return;
    }

    let cancelled = false;
    const timeoutId = window.setTimeout(async () => {
      setProgramsLoading(true);
      try {
        const [allProgramsResponse, myProgramsResponse] = await Promise.all([
          fetchBackendWithAuth<{ data?: Record<string, unknown>[] }>("/program/list", {
            method: "POST",
            body: JSON.stringify({ offset: 0, num: 100, active_only: true }),
          }),
          fetchBackendWithAuth<{ data?: Record<string, unknown>[] }>("/program/mine", {
            method: "POST",
            body: JSON.stringify({ offset: 0, num: 100 }),
          }),
        ]);

        if (cancelled) {
          return;
        }

        const rawAll = unwrapBackendData(allProgramsResponse);
        if (Array.isArray(rawAll)) {
          setAvailablePrograms(
            rawAll
              .map((item) => normalizeProgramRecord(item))
              .filter((item): item is ProgramSummary => item !== null),
          );
        }

        const rawMine = unwrapBackendData(myProgramsResponse);
        if (Array.isArray(rawMine)) {
          setJoinedProgramIds(
            rawMine
              .map((item) => resolveEntityId(item as EntityRecord, ""))
              .filter(Boolean),
          );
        }
      } catch (error) {
        console.error(error);
      } finally {
        if (!cancelled) {
          setProgramsLoading(false);
        }
      }
    }, 0);

    return () => {
      cancelled = true;
      window.clearTimeout(timeoutId);
    };
  }, [profileId, watchOnly]);

  React.useEffect(() => {
    if (!profileId) {
      return;
    }

    const timeoutId = window.setTimeout(async () => {
      try {
        if (!profileId) {
          return;
        }
        const fetchListCount = (path: string, orderField: "created_at" | "updated_at") =>
          fetchBackendWithAuth<CountResponse<EntityRecord[]>>(path, {
            method: "POST",
            body: JSON.stringify({
              offset: 0,
              num: 1,
              orderField,
              orderBy: "desc",
              getTotalCount: true,
            }),
          });

        if (watchOnly) {
          const [
            likedNewsResponse,
            watchItemResponse,
            watchBrandResponse,
            watchSiteResponse,
          ] = await Promise.all([
            fetchListCount("/user-watch/liked-news", "created_at"),
            fetchListCount("/user-watch/watch-item", "updated_at"),
            fetchListCount("/user-watch/watch-brand", "updated_at"),
            fetchListCount("/user-watch/watch-site", "updated_at"),
          ]);

          setTabCount(
            "news",
            readTotalCount(likedNewsResponse) ?? unwrapBackendData(likedNewsResponse)?.length ?? 0,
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
          return;
        }

        const [
          postedNewsResponse,
          messageThreadsResponse,
          requestsResponse,
        ] = await Promise.all([
          fetchListCount("/user/posted-news", "created_at"),
          fetchBackendWithAuth<CountResponse<MessageThread[]> & { total?: number }>(
            "/user-message/threads",
          ),
          fetchBackendWithAuth<CountResponse<RequestRecord[]>>("/request/get"),
        ]);

        setTabCount(
          "posted",
          readTotalCount(postedNewsResponse) ?? unwrapBackendData(postedNewsResponse)?.length ?? 0,
        );
        setTabCount(
          "message",
          typeof messageThreadsResponse?.total === "number"
            ? messageThreadsResponse.total
            : readTotalCount(messageThreadsResponse) ??
              unwrapBackendData(messageThreadsResponse)?.length ??
              0,
        );
        setTabCount(
          "request",
          readTotalCount(requestsResponse) ?? unwrapBackendData(requestsResponse)?.length ?? 0,
        );
      } catch (error) {
        console.error(error);
      }
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, [profileId, watchOnly]);

  React.useEffect(() => {
    if (!selectedThreadId) {
      return;
    }

    let cancelled = false;
    const timeoutId = window.setTimeout(() => {
      void fetchThreadDetail({
        threadId: selectedThreadId,
        setLoading,
        setThreadMessages,
        onMarkRead: (threadId) => {
          setThreads((current) =>
            current.map((thread) =>
              thread.pkey === threadId && thread.unreadCount
                ? { ...thread, unreadCount: 0 }
                : thread,
            ),
          );
        },
        isStale: () => cancelled,
        antdMessage,
        loadConversationErrorMessage,
      });
    }, 0);

    return () => {
      cancelled = true;
      window.clearTimeout(timeoutId);
    };
  }, [loadConversationErrorMessage, antdMessage, selectedThreadId]);

  async function saveNotification(checked: boolean) {
    setNotificationOverride(checked);

    try {
      await fetchBackendWithAuth("/user/notification", {
        method: "PUT",
        body: JSON.stringify({
          notification: checked ? 1 : 0,
        }),
      });
      await auth.refreshProfile().catch(() => undefined);
      void refreshNotifications();
      antdMessage.success(notificationsUpdatedMessage);
    } catch (error) {
      console.error(error);
      setNotificationOverride(null);
      antdMessage.error(notificationsUpdateErrorMessage);
    }
  }

  async function saveExternalNotification(checked: boolean) {
    setExternalNotificationOverride(checked);

    try {
      await fetchBackendWithAuth("/user/notification", {
        method: "PUT",
        body: JSON.stringify({
          external_notification: checked ? 1 : 0,
        }),
      });
      await auth.refreshProfile().catch(() => undefined);
      void refreshNotifications();
      antdMessage.success(notificationsUpdatedMessage);
    } catch (error) {
      console.error(error);
      setExternalNotificationOverride(null);
      antdMessage.error(notificationsUpdateErrorMessage);
    }
  }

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
        antdMessage,
        loadConversationErrorMessage,
      });
      if (
        typeof auth.profile?.pkey === "string" &&
        auth.profile.pkey === selectedThreadId
      ) {
        void refreshNotifications();
      }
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
      await auth.refreshProfile();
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

  async function handleZipcodeSave() {
    const trimmed = zipcode.trim();
    if (trimmed && !isValidUsZipcode(trimmed)) {
      antdMessage.error(profileFormMessages.zipcodeInvalid);
      return;
    }

    setZipcodeSaveLoading(true);
    try {
      await fetchBackendWithAuth("/user/profile", {
        method: "PUT",
        body: JSON.stringify({
          zipcode: trimmed || null,
        }),
      });
      await auth.refreshProfile();
      antdMessage.success(settingsMessages.profileUpdated);
    } catch (error) {
      console.error(error);
      antdMessage.error(settingsMessages.profileUpdateFailed);
    } finally {
      setZipcodeSaveLoading(false);
    }
  }

  function handleZipcodeDiscard() {
    updateProfileForm((current) => ({
      ...current,
      zipcode: profileZipcode,
    }));
  }

  async function handleProgramsChange(nextIds: string[]) {
    const previousIds = joinedProgramIds;
    setJoinedProgramIds(nextIds);
    setProgramsSaving(true);
    try {
      await fetchBackendWithAuth("/program/mine", {
        method: "PUT",
        body: JSON.stringify({ program_ids: nextIds }),
      });
      antdMessage.success(profileFormMessages.programsUpdated);
    } catch (error) {
      console.error(error);
      setJoinedProgramIds(previousIds);
      antdMessage.error(profileFormMessages.programsUpdateError);
    } finally {
      setProgramsSaving(false);
    }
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

      const profileImageUrl =
        uploadUrlResponse?.publicUrl?.trim() || buildPublicUploadUrl(uploadUrl);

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
    fetchBackendWithAuth("/request/feedback", {
      method: "POST",
      body: JSON.stringify({
        category: feedbackCategory,
        content: feedbackContent,
      }),
    }).then(() => {
      antdMessage.info(feedbackModalMessages.success, 3);
      setFeedbackModalVisible(false);
      setFeedbackCategory("");
      setFeedbackContent("");
      if (resolvedActiveTab === "request") {
        void loadRequests();
      }
    }).catch(() => {
      antdMessage.info(feedbackModalMessages.failure, 3);
    });
  }

  function handleDeleteAccountSubmit() {
    fetchBackendWithAuth("/request/delete-account", {
      method: "POST",
      body: JSON.stringify({
        reason: deleteReason,
      }),
    }).then(() => {
      antdMessage.info(deleteAccountModalMessages.success, 5);
      setDeleteAccountModalVisible(false);
      setDeleteReason("");
      if (resolvedActiveTab === "request") {
        void loadRequests();
      }
    }).catch(() => {
      antdMessage.info(deleteAccountModalMessages.failure, 3);
    });
  }

  const messageTab = (
    <SettingsMessagesPanel
      loading={Boolean(tabLoading.message)}
      detailLoading={Boolean(tabLoading.messageDetail)}
      threads={threads}
      selectedThreadId={selectedThreadId}
      setSelectedThreadId={setSelectedThreadId}
      threadMessages={threadMessages}
      profileId={profileId}
      threadText={threadText}
      setThreadText={setThreadText}
      onSendMessage={() => void sendMessage()}
      locale={locale}
      settingsMessages={settingsMessages}
      formatDate={formatDate}
    />
  );

  const profileSettings = (
    <div className="mt-4 rounded-[var(--sm-radius-lg)] border border-[var(--sm-border)] bg-[var(--sm-surface)] p-5 shadow-[var(--sm-shadow-card)] sm:p-6">
      <div className="grid gap-6 xl:grid-cols-[248px_minmax(0,1fr)]">
        <div className="flex flex-col items-center gap-4 border-b border-[var(--sm-border-subtle)] pb-5 xl:border-r xl:border-b-0 xl:pr-6 xl:pb-0">
          <div className="flex flex-col items-center gap-2.5">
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
              className="group relative h-28 w-28 cursor-pointer overflow-hidden rounded-2xl border border-[var(--sm-border-strong)] bg-[var(--sm-surface-subtle)] shadow-[var(--sm-shadow-card)] transition hover:border-[var(--sm-brand-500)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sm-brand-500)]"
            >
              {readString(profile, "icon") ? (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={readString(profile, "icon") ?? ""}
                    alt={readString(profile, "name") ?? commonMessages.ui.profileImageAlt}
                    className="h-full w-full object-cover transition-opacity duration-200 group-hover:opacity-20"
                  />
                </>
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-[var(--sm-surface-tint)] transition-opacity duration-200 group-hover:opacity-20">
                  <Avatar size={72}>
                    {(readString(profile, "name") ?? readString(profile, "email") ?? "U").charAt(0).toUpperCase()}
                  </Avatar>
                </div>
              )}

              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center bg-[var(--sm-surface)]/85 text-[var(--sm-link)] opacity-0 transition-opacity duration-200 group-hover:opacity-100">
                <PlusOutlined aria-hidden="true" className="text-lg" />
                <span className="mt-1.5 px-2 text-center text-xs font-semibold">
                  {settingsMessages.uploadModify}
                </span>
              </div>

              {profileUploadLoading ? (
                <div className="absolute inset-0 z-10 flex items-center justify-center bg-[var(--sm-surface)]/90 text-xs font-semibold text-[var(--sm-link)]">
                  {settingsMessages.uploading}
                </div>
              ) : null}
            </button>
            <p className="m-0 text-center text-[11px] leading-4 text-[var(--sm-text-muted)]">
              {settingsMessages.imageUploadHint}
            </p>
          </div>

          <div className="w-full space-y-2.5 rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] p-3.5 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Tag color={emailVerified ? "success" : "error"} className="!m-0">
                {emailVerified ? settingsMessages.emailVerified : settingsMessages.emailNotVerified}
              </Tag>
              <Tag color="cyan" className="!m-0">
                {readString(asRecord(profile?.Permission), "name") ?? settingsMessages.permissionUser}
              </Tag>
            </div>

            <dl className="m-0 space-y-1.5 border-t border-[var(--sm-border-subtle)] pt-2.5 text-[var(--sm-text-secondary)]">
              <div className="flex items-center justify-between gap-2">
                <dt className="font-medium text-[var(--sm-text-muted)]">{settingsMessages.memberSince}</dt>
                <dd className="sm-numeral m-0 font-semibold text-[var(--sm-text)]">
                  {formatDate(readString(profile, "created_at"), locale, { month: "short", year: "numeric" }) ?? settingsMessages.unknownDate}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="font-medium text-[var(--sm-text-muted)]">{settingsMessages.provider}</dt>
                <dd className="m-0 truncate font-medium text-[var(--sm-text)]">
                  {readString(profile, "provider") ?? settingsMessages.providerUnknown}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="font-medium text-[var(--sm-text-muted)]">{settingsMessages.permission}</dt>
                <dd className="m-0 font-medium text-[var(--sm-text)]">
                  {readString(asRecord(profile?.Permission), "name") ?? settingsMessages.permissionUser}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="font-medium text-[var(--sm-text-muted)]">{settingsMessages.lastSignedIn}</dt>
                <dd className="sm-numeral m-0 text-right font-medium text-[var(--sm-text)]">
                  {formatDate(readString(profile, "last_signed_in_time"), locale, { dateStyle: "long" }) ?? settingsMessages.unknownDate}
                </dd>
              </div>
            </dl>
          </div>
        </div>

        <div className="flex min-w-0 flex-col justify-between gap-5">
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.08em] text-[var(--sm-text-secondary)]">
                {profileFormMessages.name}
                <Tooltip title={profileFormMessages.nameTooltip}>
                  <InfoCircleOutlined className="ml-1.5 cursor-help text-[var(--sm-text-muted)]" />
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
                  onKeyDown={(event) => {
                    if (
                      event.key === "Enter" &&
                      nameChanged &&
                      !event.nativeEvent.isComposing &&
                      event.keyCode !== 229
                    ) {
                      event.preventDefault();
                      void handleNameSave();
                    }
                  }}
                  placeholder={profileFormMessages.namePlaceholder}
                  aria-label={profileFormMessages.namePlaceholder}
                />
                {nameChanged ? (
                  <>
                    <Button
                      type="primary"
                      size="small"
                      icon={<CheckOutlined />}
                      aria-label={settingsMessages.saveNameAria}
                      loading={nameSaveLoading}
                      onClick={() => void handleNameSave()}
                    />
                    <Button
                      size="small"
                      icon={<CloseOutlined />}
                      aria-label={settingsMessages.discardNameAria}
                      disabled={nameSaveLoading}
                      onClick={handleNameDiscard}
                    />
                  </>
                ) : null}
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.08em] text-[var(--sm-text-secondary)]">
                {profileFormMessages.email}
                <Tooltip title={profileFormMessages.emailTooltip}>
                  <InfoCircleOutlined className="ml-1.5 cursor-help text-[var(--sm-text-muted)]" />
                </Tooltip>
              </label>
              <Input value={email} disabled />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.08em] text-[var(--sm-text-secondary)]">
                {profileFormMessages.occupation}
                <Tooltip title={profileFormMessages.occupationTooltip}>
                  <InfoCircleOutlined className="ml-1.5 cursor-help text-[var(--sm-text-muted)]" />
                </Tooltip>
              </label>
              <Select
                value={specialOccupation}
                options={userTypes.map((type) => ({
                  value: type.pkey,
                  label: type.name ?? type.pkey,
                }))}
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
                aria-label={profileFormMessages.occupationPlaceholder}
                className="w-full"
                style={{ minHeight: "42px" }}
              />
            </div>

            <div>
              <label className="mb-1.5 flex items-center justify-between gap-2 text-xs font-semibold uppercase tracking-[0.08em] text-[var(--sm-text-secondary)]">
                <span className="inline-flex items-center">
                  {profileFormMessages.zipcode}
                  <Tooltip
                    title={
                      <div>
                        <p className="m-0">{profileFormMessages.zipcodeTooltip}</p>
                        {resolvedSalesTax ? (
                          <div className="mt-2">
                            <strong>{resolvedSalesTax.name}:</strong>
                            <table className="mt-1 text-xs">
                              <tbody>
                                <tr>
                                  <th scope="row" className="pr-2 text-left font-normal">
                                    {profileFormMessages.stateTax}:
                                  </th>
                                  <td>{resolvedSalesTax.stateRate}%</td>
                                </tr>
                                <tr>
                                  <th scope="row" className="pr-2 text-left font-normal">
                                    {profileFormMessages.avgLocal}:
                                  </th>
                                  <td>{resolvedSalesTax.avgLocalRate}%</td>
                                </tr>
                                <tr>
                                  <th scope="row" className="pr-2 text-left font-normal">
                                    {profileFormMessages.total}:
                                  </th>
                                  <td>{resolvedSalesTax.totalRate}%</td>
                                </tr>
                              </tbody>
                            </table>
                          </div>
                        ) : null}
                      </div>
                    }
                  >
                    <InfoCircleOutlined className="ml-1.5 cursor-help text-[var(--sm-text-muted)]" />
                  </Tooltip>
                </span>
                {resolvedSalesTax ? (
                  <span className="sm-numeral text-[11px] font-medium normal-case tracking-normal text-[var(--sm-text-muted)]">
                    {resolvedSalesTax.name} · {resolvedSalesTax.totalRate}%
                  </span>
                ) : null}
              </label>
              <div className="flex items-center gap-2">
                <Input
                  value={zipcode}
                  maxLength={5}
                  inputMode="numeric"
                  onChange={(e) => {
                    const digitsOnly = e.target.value.replace(/\D/g, "").slice(0, 5);
                    updateProfileForm((current) => ({
                      ...current,
                      zipcode: digitsOnly,
                    }));
                  }}
                  onKeyDown={(event) => {
                    if (
                      event.key === "Enter" &&
                      zipcodeChanged &&
                      !event.nativeEvent.isComposing &&
                      event.keyCode !== 229
                    ) {
                      event.preventDefault();
                      void handleZipcodeSave();
                    }
                  }}
                  placeholder={profileFormMessages.zipcodePlaceholder}
                  aria-label={profileFormMessages.zipcodePlaceholder}
                />
                {zipcodeChanged ? (
                  <>
                    <Button
                      type="primary"
                      size="small"
                      icon={<CheckOutlined />}
                      aria-label={settingsMessages.saveZipcodeAria}
                      loading={zipcodeSaveLoading}
                      onClick={() => void handleZipcodeSave()}
                    />
                    <Button
                      size="small"
                      icon={<CloseOutlined />}
                      aria-label={settingsMessages.discardZipcodeAria}
                      disabled={zipcodeSaveLoading}
                      onClick={handleZipcodeDiscard}
                    />
                  </>
                ) : null}
              </div>
            </div>

            <div id="programs" className="scroll-mt-24 md:col-span-2 xl:col-span-2">
              <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                <label className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--sm-text-secondary)]">
                  {profileFormMessages.programs}
                  <Tooltip title={profileFormMessages.programsTooltip}>
                    <InfoCircleOutlined className="ml-1.5 cursor-help text-[var(--sm-text-muted)]" />
                  </Tooltip>
                </label>
                <Link
                  href="/programs"
                  className="text-xs font-semibold text-[var(--sm-link)] transition hover:underline"
                >
                  {profileFormMessages.programsBrowseLink} →
                </Link>
              </div>
              <Select
                mode="multiple"
                allowClear
                showSearch
                optionFilterProp="label"
                value={joinedProgramIds}
                loading={programsLoading || programsSaving}
                disabled={programsSaving}
                options={availablePrograms.map((program) => {
                  const benefit = formatProgramBenefitBadge(program);
                  const offeringPart = program.offering_name
                    ? ` · ${program.offering_name}`
                    : "";
                  const benefitPart = benefit ? ` (${benefit})` : "";
                  return {
                    value: program.pkey,
                    label: `${program.name}${offeringPart}${benefitPart}`,
                  };
                })}
                onChange={(values) => {
                  const nextIds = Array.isArray(values)
                    ? values.filter((item): item is string => typeof item === "string")
                    : [];
                  void handleProgramsChange(nextIds);
                }}
                placeholder={profileFormMessages.programsPlaceholder}
                aria-label={profileFormMessages.programsPlaceholder}
                className="w-full"
                style={{ minHeight: "42px" }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  type UserPanelTabDefinition = PanelNavItem & {
    title: string;
    children: React.ReactNode;
  };

  const watchTabLabels = watchOnly ? settingsMessages.watchTabs : settingsMessages.fullTabs;
  const watchTabItems: UserPanelTabDefinition[] = [
    {
      key: "news",
      group: settingsMessages.watchEyebrow,
      icon: <ReadOutlined />,
      title: watchTabLabels.news,
      label: formatTabLabel(watchTabLabels.news, tabCounts.news),
      children: (
        <SettingsEntityListPanel
          kind="news"
          items={likedNews}
          locale={locale}
          settingsMessages={settingsMessages}
          formatDate={formatDate}
          onUnlike={unlikeNews}
        />
      ),
    },
    {
      key: "item",
      group: settingsMessages.watchEyebrow,
      icon: <InboxOutlined />,
      title: watchTabLabels.item,
      label: formatTabLabel(watchTabLabels.item, tabCounts.item),
      children: (
        <SettingsWatchItemsPanel
          items={watchItems}
          locale={locale}
          settingsMessages={settingsMessages}
          formatDate={formatDate}
        />
      ),
    },
    {
      key: "brand",
      group: settingsMessages.watchEyebrow,
      icon: <TagOutlined />,
      title: watchTabLabels.brand,
      label: formatTabLabel(watchTabLabels.brand, tabCounts.brand),
      children: (
        <SettingsEntityListPanel
          kind="brand"
          items={watchBrands}
          locale={locale}
          settingsMessages={settingsMessages}
          formatDate={formatDate}
        />
      ),
    },
    {
      key: "site",
      group: settingsMessages.watchEyebrow,
      icon: <ShopOutlined />,
      title: watchTabLabels.site,
      label: formatTabLabel(watchTabLabels.site, tabCounts.site),
      children: (
        <SettingsEntityListPanel
          kind="site"
          items={watchSites}
          locale={locale}
          settingsMessages={settingsMessages}
          formatDate={formatDate}
        />
      ),
    },
  ];

  // Activity history and watchlists live on the personalized /home dashboard;
  // /user-panel focuses on profile, programs, messages, posted news, and requests.
  const tabItems: UserPanelTabDefinition[] = watchOnly
    ? watchTabItems
    : [
        {
          key: "notifications",
          group: settingsMessages.messages.threads,
          icon: <BellOutlined />,
          title: settingsMessages.fullTabs.notifications,
          label: formatTabLabel(
            settingsMessages.fullTabs.notifications,
            notificationsLoaded ? unreadNotificationsCount : null,
          ),
          children: <UserNotificationsCenter embedded />,
        },
        {
          key: "message",
          group: settingsMessages.messages.threads,
          icon: <MessageOutlined />,
          title: settingsMessages.fullTabs.message,
          label: formatTabLabel(settingsMessages.fullTabs.message, tabCounts.message),
          children: messageTab,
        },
        {
          key: "posted",
          group: settingsMessages.messages.threads,
          icon: <FileTextOutlined />,
          title: settingsMessages.fullTabs.posted,
          label: formatTabLabel(settingsMessages.fullTabs.posted, tabCounts.posted),
          children: (
            <SettingsPostedNewsTable
              items={postedNews}
              locale={locale}
              formatDate={formatDate}
            />
          ),
        },
        {
          key: "request",
          group: settingsMessages.messages.threads,
          icon: <AuditOutlined />,
          title: settingsMessages.fullTabs.request,
          label: formatTabLabel(settingsMessages.fullTabs.request, tabCounts.request),
          children: (
            <SettingsRequestsPanel
              loading={tabLoading.request}
              requests={filteredRequests}
              settingsMessages={settingsMessages}
              isAdminRequestView={false}
              requestStatusFilters={requestStatusFilters}
              setRequestStatusFilters={setRequestStatusFilters}
              formatRequestTitle={(record) => record.display_title ?? formatRequestDisplayTitle(record, settingsMessages)}
              buildRequestHref={buildRequestEntityHref}
              canOpenRequestDraftEditor={canOpenRequestDraftEditor}
              onOpenRequestEditor={openRequestEditor}
              renderRequestOwner={(record) =>
                renderRequestReviewer(record, NO_REVIEWER_LABEL)
              }
              formatRequestStatus={(record) => formatRequestStatusLabel(record, settingsMessages)}
              requestActionId={null}
              requestCommentDrafts={{}}
              onRequestCommentDraftChange={() => undefined}
              onReviewRequestAction={() => undefined}
              onSaveReviewerComment={() => undefined}
            />
          ),
        },
      ];

  // Admin tabs (pending publish, users, request review) live on the
  // dedicated /admin page now; the personal panel only shows the user's
  // own tabs, so no scope filtering is needed here.
  const visibleTabItems = tabItems;
  const resolvedActiveTab = visibleTabItems.some((tab) => tab.key === activeTab)
    ? activeTab
    : (visibleTabItems[0]?.key ?? activeTab);

  React.useEffect(() => {
    if (!profileId) {
      return;
    }

    const timeoutId = window.setTimeout(() => {
      if (resolvedActiveTab === "news") void loadSavedEntities("news");
      if (resolvedActiveTab === "item") void loadSavedEntities("item");
      if (resolvedActiveTab === "brand") void loadSavedEntities("brand");
      if (resolvedActiveTab === "site") void loadSavedEntities("site");
      if (resolvedActiveTab === "message") void loadMessages();
      if (resolvedActiveTab === "posted") void loadPostedNews();
      if (resolvedActiveTab === "request") void loadRequests();
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, [profileId, resolvedActiveTab]);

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
            options={[
              { value: "suggestion", label: feedbackModalMessages.suggestion },
              { value: "bug", label: feedbackModalMessages.bug },
              { value: "enhancement", label: feedbackModalMessages.enhancement },
            ]}
          />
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
          aria-label={deleteAccountModalMessages.placeholder}
          style={{ width: '100%' }}
          options={[
            { value: "no longer using stingymouse", label: deleteAccountModalMessages.noLongerUsing },
            { value: "concern of privacy", label: deleteAccountModalMessages.privacyConcern },
            { value: "others", label: deleteAccountModalMessages.others },
          ]}
        />
      </div>
    </Modal>
  );

  const activeTabItem =
    visibleTabItems.find((tab) => tab.key === resolvedActiveTab) ?? visibleTabItems[0];

  return (
    <section className="space-y-6">
      {(watchOnly || auth.profile) ? (
        <PageIntro
          eyebrow={watchOnly ? settingsMessages.watchEyebrow : settingsMessages.introEyebrow}
          title={watchOnly ? settingsMessages.watchTitle : settingsMessages.introTitle}
          description={watchOnly ? settingsMessages.watchDescription : undefined}
          actions={
            !watchOnly && auth.profile ? (
              <AppButtonLink
                href="/home"
                icon={<HomeOutlined aria-hidden="true" className="text-xs" />}
              >
                {settingsMessages.openPersonalHome}
              </AppButtonLink>
            ) : undefined
          }
          subtitle={!watchOnly && auth.profile ? profileSettings : null}
        />
      ) : null}

      {!auth.profile && !auth.loading ? (
        <SettingsSignInPrompt settingsMessages={settingsMessages} />
      ) : auth.loading ? (
        <PanelLoadingSkeleton message={settingsMessages.loading} rows={4} />
      ) : (
        <PanelWorkspaceShell
          navLabel={watchOnly ? settingsMessages.watchEyebrow : settingsMessages.introTitle}
          items={visibleTabItems}
          activeKey={resolvedActiveTab}
          onSelect={setActiveTab}
          sectionTitle={activeTabItem?.label}
          sectionIcon={activeTabItem?.icon}
          headerActions={
            !watchOnly && resolvedActiveTab === "notifications" ? (
              <div
                id="notification-preferences"
                className="flex scroll-mt-24 flex-wrap items-center gap-2.5"
              >
                <div className="flex items-center gap-2 rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] px-2.5 py-1">
                  <Switch
                    size="small"
                    checked={notificationEnabled}
                    checkedChildren={settingsMessages.on}
                    aria-label={settingsMessages.inAppNotifications}
                    onChange={(checked) => void saveNotification(checked)}
                    className="settings-switch"
                    unCheckedChildren={settingsMessages.off}
                  />
                  <span className="inline-flex items-center text-xs font-medium text-[var(--sm-text)]">
                    {settingsMessages.inAppNotifications}
                    <Tooltip title={settingsMessages.inAppNotificationsTooltip}>
                      <InfoCircleOutlined className="ml-1 cursor-help text-[var(--sm-text-muted)]" />
                    </Tooltip>
                  </span>
                </div>

                <div className="flex items-center gap-2 rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] px-2.5 py-1">
                  <Switch
                    size="small"
                    checked={externalNotificationEnabled}
                    checkedChildren={settingsMessages.on}
                    aria-label={settingsMessages.externalNotifications}
                    onChange={(checked) => void saveExternalNotification(checked)}
                    className="settings-switch"
                    unCheckedChildren={settingsMessages.off}
                  />
                  <span className="inline-flex items-center text-xs font-medium text-[var(--sm-text)]">
                    {settingsMessages.externalNotifications}
                    <Tooltip title={settingsMessages.externalNotificationsTooltip}>
                      <InfoCircleOutlined className="ml-1 cursor-help text-[var(--sm-text-muted)]" />
                    </Tooltip>
                  </span>
                </div>
              </div>
            ) : !watchOnly && resolvedActiveTab === "request" ? (
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  icon={<CommentOutlined aria-hidden="true" />}
                  onClick={() => setFeedbackModalVisible(true)}
                >
                  {feedbackModalMessages.title}
                </Button>
                <Button
                  danger
                  onClick={() => setDeleteAccountModalVisible(true)}
                >
                  {settingsMessages.actions.deleteAccount}
                </Button>
              </div>
            ) : undefined
          }
        >
          {activeTabItem?.children}
        </PanelWorkspaceShell>
      )}

      <WatchItemManagementDrawer
        open={resolvedActiveTab === "item" && Boolean(selectedWatchItem)}
        item={selectedWatchItem}
        locale={locale}
        onClose={handleCloseWatchItemDrawer}
        onUnwatched={() => {
          void loadSavedEntities("item");
          handleCloseWatchItemDrawer();
        }}
      />

      {requestEditorModal}
      {feedbackModal}
      {deleteAccountModal}
    </section>
  );
}
