"use client";

import Link from "next/link";
import {
  App,
  Button,
  Checkbox,
  Input,
  Modal,
  Popconfirm,
  Select,
  Switch,
  Table,
  Tag,
} from "antd";
import { AppEmpty } from "@/components/page/shared/app-empty";
import {
  ApartmentOutlined,
  AppstoreOutlined,
  AuditOutlined,
  CalendarOutlined,
  DatabaseOutlined,
  GiftOutlined,
  InboxOutlined,
  LinkOutlined,
  LockOutlined,
  PlusOutlined,
  ReadOutlined,
  ReloadOutlined,
  SafetyCertificateOutlined,
  ShopOutlined,
  TeamOutlined,
} from "@ant-design/icons";
import React from "react";

import { useAuth } from "@/components/providers/auth-provider";
import { useLocaleOrDefault } from "@/components/providers/locale-provider";
import { AppButtonLink } from "@/components/page/shared/app-button-link";
import { EntityImage, EntityImagePlaceholder } from "@/components/page/shared/entity-image";
import { PageIntro } from "@/components/page/shared/page-intro";
import {
  PanelLoadingSkeleton,
  PanelWorkspaceShell,
  type PanelNavItem,
} from "@/components/page/shared/panel-workspace-shell";
import { TaxonomyManager } from "@/components/page/taxonomy/taxonomy-manager";
import { AdminScrapingTargetsPanel } from "@/components/page/admin/admin-scraping-targets-panel";
import { formatMessage } from "@/i18n/format";
import { getAdminMessages } from "@/i18n/get-admin-messages";
import { getAppMessages } from "@/i18n/get-app-messages";
import { getProgramMessages } from "@/i18n/get-program-messages";
import { getIntlLocale, type SupportedLocale } from "@/i18n/locale";
import { fetchBackendWithAuth, unwrapBackendData } from "@/lib/auth-backend-client";
import { asRecord, canModerateEntities, getPermissionType } from "@/lib/entity-management";
import {
  formatProgramBenefitBadge,
  normalizeProgramRecord,
  type ProgramBenefitType,
} from "@/lib/program-pricing";
import {
  getRequestTypeLabel,
  getRequestTypeTagColor,
  normalizeRequestType,
  resolveRequestAdminTab,
  resolveRequestEntityLink,
  resolveRequestStatus,
} from "@/lib/request-types";
import { resolveEntityId, resolveEntityImage, resolveEntityTitle } from "@/lib/stingy-mouse-api";

type AdminPageClientProps = {
  initialTab: string;
};

type PermissionRecord = {
  pkey: string;
  name?: string;
  type?: string;
};

type AdminRequestRecord = {
  pkey: string;
  type?: string;
  title?: string;
  description?: string;
  status?: string;
  completed?: boolean;
  created_at?: string;
  entity_id?: string | null;
  Entity?: Record<string, unknown> | null;
  reviewer_comment?: string | null;
  User?: Record<string, unknown> | null;
  Reviewer?: Record<string, unknown> | null;
};

function readString(record: Record<string, unknown> | null, key: string) {
  const value = record?.[key];
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function readAuthorName(
  record: Record<string, unknown>,
  key: string,
  unknownLabel: string,
) {
  const author = asRecord(asRecord(record[key]));
  return readString(author, "name") ?? readString(author, "email") ?? unknownLabel;
}

function formatDate(value: unknown, locale: SupportedLocale) {
  if (typeof value !== "string") {
    return null;
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return null;
  }

  return new Intl.DateTimeFormat(getIntlLocale(locale), {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

function renderPublishedTag(
  record: Record<string, unknown>,
  labels: { published: string; unpublished: string },
) {
  const published = record.published === true;
  return (
    <Tag color={published ? "green" : "orange"}>
      {published ? labels.published : labels.unpublished}
    </Tag>
  );
}

function renderTimestampCell(
  value: unknown,
  locale: SupportedLocale,
  notAvailable: string,
) {
  return (
    <span className="sm-numeral text-xs text-[var(--sm-text-muted)]">
      {formatDate(value, locale) ?? notAvailable}
    </span>
  );
}

const ENTITY_PAGE_SIZE = 10;

export function AdminPageClient({ initialTab }: AdminPageClientProps) {
  const auth = useAuth();
  const locale = useLocaleOrDefault();
  const copy = getAdminMessages(locale).adminPanel;
  const requestCopy = getAppMessages(locale).request;
  const programMessages = getProgramMessages(locale);
  const { message } = App.useApp();
  const permissionType = getPermissionType(auth.profile);
  const canModerate = canModerateEntities(auth.profile);
  const isAdmin = permissionType === "admin";

  const [activeTab, setActiveTab] = React.useState(initialTab || "news");
  const [includeArchived, setIncludeArchived] = React.useState(false);
  const [requestFilter, setRequestFilter] = React.useState("incomplete");
  const [requestTypeFilter, setRequestTypeFilter] = React.useState("all");
  const [news, setNews] = React.useState<Record<string, unknown>[]>([]);
  const [items, setItems] = React.useState<Record<string, unknown>[]>([]);
  const [events, setEvents] = React.useState<Record<string, unknown>[]>([]);
  const [requests, setRequests] = React.useState<AdminRequestRecord[]>([]);
  const [users, setUsers] = React.useState<Record<string, unknown>[]>([]);
  const [brands, setBrands] = React.useState<Record<string, unknown>[]>([]);
  const [sites, setSites] = React.useState<Record<string, unknown>[]>([]);
  const [permissions, setPermissions] = React.useState<PermissionRecord[]>([]);
  const [loading, setLoading] = React.useState<Record<string, boolean>>({});
  const [requestComments, setRequestComments] = React.useState<Record<string, string>>({});
  const [entities, setEntities] = React.useState<Record<string, unknown>[]>([]);
  const [entityTotal, setEntityTotal] = React.useState(0);
  const [entityPage, setEntityPage] = React.useState(1);
  const [entityNameFilter, setEntityNameFilter] = React.useState("");
  const [entityTypeFilter, setEntityTypeFilter] = React.useState("all");
  const [entityStatusFilter, setEntityStatusFilter] = React.useState("all");
  const [entityHistory, setEntityHistory] = React.useState<Record<string, unknown>[]>([]);
  const [entityHistoryTitle, setEntityHistoryTitle] = React.useState<string | null>(null);
  const [entityHistoryLoading, setEntityHistoryLoading] = React.useState(false);
  const [programs, setPrograms] = React.useState<Record<string, unknown>[]>([]);
  const [programBrands, setProgramBrands] = React.useState<Record<string, unknown>[]>([]);
  const [programSites, setProgramSites] = React.useState<Record<string, unknown>[]>([]);
  const [programEntityType, setProgramEntityType] = React.useState<"brand" | "site">("brand");
  const [programEntityId, setProgramEntityId] = React.useState<string | undefined>(undefined);
  const [programName, setProgramName] = React.useState("");
  const [programType, setProgramType] = React.useState("credit_card");
  const [programBenefitType, setProgramBenefitType] =
    React.useState<ProgramBenefitType>("info");
  const [programBenefitValue, setProgramBenefitValue] = React.useState("");
  const [programSignupUrl, setProgramSignupUrl] = React.useState("");
  const [programSignupSteps, setProgramSignupSteps] = React.useState("");
  const [programDescription, setProgramDescription] = React.useState("");
  const [scrapingRefreshNonce, setScrapingRefreshNonce] = React.useState(0);
  const [scrapingItemCount, setScrapingItemCount] = React.useState<number | null>(
    null,
  );

  const setTabLoading = React.useCallback((key: string, next: boolean) => {
    setLoading((current) => ({ ...current, [key]: next }));
  }, []);

  const loadPermissions = React.useCallback(async () => {
    if (!isAdmin) {
      return;
    }

    try {
      const response = await fetchBackendWithAuth<{ data?: PermissionRecord[] }>(
        "/permission",
      );
      setPermissions(unwrapBackendData(response) ?? []);
    } catch (error) {
      console.error(error);
      message.error(getAdminMessages(locale).adminPanel.usersTab.loadPermissionsError);
    }
  }, [isAdmin, locale, message]);

  const loadNews = React.useCallback(async () => {
    setTabLoading("news", true);
    try {
      const response = await fetchBackendWithAuth<{ data?: Record<string, unknown>[] }>(
        "/news/list-unpublished",
        {
          method: "POST",
          body: JSON.stringify({
            offset: 0,
            num: 30,
            orderField: "created_at",
            orderBy: "desc",
            getTotalCount: true,
            includeArchived,
          }),
        },
      );
      setNews(unwrapBackendData(response) ?? []);
    } catch (error) {
      console.error(error);
      message.error(getAdminMessages(locale).adminPanel.newsQueue.loadError);
    } finally {
      setTabLoading("news", false);
    }
  }, [includeArchived, locale, message, setTabLoading]);

  const loadItems = React.useCallback(async () => {
    setTabLoading("item", true);
    try {
      const response = await fetchBackendWithAuth<{ data?: Record<string, unknown>[] }>(
        "/item/list-unpublished",
        {
          method: "POST",
          body: JSON.stringify({
            offset: 0,
            num: 30,
            orderField: "created_at",
            orderBy: "desc",
            getTotalCount: true,
            includeArchived,
          }),
        },
      );
      setItems(unwrapBackendData(response) ?? []);
    } catch (error) {
      console.error(error);
      message.error(getAdminMessages(locale).adminPanel.itemQueue.loadError);
    } finally {
      setTabLoading("item", false);
    }
  }, [includeArchived, locale, message, setTabLoading]);

  const loadEvents = React.useCallback(async () => {
    setTabLoading("event", true);
    try {
      const response = await fetchBackendWithAuth<{ data?: Record<string, unknown>[] }>(
        "/event/list-unpublished",
        {
          method: "POST",
          body: JSON.stringify({
            offset: 0,
            num: 30,
            orderField: "created_at",
            orderBy: "desc",
            getTotalCount: true,
          }),
        },
      );
      setEvents(unwrapBackendData(response) ?? []);
    } catch (error) {
      console.error(error);
      message.error(getAdminMessages(locale).adminPanel.eventQueue.loadError);
    } finally {
      setTabLoading("event", false);
    }
  }, [locale, message, setTabLoading]);

  const loadRequests = React.useCallback(async () => {
    setTabLoading("request", true);
    try {
      const basePath =
        requestFilter && requestFilter !== "all"
          ? `/admin/requests/${requestFilter}`
          : "/admin/requests";
      const path =
        requestTypeFilter && requestTypeFilter !== "all"
          ? `${basePath}?requestType=${encodeURIComponent(requestTypeFilter)}`
          : basePath;
      const response = await fetchBackendWithAuth<{ data?: AdminRequestRecord[] }>(path);
      const nextRequests = unwrapBackendData(response) ?? [];
      setRequests(nextRequests);
      setRequestComments(
        nextRequests.reduce<Record<string, string>>((result, item) => {
          result[item.pkey] = item.reviewer_comment ?? "";
          return result;
        }, {}),
      );
    } catch (error) {
      console.error(error);
      message.error(getAdminMessages(locale).adminPanel.requestQueue.loadError);
    } finally {
      setTabLoading("request", false);
    }
  }, [locale, message, requestFilter, requestTypeFilter, setTabLoading]);

  const loadUsers = React.useCallback(async () => {
    setTabLoading("user", true);
    try {
      const response = await fetchBackendWithAuth<{ data?: Record<string, unknown>[] }>(
        "/user/list",
        {
          method: "POST",
          body: JSON.stringify({
            offset: 0,
            num: 50,
            orderField: "created_at",
            orderBy: "desc",
            getTotalCount: true,
          }),
        },
      );
      setUsers(unwrapBackendData(response) ?? []);
    } catch (error) {
      console.error(error);
      message.error(getAdminMessages(locale).adminPanel.usersTab.loadUsersError);
    } finally {
      setTabLoading("user", false);
    }
  }, [locale, message, setTabLoading]);

  const loadBrandsAndSites = React.useCallback(async () => {
    if (!isAdmin) {
      return;
    }

    setTabLoading("catalog", true);
    try {
      const listBody = JSON.stringify({
        offset: 0,
        num: 30,
        orderField: "created_at",
        orderBy: "desc",
        getTotalCount: false,
      });
      const [
        brandResponse,
        brandUnpublishedResponse,
        siteResponse,
        siteUnpublishedResponse,
      ] = await Promise.all([
        fetchBackendWithAuth<{ data?: Record<string, unknown>[] }>("/brand/list", {
          method: "POST",
          body: listBody,
        }),
        fetchBackendWithAuth<{ data?: Record<string, unknown>[] }>("/brand/list-unpublished", {
          method: "POST",
          body: listBody,
        }),
        fetchBackendWithAuth<{ data?: Record<string, unknown>[] }>("/site/list", {
          method: "POST",
          body: listBody,
        }),
        fetchBackendWithAuth<{ data?: Record<string, unknown>[] }>("/site/list-unpublished", {
          method: "POST",
          body: listBody,
        }),
      ]);
      setBrands([
        ...(unwrapBackendData(brandResponse) ?? []),
        ...(unwrapBackendData(brandUnpublishedResponse) ?? []),
      ]);
      setSites([
        ...(unwrapBackendData(siteResponse) ?? []),
        ...(unwrapBackendData(siteUnpublishedResponse) ?? []),
      ]);
    } catch (error) {
      console.error(error);
      message.error(getAdminMessages(locale).adminPanel.catalogTab.loadError);
    } finally {
      setTabLoading("catalog", false);
    }
  }, [isAdmin, locale, message, setTabLoading]);

  const loadEntities = React.useCallback(async () => {
    setTabLoading("entities", true);
    try {
      const types = entityTypeFilter === "all" ? [] : [entityTypeFilter];
      const response = await fetchBackendWithAuth<{
        data?: Record<string, unknown>[];
        totalCount?: number;
      }>("/entity-admin/list", {
        method: "POST",
        body: JSON.stringify({
          offset: (entityPage - 1) * ENTITY_PAGE_SIZE,
          num: ENTITY_PAGE_SIZE,
          ...(entityNameFilter.trim() ? { name: entityNameFilter.trim() } : {}),
          ...(types.length ? { types } : {}),
          ...(entityStatusFilter === "all" ? {} : { status: entityStatusFilter }),
          orderField: "created_at",
          orderBy: "desc",
          getTotalCount: true,
        }),
      });
      setEntities(unwrapBackendData(response) ?? []);
      setEntityTotal(
        typeof response?.totalCount === "number" ? response.totalCount : 0,
      );
    } catch (error) {
      console.error(error);
      message.error(getAdminMessages(locale).adminPanel.entitiesTab.loadError);
    } finally {
      setTabLoading("entities", false);
    }
  }, [
    entityNameFilter,
    entityPage,
    entityTypeFilter,
    entityStatusFilter,
    locale,
    message,
    setTabLoading,
  ]);

  const openEntityHistory = React.useCallback(async (record: Record<string, unknown>) => {
    const id = readString(record, "pkey");
    if (!id) {
      return;
    }

    const entitiesCopy = getAdminMessages(locale).adminPanel.entitiesTab;
    setEntityHistoryTitle(
      formatMessage(entitiesCopy.historyTitle, {
        title: resolveEntityTitle(record, entitiesCopy.entityFallback),
      }),
    );
    setEntityHistory([]);
    setEntityHistoryLoading(true);
    try {
      const response = await fetchBackendWithAuth<{ data?: Record<string, unknown>[] }>(
        `/entity-admin/history/${encodeURIComponent(id)}`,
      );
      setEntityHistory(unwrapBackendData(response) ?? []);
    } catch (error) {
      console.error(error);
      message.error(entitiesCopy.historyLoadError);
    } finally {
      setEntityHistoryLoading(false);
    }
  }, [locale, message]);

  const loadPrograms = React.useCallback(async () => {
    setTabLoading("programs", true);
    try {
      const listBody = JSON.stringify({
        offset: 0,
        num: 50,
        orderField: "created_at",
        orderBy: "desc",
        getTotalCount: false,
      });
      const [programResponse, brandResponse, siteResponse] = await Promise.all([
        fetchBackendWithAuth<{ data?: Record<string, unknown>[] }>("/program/list", {
          method: "POST",
          body: JSON.stringify({ offset: 0, num: 50, active_only: false }),
        }),
        fetchBackendWithAuth<{ data?: Record<string, unknown>[] }>("/brand/list", {
          method: "POST",
          body: listBody,
        }),
        fetchBackendWithAuth<{ data?: Record<string, unknown>[] }>("/site/list", {
          method: "POST",
          body: listBody,
        }),
      ]);
      const programData = unwrapBackendData(programResponse);
      setPrograms(Array.isArray(programData) ? programData : []);
      const brandData = unwrapBackendData(brandResponse);
      setProgramBrands(Array.isArray(brandData) ? brandData : []);
      const siteData = unwrapBackendData(siteResponse);
      setProgramSites(Array.isArray(siteData) ? siteData : []);
    } catch (error) {
      console.error(error);
      message.error(getAdminMessages(locale).adminPanel.programsTab.loadError);
    } finally {
      setTabLoading("programs", false);
    }
  }, [locale, message, setTabLoading]);

  const runProgramMutation = React.useCallback(
    async (
      path: string,
      method: "PUT" | "DELETE",
      successMessage: string,
      body?: unknown,
    ) => {
      try {
        await fetchBackendWithAuth(path, {
          method,
          ...(body === undefined ? {} : { body: JSON.stringify(body) }),
        });
        message.success(successMessage);
        void loadPrograms();
      } catch (error) {
        console.error(error);
        message.error(getAdminMessages(locale).adminPanel.common.actionFailed);
      }
    },
    [loadPrograms, locale, message],
  );

  async function createProgram() {
    const name = programName.trim();
    if (!name || !programEntityId) {
      message.error(copy.programsTab.nameAndOfferingRequired);
      return;
    }

    const needsValue =
      programBenefitType === "percent_off" || programBenefitType === "dollar_off";
    const parsedValue = needsValue ? Number(programBenefitValue) : null;
    if (needsValue && (!Number.isFinite(parsedValue) || (parsedValue ?? 0) <= 0)) {
      message.error(copy.programsTab.positiveBenefitRequired);
      return;
    }

    try {
      await fetchBackendWithAuth("/program/create", {
        method: "POST",
        body: JSON.stringify({
          entity_type: programEntityType,
          entity_id: programEntityId,
          name,
          type: programType,
          benefit_type: programBenefitType,
          ...(needsValue && parsedValue !== null
            ? { benefit_value: parsedValue }
            : {}),
          ...(programSignupUrl.trim()
            ? { signup_url: programSignupUrl.trim() }
            : {}),
          ...(programSignupSteps.trim()
            ? { signup_steps: programSignupSteps.trim() }
            : {}),
          ...(programDescription.trim()
            ? { description: programDescription.trim() }
            : {}),
        }),
      });
      message.success(copy.programsTab.createdToast);
      setProgramName("");
      setProgramEntityId(undefined);
      setProgramBenefitType("info");
      setProgramBenefitValue("");
      setProgramSignupUrl("");
      setProgramSignupSteps("");
      setProgramDescription("");
      void loadPrograms();
    } catch (error) {
      console.error(error);
      message.error(copy.programsTab.createError);
    }
  }

  React.useEffect(() => {
    if (!canModerate) {
      return;
    }

    const timeoutId = window.setTimeout(() => {
      if (activeTab === "news") void loadNews();
      if (activeTab === "item") void loadItems();
      if (activeTab === "event") void loadEvents();
      if (activeTab === "request") void loadRequests();
      if (activeTab === "user") {
        void loadUsers();
        void loadPermissions();
      }
      if (activeTab === "programs") void loadPrograms();
      if (activeTab === "entities") void loadEntities();
      if (activeTab === "catalog") void loadBrandsAndSites();
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, [
    activeTab,
    canModerate,
    loadBrandsAndSites,
    loadEntities,
    loadPrograms,
    loadEvents,
    loadItems,
    loadNews,
    loadPermissions,
    loadRequests,
    loadUsers,
  ]);

  const reloadCurrentTab = React.useCallback(() => {
    if (activeTab === "news") void loadNews();
    if (activeTab === "item") void loadItems();
    if (activeTab === "event") void loadEvents();
    if (activeTab === "request") void loadRequests();
    if (activeTab === "user") void loadUsers();
    if (activeTab === "entities") void loadEntities();
    if (activeTab === "programs") void loadPrograms();
    if (activeTab === "scraping") {
      setScrapingRefreshNonce((current) => current + 1);
    }
    if (activeTab === "catalog") void loadBrandsAndSites();
  }, [activeTab, loadBrandsAndSites, loadEntities, loadPrograms, loadEvents, loadItems, loadNews, loadRequests, loadUsers]);

  const runAdminAction = React.useCallback(
    async (path: string, successMessage: string) => {
      try {
        await fetchBackendWithAuth(path, { method: "POST" });
        message.success(successMessage);
        reloadCurrentTab();
      } catch (error) {
        console.error(error);
        message.error(getAdminMessages(locale).adminPanel.common.actionFailed);
      }
    },
    [locale, message, reloadCurrentTab],
  );

  function renderPublishArchiveButtons(kind: "news" | "item" | "event", id: string) {
    const publishedToast =
      kind === "news"
        ? copy.newsQueue.publishedToast
        : kind === "item"
          ? copy.itemQueue.publishedToast
          : copy.eventQueue.publishedToast;
    const archivedToast =
      kind === "news"
        ? copy.newsQueue.archivedToast
        : kind === "item"
          ? copy.itemQueue.archivedToast
          : copy.eventQueue.archivedToast;
    const encodedId = encodeURIComponent(id);
    return (
      <div className="flex gap-2">
        <Button
          size="small"
          type="primary"
          onClick={() =>
            void runAdminAction(`/admin/publish-${kind}/${encodedId}`, publishedToast)
          }
        >
          {copy.common.publish}
        </Button>
        <Button
          size="small"
          danger
          onClick={() =>
            void runAdminAction(`/admin/archive-${kind}/${encodedId}`, archivedToast)
          }
        >
          {copy.common.archive}
        </Button>
      </div>
    );
  }

  async function toggleCatalogPublished(
    kind: "brand" | "site",
    id: string,
    nextPublished: boolean,
  ) {
    if (!id) {
      return;
    }

    try {
      await fetchBackendWithAuth(`/${kind}/published/${encodeURIComponent(id)}`, {
        method: "PUT",
        body: JSON.stringify({ published: nextPublished }),
      });
      message.success(
        kind === "brand"
          ? nextPublished
            ? copy.catalogTab.brandPublishedToast
            : copy.catalogTab.brandUnpublishedToast
          : nextPublished
            ? copy.catalogTab.sitePublishedToast
            : copy.catalogTab.siteUnpublishedToast,
      );
      void loadBrandsAndSites();
    } catch (error) {
      console.error(error);
      message.error(copy.common.actionFailed);
    }
  }

  function renderEntitiesSection() {
    const detailPathByType: Record<string, string | undefined> = {
      news: "/news-detail",
      item: "/item-detail",
      brand: "/brand-detail",
      site: "/site-detail",
    };

    const renderFilterSelect = (
      ariaLabel: string,
      value: string,
      onSelect: (next: string) => void,
      options: Array<{ value: string; label: string }>,
      width: string,
    ) => (
      <Select
        aria-label={ariaLabel}
        value={value}
        onChange={onSelect}
        options={options}
        className={width}
      />
    );

    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-3 rounded-[var(--sm-radius-lg)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] p-3.5">
          <Input
            aria-label={copy.entitiesTab.searchAria}
            placeholder={copy.entitiesTab.searchPlaceholder}
            allowClear
            value={entityNameFilter}
            onChange={(event) => {
              setEntityPage(1);
              setEntityNameFilter(event.target.value);
            }}
            className="!w-56"
          />
          {renderFilterSelect(
            copy.entitiesTab.typeFilterAria,
            entityTypeFilter,
            (value) => {
              setEntityPage(1);
              setEntityTypeFilter(value);
            },
            [
              { value: "all", label: copy.entitiesTab.allTypes },
              { value: "news", label: copy.entitiesTab.typeNews },
              { value: "item", label: copy.entitiesTab.typeItems },
              { value: "brand", label: copy.entitiesTab.typeBrands },
              { value: "site", label: copy.entitiesTab.typeSites },
              { value: "event", label: copy.entitiesTab.typeEvents },
            ],
            "!w-40",
          )}
          {renderFilterSelect(
            copy.entitiesTab.statusFilterAria,
            entityStatusFilter,
            (value) => {
              setEntityPage(1);
              setEntityStatusFilter(value);
            },
            [
              { value: "all", label: copy.entitiesTab.allStatuses },
              { value: "published", label: copy.common.published },
              { value: "unpublished", label: copy.common.unpublished },
            ],
            "!w-44",
          )}
        </div>

        <div className="overflow-x-auto">
          <Table<Record<string, unknown>>
            rowKey={(record) => readString(record, "pkey") ?? Math.random().toString()}
            loading={loading.entities}
            dataSource={entities}
            locale={{ emptyText: <AppEmpty description={copy.entitiesTab.empty} /> }}
            pagination={{
              current: entityPage,
              pageSize: ENTITY_PAGE_SIZE,
              total: entityTotal,
              showSizeChanger: false,
              onChange: (page: number) => setEntityPage(page),
            }}
            columns={[
              {
                title: copy.common.typeCol,
                render: (_, record) => (
                  <Tag className="uppercase">{readString(record, "type") ?? copy.common.unknown}</Tag>
                ),
              },
              {
                title: copy.common.nameCol,
                render: (_, record) => {
                  const type = readString(record, "type") ?? "";
                  const title = resolveEntityTitle(record, copy.entitiesTab.untitled);
                  const detailPath = detailPathByType[type];
                  const id = readString(record, "pkey") ?? "";
                  return detailPath ? (
                    <Link
                      href={`${detailPath}/${encodeURIComponent(id)}`}
                      className="font-medium text-[var(--sm-text)] no-underline transition hover:text-[var(--sm-link)]"
                    >
                      {title}
                    </Link>
                  ) : (
                    <span className="font-medium text-[var(--sm-text)]">{title}</span>
                  );
                },
              },
              {
                title: copy.common.statusCol,
                render: (_, record) => renderPublishedTag(record, copy.common),
              },
              {
                title: copy.common.createdCol,
                render: (_, record) => (
                  <span className="sm-numeral text-xs text-[var(--sm-text-muted)]">
                    {formatDate(record.created_at, locale) ?? copy.common.notAvailable}
                  </span>
                ),
              },
              {
                title: copy.common.actionsCol,
                render: (_, record) => {
                  const id = readString(record, "pkey") ?? "";
                  const type = readString(record, "type") ?? "";
                  const destructivePath =
                    type === "news"
                      ? `/admin/archive-news/${encodeURIComponent(id)}`
                      : type === "item"
                        ? `/admin/archive-item/${encodeURIComponent(id)}`
                        : type === "event"
                          ? `/admin/archive-event/${encodeURIComponent(id)}`
                          : type === "brand"
                            ? `/admin/delete-brand/${encodeURIComponent(id)}`
                            : type === "site"
                              ? `/admin/delete-site/${encodeURIComponent(id)}`
                              : null;
                  const isDelete = type === "brand" || type === "site";
                  const destructiveLabel = isDelete ? copy.common.delete : copy.common.archive;
                  return (
                    <div className="flex flex-wrap gap-2">
                      <Button size="small" onClick={() => void openEntityHistory(record)}>
                        {copy.common.history}
                      </Button>
                      {destructivePath ? (
                        <Popconfirm
                          title={
                            isDelete
                              ? copy.entitiesTab.deleteConfirm
                              : copy.entitiesTab.archiveConfirm
                          }
                          onConfirm={() =>
                            void runAdminAction(
                              destructivePath,
                              isDelete
                                ? copy.entitiesTab.deletedToast
                                : copy.entitiesTab.archivedToast,
                            )
                          }
                        >
                          <Button size="small" danger>
                            {destructiveLabel}
                          </Button>
                        </Popconfirm>
                      ) : null}
                    </div>
                  );
                },
              },
            ]}
          />
        </div>

        <Modal
          open={Boolean(entityHistoryTitle)}
          title={entityHistoryTitle ?? copy.common.history}
          footer={null}
          onCancel={() => setEntityHistoryTitle(null)}
        >
          {entityHistoryLoading ? (
            <div className="py-6 text-center text-sm text-[var(--sm-text-muted)]">
              {copy.entitiesTab.historyLoading}
            </div>
          ) : entityHistory.length === 0 ? (
            <div className="py-6 text-center text-sm text-[var(--sm-text-muted)]">
              {copy.entitiesTab.historyEmpty}
            </div>
          ) : (
            <ul className="m-0 max-h-96 list-none space-y-2.5 overflow-y-auto p-0">
              {entityHistory.map((entry, index) => (
                <li
                  key={readString(entry, "pkey") ?? String(index)}
                  className="rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] px-3.5 py-2.5 text-sm"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold uppercase tracking-[0.08em] text-[var(--sm-link)]">
                      {readString(entry, "action") ?? copy.entitiesTab.historyActionFallback}
                    </span>
                    <span className="sm-numeral text-xs text-[var(--sm-text-muted)]">
                      {formatDate(entry.timestamp, locale) ?? copy.common.notAvailable}
                    </span>
                  </div>
                  <div className="mt-1 text-[var(--sm-text-secondary)]">
                    {readString(entry, "actor") ?? copy.entitiesTab.historyActorFallback}
                    {readString(entry, "summary")
                      ? ` — ${readString(entry, "summary")}`
                      : ""}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Modal>
      </div>
    );
  }

  function renderProgramsSection() {
    const entityOptions = (
      programEntityType === "brand" ? programBrands : programSites
    )
      .map((record) => ({
        value: readString(record, "pkey") ?? "",
        label: resolveEntityTitle(record, copy.entitiesTab.entityFallback),
      }))
      .filter((option) => option.value);

    return (
      <div className="space-y-5">
        <div className="rounded-[var(--sm-radius-lg)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] p-4 sm:p-5">
          <p className="m-0 mb-3 text-xs font-bold uppercase tracking-[0.14em] text-[var(--sm-link)]">
            {copy.programsTab.addProgram}
          </p>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <span className="mb-1 block text-xs font-semibold text-[var(--sm-text-secondary)]">
                {copy.programsTab.offeringTypeLabel}
              </span>
              <Select
                aria-label={copy.programsTab.offeringTypeAria}
                value={programEntityType}
                onChange={(value: string) => {
                  setProgramEntityType(value === "site" ? "site" : "brand");
                  setProgramEntityId(undefined);
                }}
                options={[
                  { value: "brand", label: copy.programsTab.brandOption },
                  { value: "site", label: copy.programsTab.siteOption },
                ]}
                className="w-full"
              />
            </div>

            <div>
              <span className="mb-1 block text-xs font-semibold text-[var(--sm-text-secondary)]">
                {copy.programsTab.offeringLabel}
              </span>
              <Select
                aria-label={copy.programsTab.offeringAria}
                value={programEntityId}
                onChange={(value: string) => setProgramEntityId(value)}
                options={entityOptions}
                className="w-full"
              />
            </div>

            <div>
              <span className="mb-1 block text-xs font-semibold text-[var(--sm-text-secondary)]">
                {copy.programsTab.programNameLabel}
              </span>
              <Input
                aria-label={copy.programsTab.programNameLabel}
                placeholder={copy.programsTab.programNameLabel}
                value={programName}
                onChange={(event) => setProgramName(event.target.value)}
              />
            </div>

            <div>
              <span className="mb-1 block text-xs font-semibold text-[var(--sm-text-secondary)]">
                {copy.programsTab.programTypeLabel}
              </span>
              <Select
                aria-label={copy.programsTab.programTypeLabel}
                value={programType}
                onChange={(value: string) => setProgramType(value)}
                options={[
                  { value: "credit_card", label: copy.programsTab.creditCardOption },
                  { value: "membership", label: copy.programsTab.membershipOption },
                  { value: "other", label: copy.programsTab.otherOption },
                ]}
                className="w-full"
              />
            </div>

            <div>
              <span className="mb-1 block text-xs font-semibold text-[var(--sm-text-secondary)]">
                {copy.programsTab.benefitTypeLabel}
              </span>
              <Select
                aria-label={copy.programsTab.benefitTypeAria}
                value={programBenefitType}
                onChange={(value: string) => {
                  const next =
                    value === "tax_exempt" ||
                    value === "percent_off" ||
                    value === "dollar_off"
                      ? value
                      : "info";
                  setProgramBenefitType(next);
                  if (next !== "percent_off" && next !== "dollar_off") {
                    setProgramBenefitValue("");
                  }
                }}
                options={[
                  { value: "info", label: copy.programsTab.benefitInfoOption },
                  { value: "tax_exempt", label: copy.programsTab.benefitTaxOption },
                  { value: "percent_off", label: copy.programsTab.benefitPercentOption },
                  { value: "dollar_off", label: copy.programsTab.benefitDollarOption },
                ]}
                className="w-full"
              />
            </div>

            {programBenefitType === "percent_off" ||
            programBenefitType === "dollar_off" ? (
              <div>
                <span className="mb-1 block text-xs font-semibold text-[var(--sm-text-secondary)]">
                  {programBenefitType === "percent_off"
                    ? copy.programsTab.discountPercentLabel
                    : copy.programsTab.discountDollarLabel}
                </span>
                <Input
                  type="number"
                  min={0.01}
                  step="any"
                  aria-label={copy.programsTab.benefitValueAria}
                  placeholder={
                    programBenefitType === "percent_off"
                      ? copy.programsTab.benefitPercentPlaceholder
                      : copy.programsTab.benefitDollarPlaceholder
                  }
                  value={programBenefitValue}
                  onChange={(event) => setProgramBenefitValue(event.target.value)}
                />
              </div>
            ) : null}

            <div>
              <span className="mb-1 block text-xs font-semibold text-[var(--sm-text-secondary)]">
                {copy.programsTab.signupUrlLabel}
              </span>
              <Input
                aria-label={copy.programsTab.signupUrlAria}
                placeholder={copy.programsTab.signupUrlPlaceholder}
                value={programSignupUrl}
                onChange={(event) => setProgramSignupUrl(event.target.value)}
              />
            </div>

            <div className="sm:col-span-2 lg:col-span-2">
              <span className="mb-1 block text-xs font-semibold text-[var(--sm-text-secondary)]">
                {copy.programsTab.descriptionLabel}
              </span>
              <Input
                aria-label={copy.programsTab.descriptionAria}
                placeholder={copy.programsTab.descriptionPlaceholder}
                value={programDescription}
                onChange={(event) => setProgramDescription(event.target.value)}
              />
            </div>

            <div className="sm:col-span-2 lg:col-span-3">
              <span className="mb-1 block text-xs font-semibold text-[var(--sm-text-secondary)]">
                {copy.programsTab.signupStepsLabel}
              </span>
              <Input.TextArea
                rows={3}
                aria-label={copy.programsTab.signupStepsAria}
                placeholder={copy.programsTab.signupStepsPlaceholder}
                value={programSignupSteps}
                onChange={(event) => setProgramSignupSteps(event.target.value)}
              />
            </div>

            <div className="flex items-end sm:col-span-2 lg:col-span-3">
              <Button type="primary" onClick={() => void createProgram()} className="w-full sm:w-auto">
                {copy.programsTab.createProgram}
              </Button>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <Table<Record<string, unknown>>
            rowKey={(record) => readString(record, "pkey") ?? Math.random().toString()}
            loading={loading.programs}
            dataSource={programs}
            locale={{ emptyText: <AppEmpty description={copy.programsTab.empty} /> }}
            columns={[
              {
                title: copy.programsTab.programCol,
                render: (_, record) => {
                  const id = readString(record, "pkey");
                  const title = resolveEntityTitle(record, copy.programsTab.programCol);
                  return id ? (
                    <Link
                      href={`/programs/${encodeURIComponent(id)}`}
                      className="font-medium text-[var(--sm-text)] no-underline transition hover:text-[var(--sm-link)] hover:underline"
                    >
                      {title}
                    </Link>
                  ) : (
                    <span className="font-medium text-[var(--sm-text)]">
                      {title}
                    </span>
                  );
                },
              },
              {
                title: copy.common.typeCol,
                render: (_, record) => {
                  const type = readString(record, "type") ?? "";
                  const label =
                    type === "credit_card"
                      ? programMessages.types.credit_card
                      : type === "membership"
                        ? programMessages.types.membership
                        : type
                          ? programMessages.types.other
                          : "";
                  return label ? (
                    <Tag color={type === "membership" ? "gold" : "blue"}>
                      {label}
                    </Tag>
                  ) : null;
                },
              },
              {
                title: copy.programsTab.benefitCol,
                render: (_, record) => {
                  const normalized = normalizeProgramRecord(record);
                  const badge = normalized
                    ? formatProgramBenefitBadge(normalized, programMessages.benefits)
                    : null;
                  return badge ? (
                    <Tag color="green">{badge}</Tag>
                  ) : (
                    <span className="text-xs text-[var(--sm-text-muted)]">
                      {copy.programsTab.infoOnly}
                    </span>
                  );
                },
              },
              {
                title: copy.programsTab.offeredByCol,
                render: (_, record) => {
                  const entityId = readString(record, "entity_id");
                  const offeringName = readString(record, "offering_name");
                  if (!entityId || !offeringName) {
                    return <span className="text-[var(--sm-text-muted)]">{copy.common.unknown}</span>;
                  }
                  const base =
                    readString(record, "entity_type") === "b"
                      ? "/brand-detail"
                      : "/site-detail";
                  return (
                    <Link
                      href={`${base}/${encodeURIComponent(entityId)}`}
                      className="font-medium text-[var(--sm-text)] no-underline transition hover:text-[var(--sm-link)]"
                    >
                      {offeringName}
                    </Link>
                  );
                },
              },
              {
                title: copy.programsTab.activeCol,
                render: (_, record) => {
                  const id = readString(record, "pkey") ?? "";
                  const active = record.active === true;
                  return (
                    <Switch
                      checked={active}
                      aria-label={formatMessage(copy.programsTab.activeStatusAria, {
                        name: resolveEntityTitle(record, "program"),
                      })}
                      onChange={(next) =>
                        void runProgramMutation(
                          `/program/${encodeURIComponent(id)}`,
                          "PUT",
                          next
                            ? copy.programsTab.activatedToast
                            : copy.programsTab.deactivatedToast,
                          { active: next },
                        )
                      }
                    />
                  );
                },
              },
              {
                title: copy.common.actionsCol,
                render: (_, record) => {
                  const id = readString(record, "pkey") ?? "";
                  return (
                    <div className="flex flex-wrap items-center gap-2">
                      {id ? (
                        <AppButtonLink
                          href={`/entity-create/program?edit=${encodeURIComponent(id)}`}
                          size="small"
                          type="default"
                        >
                          {programMessages.manager.editButton}
                        </AppButtonLink>
                      ) : null}
                      <Popconfirm
                        title={copy.programsTab.deleteConfirm}
                        onConfirm={() =>
                          void runProgramMutation(
                            `/program/${encodeURIComponent(id)}`,
                            "DELETE",
                            copy.programsTab.deletedToast,
                          )
                        }
                      >
                        <Button size="small" danger>
                          {copy.common.delete}
                        </Button>
                      </Popconfirm>
                    </div>
                  );
                },
              },
            ]}
          />
        </div>
      </div>
    );
  }

  function renderCatalogSection(options: {
    heading: string;
    columnTitle: string;
    emptyText: string;
    detailPath: string;
    deletePath: (id: string) => string;
    deleteButtonLabel: string;
    deleteConfirmTitle: string;
    deleteSuccess: string;
    publishKind: "brand" | "site";
    fallbackTitle: string;
    records: Record<string, unknown>[];
  }) {
    return (
      <div className="rounded-[var(--sm-radius-lg)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] p-4 sm:p-5">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h3 className="m-0 text-xs font-bold uppercase tracking-[0.14em] text-[var(--sm-text-muted)]">
            {options.heading}
          </h3>
          <span className="sm-numeral rounded-[var(--sm-radius-pill)] bg-[var(--sm-surface)] px-2.5 py-0.5 text-xs font-semibold text-[var(--sm-text-secondary)]">
            {options.records.length}
          </span>
        </div>
        <div className="overflow-x-auto">
          <Table<Record<string, unknown>>
            rowKey={(record) => readString(record, "pkey") ?? Math.random().toString()}
            loading={loading.catalog}
            dataSource={options.records}
            locale={{ emptyText: <AppEmpty description={options.emptyText} /> }}
            columns={[
              {
                title: options.columnTitle,
                render: (_, record) => {
                  const id = readString(record, "pkey") ?? "";
                  return (
                    <Link
                      href={`${options.detailPath}/${encodeURIComponent(id)}`}
                      className="font-medium text-[var(--sm-text)] no-underline transition hover:text-[var(--sm-link)]"
                    >
                      {resolveEntityTitle(record, options.fallbackTitle)}
                    </Link>
                  );
                },
              },
              {
                title: copy.common.statusCol,
                render: (_, record) => renderPublishedTag(record, copy.common),
              },
              {
                title: copy.common.createdCol,
                render: (_, record) => (
                  <span className="sm-numeral text-xs text-[var(--sm-text-muted)]">
                    {formatDate(record.created_at, locale) ?? copy.common.notAvailable}
                  </span>
                ),
              },
              {
                title: copy.common.actionsCol,
                render: (_, record) => {
                  const id = readString(record, "pkey") ?? "";
                  const published = record.published === true;
                  return (
                    <div className="flex flex-wrap gap-2">
                      <Button
                        size="small"
                        type={published ? "default" : "primary"}
                        onClick={() =>
                          void toggleCatalogPublished(options.publishKind, id, !published)
                        }
                      >
                        {published ? copy.common.unpublish : copy.common.publish}
                      </Button>
                      <Popconfirm
                        title={options.deleteConfirmTitle}
                        onConfirm={() =>
                          void runAdminAction(options.deletePath(id), options.deleteSuccess)
                        }
                      >
                        <Button size="small" danger>
                          {options.deleteButtonLabel}
                        </Button>
                      </Popconfirm>
                    </div>
                  );
                },
              },
            ]}
          />
        </div>
      </div>
    );
  }

  async function completeRequest(requestId: string) {
    try {
      await fetchBackendWithAuth("/admin/complete-request", {
        method: "POST",
        body: JSON.stringify({
          pkey: requestId,
          comment: requestComments[requestId] ?? "",
        }),
      });
      message.success(copy.requestQueue.completedToast);
      void loadRequests();
    } catch (error) {
      console.error(error);
      message.error(copy.requestQueue.updateError);
    }
  }

  async function denyRequest(requestId: string) {
    try {
      await fetchBackendWithAuth("/admin/complete-request", {
        method: "POST",
        body: JSON.stringify({
          pkey: requestId,
          comment: requestComments[requestId] ?? "",
          status: "denied",
        }),
      });
      message.success(copy.requestQueue.deniedToast);
      void loadRequests();
    } catch (error) {
      console.error(error);
      message.error(copy.requestQueue.updateError);
    }
  }

  async function saveRequestComment(requestId: string) {
    try {
      await fetchBackendWithAuth("/admin/save-request-comment", {
        method: "POST",
        body: JSON.stringify({
          pkey: requestId,
          comment: requestComments[requestId] ?? "",
        }),
      });
      message.success(copy.requestQueue.commentSavedToast);
      void loadRequests();
    } catch (error) {
      console.error(error);
      message.error(copy.requestQueue.updateError);
    }
  }

  const visibleRequests = React.useMemo(() => {
    if (requestTypeFilter === "all") {
      return requests;
    }
    return requests.filter(
      (record) => normalizeRequestType(record.type) === requestTypeFilter,
    );
  }, [requestTypeFilter, requests]);

  const requestTypeFilterOptions = [
    { value: "all", label: copy.requestQueue.allTypes },
    ...requestCopy.typeOptions.map((option) => ({ ...option })),
    { value: "news", label: requestCopy.typeLabels.news },
    { value: "suggestion", label: requestCopy.typeLabels.suggestion },
    { value: "bug", label: requestCopy.typeLabels.bug },
    { value: "enhancement", label: requestCopy.typeLabels.enhancement },
    {
      value: "delete-account",
      label: requestCopy.typeLabels["delete-account"],
    },
  ];

  async function updateUserPermission(userId: string, permissionId: string) {
    try {
      await fetchBackendWithAuth(
        `/user/permission/${encodeURIComponent(userId)}/${encodeURIComponent(permissionId)}`,
        { method: "PUT" },
      );
      message.success(copy.usersTab.permissionUpdatedToast);
      void loadUsers();
    } catch (error) {
      console.error(error);
      message.error(copy.usersTab.permissionUpdateError);
    }
  }

  async function updateUserStatus(userId: string, active: boolean) {
    try {
      await fetchBackendWithAuth(
        active
          ? `/user/activate/${encodeURIComponent(userId)}`
          : `/user/deactivate/${encodeURIComponent(userId)}`,
        { method: "POST" },
      );
      message.success(copy.usersTab.userStatusUpdatedToast);
      void loadUsers();
    } catch (error) {
      console.error(error);
      message.error(copy.usersTab.userStatusUpdateError);
    }
  }

  type AdminSectionDefinition = PanelNavItem & {
    sectionDescription: string;
    supportsRefresh?: boolean;
    children: React.ReactNode;
  };

  const adminSections: AdminSectionDefinition[] = [
    {
      key: "news",
      group: copy.groups.moderationQueue,
      label: copy.tabs.news,
      accessibleLabel: copy.tabs.news,
      icon: <ReadOutlined />,
      badge: news.length > 0 ? news.length : null,
      sectionDescription: copy.sectionDescriptions.news,
      supportsRefresh: true,
      children: (
        <div className="overflow-x-auto">
          <Table<Record<string, unknown>>
            rowKey={(record) => readString(record, "pkey") ?? Math.random().toString()}
            loading={loading.news}
            dataSource={news}
            locale={{ emptyText: <AppEmpty description={copy.newsQueue.empty} /> }}
            columns={[
              {
                title: copy.newsQueue.newsCol,
                render: (_, record) => {
                  const id = readString(record, "pkey") ?? "";
                  return (
                    <Link
                      href={`/news-detail/${encodeURIComponent(id)}`}
                      className="font-medium text-[var(--sm-text)] no-underline transition hover:text-[var(--sm-link)]"
                    >
                      {resolveEntityTitle(record, copy.newsQueue.fallbackTitle)}
                    </Link>
                  );
                },
              },
              {
                title: copy.common.createdCol,
                render: (_, record) =>
                  renderTimestampCell(record.created_at, locale, copy.common.notAvailable),
              },
              {
                title: copy.newsQueue.submittedByCol,
                render: (_, record) => (
                  <span className="text-sm text-[var(--sm-text-secondary)]">
                    {readAuthorName(record, "User_News_user_idToUser", copy.common.unknown)}
                  </span>
                ),
              },
              {
                title: copy.common.actionsCol,
                render: (_, record) =>
                  renderPublishArchiveButtons("news", readString(record, "pkey") ?? ""),
              },
            ]}
          />
        </div>
      ),
    },
    {
      key: "item",
      group: copy.groups.moderationQueue,
      label: copy.tabs.item,
      accessibleLabel: copy.tabs.item,
      icon: <InboxOutlined />,
      badge: items.length > 0 ? items.length : null,
      sectionDescription: copy.sectionDescriptions.item,
      supportsRefresh: true,
      children: (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {items.length > 0 ? (
            items.map((item, index) => {
              const id = resolveEntityId(item, `item-${index + 1}`);
              const image = resolveEntityImage(item);
              return (
                <div
                  key={id}
                  className="flex flex-col justify-between rounded-[var(--sm-radius-lg)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] p-4 transition hover:border-[var(--sm-border-strong)] hover:bg-[var(--sm-surface)] hover:shadow-[var(--sm-shadow-hover)]"
                >
                  <div className="flex gap-3.5">
                    <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface)]">
                      <EntityImage
                        src={image}
                        alt=""
                        width={80}
                        height={80}
                        className="h-full w-full object-cover"
                        unoptimized
                        fallback={
                          <EntityImagePlaceholder className="px-1 text-center text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--sm-text-muted)]" />
                        }
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <Link
                        href={`/item-detail/${encodeURIComponent(id)}`}
                        className="line-clamp-2 text-sm font-semibold leading-5 text-[var(--sm-text)] no-underline transition hover:text-[var(--sm-link)]"
                      >
                        {resolveEntityTitle(
                          item,
                          formatMessage(copy.itemQueue.itemFallback, { index: index + 1 }),
                        )}
                      </Link>
                      <p className="sm-numeral mt-1.5 mb-0 text-xs text-[var(--sm-text-muted)]">
                        {formatDate(item.created_at, locale) ?? copy.itemQueue.noTimestamp}
                      </p>
                      <p className="mt-1 mb-0 truncate text-xs text-[var(--sm-text-secondary)]">
                        {formatMessage(copy.itemQueue.submittedBy, {
                          author: readAuthorName(
                            item,
                            "User_Item_user_idToUser",
                            copy.common.unknown,
                          ),
                        })}
                      </p>
                    </div>
                  </div>
                  <div className="mt-4 border-t border-[var(--sm-border-subtle)] pt-3">
                    {renderPublishArchiveButtons("item", id)}
                  </div>
                </div>
              );
            })
          ) : (
            <div className="col-span-full flex min-h-[220px] items-center justify-center rounded-[var(--sm-radius-lg)] border border-dashed border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] p-6">
              <AppEmpty description={copy.itemQueue.empty} />
            </div>
          )}
        </div>
      ),
    },
    {
      key: "event",
      group: copy.groups.moderationQueue,
      label: copy.tabs.event,
      accessibleLabel: copy.tabs.event,
      icon: <CalendarOutlined />,
      badge: events.length > 0 ? events.length : null,
      sectionDescription: copy.sectionDescriptions.event,
      supportsRefresh: true,
      children: (
        <div className="overflow-x-auto">
          <Table<Record<string, unknown>>
            rowKey={(record) => readString(record, "pkey") ?? Math.random().toString()}
            loading={loading.event}
            dataSource={events}
            pagination={false}
            columns={[
              {
                title: copy.eventQueue.eventCol,
                render: (_, record) => {
                  const id = readString(record, "pkey") ?? "";
                  return (
                    <Link
                      href={`/event-list/view/${encodeURIComponent(id)}`}
                      className="font-medium text-[var(--sm-text)] no-underline transition hover:text-[var(--sm-link)]"
                    >
                      {readString(record, "name") ?? copy.eventQueue.fallbackTitle}
                    </Link>
                  );
                },
              },
              {
                title: copy.common.userCol,
                render: (_, record) => {
                  const user = asRecord(record.User);
                  const userId = readString(user, "pkey");
                  const name = readString(user, "name") ?? copy.common.unknown;
                  return userId ? (
                    <Link
                      href={`/user/${encodeURIComponent(userId)}`}
                      className="text-[var(--sm-link)] underline"
                    >
                      {name}
                    </Link>
                  ) : (
                    <span className="text-[var(--sm-text-muted)]">{name}</span>
                  );
                },
              },
              {
                title: copy.eventQueue.startCol,
                render: (_, record) =>
                  renderTimestampCell(record.start_time, locale, copy.common.notAvailable),
              },
              {
                title: copy.common.actionsCol,
                render: (_, record) =>
                  renderPublishArchiveButtons("event", readString(record, "pkey") ?? ""),
              },
            ]}
          />
        </div>
      ),
    },
    {
      key: "request",
      group: copy.groups.moderationQueue,
      label: copy.tabs.request,
      accessibleLabel: copy.tabs.request,
      icon: <AuditOutlined />,
      badge: requests.length > 0 ? requests.length : null,
      sectionDescription: copy.sectionDescriptions.request,
      supportsRefresh: true,
      children: (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-3 rounded-[var(--sm-radius-lg)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] p-3.5">
            <Select
              value={requestFilter}
              onChange={setRequestFilter}
              aria-label={copy.requestQueue.filterAria}
              options={[
                { value: "all", label: copy.requestQueue.filterAll },
                { value: "incomplete", label: copy.requestQueue.filterIncomplete },
                { value: "accepted", label: copy.requestQueue.filterAccepted },
                { value: "denied", label: copy.requestQueue.filterDenied },
              ]}
              style={{ width: 200 }}
            />
            <Select
              value={requestTypeFilter}
              onChange={setRequestTypeFilter}
              aria-label={copy.requestQueue.typeFilterAria}
              options={requestTypeFilterOptions}
              style={{ width: 220 }}
            />
          </div>
          <div className="overflow-x-auto">
            <Table<AdminRequestRecord>
              rowKey="pkey"
              loading={loading.request}
              dataSource={visibleRequests}
              pagination={false}
              locale={{ emptyText: <AppEmpty description={copy.requestQueue.empty} /> }}
              columns={[
                {
                  title: copy.common.typeCol,
                  dataIndex: "type",
                  key: "type",
                  render: (value: string | undefined) => (
                    <Tag color={getRequestTypeTagColor(value)}>
                      {getRequestTypeLabel(
                        value,
                        requestCopy.typeLabels,
                        copy.common.unknown,
                      )}
                    </Tag>
                  ),
                },
                { title: copy.common.titleCol, dataIndex: "title", key: "title" },
                {
                  title: copy.common.userCol,
                  render: (_, record) => {
                    const user = asRecord(
                      record.User ??
                        (record as Record<string, unknown>)
                          .User_User_request_user_idToUser,
                    );
                    const userId = readString(user, "pkey");
                    const name =
                      readString(user, "name") ??
                      readString(user, "email") ??
                      copy.common.unknown;
                    return userId ? (
                      <Link
                        href={`/user/${encodeURIComponent(userId)}`}
                        className="text-[var(--sm-link)] underline"
                      >
                        {name}
                      </Link>
                    ) : (
                      name
                    );
                  },
                },
                {
                  title: copy.common.createdCol,
                  dataIndex: "created_at",
                  key: "created_at",
                  render: (value: unknown) =>
                    renderTimestampCell(value, locale, copy.common.notAvailable),
                },
                {
                  title: copy.common.statusCol,
                  render: (_, record) => {
                    const status = resolveRequestStatus(record);
                    const color =
                      status === "denied"
                        ? "red"
                        : status === "accepted"
                          ? "green"
                          : "orange";
                    const label =
                      status === "denied"
                        ? copy.requestQueue.statusDenied
                        : record.status?.trim().toLowerCase() === "accepted"
                          ? copy.requestQueue.statusAccepted
                          : status === "accepted"
                            ? copy.requestQueue.statusCompleted
                            : copy.requestQueue.statusInReview;
                    return <Tag color={color}>{label}</Tag>;
                  },
                },
              ]}
              expandable={{
                expandedRowRender: (record) => {
                  const status = resolveRequestStatus(record);
                  const isResolved = status !== "pending";
                  const targetTab = resolveRequestAdminTab(record.type, isAdmin);
                  const targetTabLabel = targetTab ? copy.tabs[targetTab] : null;
                  const entityLink = resolveRequestEntityLink(record);

                  return (
                    <div className="space-y-3 rounded-[var(--sm-radius-md)] bg-[var(--sm-surface-subtle)] p-4">
                      {targetTab || entityLink ? (
                        <div className="flex flex-wrap items-center gap-2">
                          {targetTab && targetTabLabel ? (
                            <Button
                              size="small"
                              onClick={() => setActiveTab(targetTab)}
                            >
                              {formatMessage(copy.requestQueue.openTab, {
                                tab: targetTabLabel,
                              })}
                            </Button>
                          ) : null}
                          {entityLink ? (
                            <AppButtonLink
                              href={entityLink.href}
                              size="small"
                              type="default"
                            >
                              {entityLink.label ?? copy.requestQueue.openTarget}
                            </AppButtonLink>
                          ) : null}
                        </div>
                      ) : null}
                      <p className="m-0 whitespace-pre-line text-sm leading-6 text-[var(--sm-text-secondary)]">
                        {record.description ?? copy.requestQueue.noDescription}
                      </p>
                      <Input.TextArea
                        rows={4}
                        value={requestComments[record.pkey] ?? ""}
                        disabled={isResolved}
                        onChange={(event) =>
                          setRequestComments((current) => ({
                            ...current,
                            [record.pkey]: event.target.value,
                          }))
                        }
                        placeholder={copy.requestQueue.reviewerCommentPlaceholder}
                        aria-label={copy.requestQueue.reviewerCommentPlaceholder}
                      />
                      <div className="flex flex-wrap justify-end gap-2">
                        <Button
                          disabled={isResolved}
                          onClick={() => void saveRequestComment(record.pkey)}
                        >
                          {copy.requestQueue.saveComment}
                        </Button>
                        <Popconfirm
                          title={copy.requestQueue.denyConfirm}
                          okText={copy.requestQueue.denyButton}
                          cancelText={copy.requestQueue.cancelButton}
                          disabled={isResolved}
                          onConfirm={() => void denyRequest(record.pkey)}
                        >
                          <Button danger disabled={isResolved}>
                            {copy.requestQueue.deny}
                          </Button>
                        </Popconfirm>
                        <Button
                          type="primary"
                          disabled={isResolved}
                          onClick={() => void completeRequest(record.pkey)}
                        >
                          {copy.requestQueue.markComplete}
                        </Button>
                      </div>
                    </div>
                  );
                },
              }}
            />
          </div>
        </div>
      ),
    },
    {
      key: "entities",
      group: copy.groups.catalogOps,
      label: copy.tabs.entities,
      accessibleLabel: copy.tabs.entities,
      icon: <DatabaseOutlined />,
      badge: entityTotal > 0 ? entityTotal : null,
      sectionDescription: copy.sectionDescriptions.entities,
      supportsRefresh: true,
      children: renderEntitiesSection(),
    },
    {
      key: "programs",
      group: copy.groups.catalogOps,
      label: copy.tabs.programs,
      accessibleLabel: copy.tabs.programs,
      icon: <GiftOutlined />,
      badge: programs.length > 0 ? programs.length : null,
      sectionDescription: copy.sectionDescriptions.programs,
      supportsRefresh: true,
      children: renderProgramsSection(),
    },
    {
      key: "scraping",
      group: copy.groups.catalogOps,
      label: copy.tabs.scraping,
      accessibleLabel: copy.tabs.scraping,
      icon: <LinkOutlined />,
      badge:
        scrapingItemCount && scrapingItemCount > 0 ? scrapingItemCount : null,
      sectionDescription: copy.sectionDescriptions.scraping,
      supportsRefresh: true,
      children: (
        <AdminScrapingTargetsPanel
          refreshNonce={scrapingRefreshNonce}
          onCountChange={setScrapingItemCount}
        />
      ),
    },
    ...(isAdmin
      ? [
          {
            key: "catalog",
            group: copy.groups.catalogOps,
            label: copy.tabs.catalog,
            accessibleLabel: copy.tabs.catalog,
            icon: <ShopOutlined />,
            sectionDescription: copy.sectionDescriptions.catalog,
            supportsRefresh: true,
            children: (
              <div className="space-y-6">
                {renderCatalogSection({
                  heading: copy.catalogTab.brandsHeading,
                  columnTitle: copy.catalogTab.brandCol,
                  emptyText: copy.catalogTab.noBrands,
                  detailPath: "/brand-detail",
                  deletePath: (id) => `/admin/delete-brand/${encodeURIComponent(id)}`,
                  deleteButtonLabel: copy.catalogTab.deleteBrandButton,
                  deleteConfirmTitle: copy.catalogTab.deleteBrandConfirm,
                  deleteSuccess: copy.catalogTab.brandDeletedToast,
                  publishKind: "brand",
                  fallbackTitle: copy.catalogTab.brandCol,
                  records: brands,
                })}
                {renderCatalogSection({
                  heading: copy.catalogTab.sitesHeading,
                  columnTitle: copy.catalogTab.siteCol,
                  emptyText: copy.catalogTab.noSites,
                  detailPath: "/site-detail",
                  deletePath: (id) => `/admin/delete-site/${encodeURIComponent(id)}`,
                  deleteButtonLabel: copy.catalogTab.deleteSiteButton,
                  deleteConfirmTitle: copy.catalogTab.deleteSiteConfirm,
                  deleteSuccess: copy.catalogTab.siteDeletedToast,
                  publishKind: "site",
                  fallbackTitle: copy.catalogTab.siteCol,
                  records: sites,
                })}
              </div>
            ),
          } satisfies AdminSectionDefinition,
        ]
      : []),
    {
      key: "family",
      group: copy.groups.catalogOps,
      label: copy.tabs.family,
      accessibleLabel: copy.tabs.family,
      icon: <ApartmentOutlined />,
      sectionDescription: copy.sectionDescriptions.family,
      children: <TaxonomyManager kind="family" embedded />,
    },
    {
      key: "category",
      group: copy.groups.catalogOps,
      label: copy.tabs.category,
      accessibleLabel: copy.tabs.category,
      icon: <AppstoreOutlined />,
      sectionDescription: copy.sectionDescriptions.category,
      children: <TaxonomyManager kind="category" embedded />,
    },
    {
      key: "user",
      group: copy.groups.directory,
      label: copy.tabs.user,
      accessibleLabel: copy.tabs.user,
      icon: <TeamOutlined />,
      badge: users.length > 0 ? users.length : null,
      sectionDescription: isAdmin
        ? copy.sectionDescriptions.userAdmin
        : copy.sectionDescriptions.userReadOnly,
      supportsRefresh: true,
      children: (
        <div className="overflow-x-auto">
          <Table<Record<string, unknown>>
            rowKey={(record) => readString(record, "pkey") ?? Math.random().toString()}
            loading={loading.user}
            dataSource={users}
            columns={[
              {
                title: copy.common.nameCol,
                render: (_, record) => {
                  const userId = readString(record, "pkey");
                  const name = readString(record, "name") ?? copy.common.unknown;
                  return userId ? (
                    <Link
                      href={`/user/${encodeURIComponent(userId)}`}
                      className="font-medium text-[var(--sm-link)] underline"
                    >
                      {name}
                    </Link>
                  ) : (
                    <span className="font-medium text-[var(--sm-text)]">
                      {name}
                    </span>
                  );
                },
              },
              {
                title: copy.usersTab.emailCol,
                render: (_, record) => (
                  <span className="text-sm text-[var(--sm-text-secondary)]">
                    {readString(record, "email") ?? copy.common.unknown}
                  </span>
                ),
              },
              {
                title: copy.usersTab.lastSignedInCol,
                render: (_, record) => (
                  <span className="sm-numeral text-xs text-[var(--sm-text-muted)]">
                    {formatDate(record.last_signed_in_time, locale) ?? copy.common.notAvailable}
                  </span>
                ),
              },
              {
                title: copy.usersTab.permissionCol,
                render: (_, record) => {
                  const id = readString(record, "pkey") ?? "";
                  const permission = asRecord(record.Permission);
                  const currentPermissionName = readString(permission, "name");
                  const currentPermissionId =
                    permissions.find((entry) => entry.name === currentPermissionName)?.pkey ??
                    undefined;

                  return isAdmin ? (
                    <Select
                      style={{ minWidth: 160 }}
                      value={currentPermissionId}
                      onChange={(value) => void updateUserPermission(id, value)}
                      options={permissions.map((entry) => ({
                        value: entry.pkey,
                        label: entry.name ?? entry.type ?? entry.pkey,
                      }))}
                    />
                  ) : (
                    currentPermissionName ?? copy.common.unknown
                  );
                },
              },
              {
                title: copy.usersTab.activeCol,
                render: (_, record) => (
                  <Switch
                    checked={Boolean(record.active)}
                    disabled={!isAdmin}
                    aria-label={formatMessage(copy.usersTab.activeStatusAria, {
                      name:
                        readString(record, "name") ??
                        readString(record, "email") ??
                        copy.usersTab.userFallback,
                    })}
                    onChange={(value) => void updateUserStatus(readString(record, "pkey") ?? "", value)}
                  />
                ),
              },
            ]}
          />
        </div>
      ),
    },
  ];

  const activeSection =
    adminSections.find((section) => section.key === activeTab) ?? adminSections[0];

  const sectionHeaderActions = (
    <>
      {activeSection.key === "news" || activeSection.key === "item" ? (
        <div className="flex items-center rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface)] px-3 py-1.5">
          <Checkbox
            checked={includeArchived}
            onChange={(event) => setIncludeArchived(event.target.checked)}
          >
            {copy.includeArchived}
          </Checkbox>
        </div>
      ) : null}
      {activeSection.supportsRefresh ? (
        <Button
          size="small"
          icon={<ReloadOutlined aria-hidden="true" />}
          loading={Boolean(loading[activeSection.key])}
          onClick={reloadCurrentTab}
        >
          {copy.refresh}
        </Button>
      ) : null}
    </>
  );

  const content = !auth.profile && !auth.loading ? (
    <div className="sm-card flex flex-col items-center gap-3 px-6 py-12 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-full border border-[var(--sm-border-strong)] bg-[var(--sm-surface-tint)] text-lg text-[var(--sm-link)]">
        <LockOutlined aria-hidden="true" />
      </span>
      <p className="m-0 max-w-md text-sm leading-7 text-[var(--sm-text-secondary)]">
        {copy.signInPrompt}{" "}
        <Link href="/login" className="font-semibold text-[var(--sm-link)] underline">
          {copy.openLogin}
        </Link>
      </p>
    </div>
  ) : auth.loading ? (
    <PanelLoadingSkeleton message={copy.loadingTools} rows={5} />
  ) : !canModerate ? (
    <div className="sm-card flex flex-col items-center gap-3 px-6 py-12 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-full border border-rose-500/30 bg-rose-500/10 text-lg text-[var(--sm-accent-coral)]">
        <LockOutlined aria-hidden="true" />
      </span>
      <p className="m-0 max-w-md text-sm leading-7 text-[var(--sm-text-secondary)]">
        {copy.noAccess}
      </p>
    </div>
  ) : (
    <div className="space-y-5">
      <div className="sm-card flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-5">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface-tint)] text-xs text-[var(--sm-link)]">
            <PlusOutlined aria-hidden="true" />
          </span>
          <div>
            <p className="m-0 text-xs font-bold uppercase tracking-[0.14em] text-[var(--sm-text-muted)]">
              {copy.quickCreateTitle}
            </p>
            <p className="m-0 text-xs text-[var(--sm-text-secondary)]">
              {copy.quickCreateSubtitle}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <AppButtonLink href="/entity-create/item">{copy.createItem}</AppButtonLink>
          <AppButtonLink href="/entity-create/brand">{copy.createBrand}</AppButtonLink>
          <AppButtonLink href="/entity-create/site">{copy.createSite}</AppButtonLink>
          <AppButtonLink href="/entity-create/event">{copy.createEvent}</AppButtonLink>
          <AppButtonLink href="/entity-create/news" type="primary">
            {copy.createNews}
          </AppButtonLink>
        </div>
      </div>

      <PanelWorkspaceShell
        navLabel={copy.navLabel}
        items={adminSections}
        activeKey={activeSection.key}
        onSelect={setActiveTab}
        sidebarHeader={
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-[var(--sm-text-muted)]">
              <SafetyCertificateOutlined aria-hidden="true" className="text-[var(--sm-link)]" />
              {copy.consoleHeader}
            </span>
            <Tag color={isAdmin ? "cyan" : "blue"} className="!m-0">
              {isAdmin ? copy.roleAdmin : copy.roleModerator}
            </Tag>
          </div>
        }
        sectionTitle={activeSection.label}
        sectionDescription={activeSection.sectionDescription}
        sectionIcon={activeSection.icon}
        headerActions={sectionHeaderActions}
      >
        {activeSection.children}
      </PanelWorkspaceShell>
    </div>
  );

  return (
    <section className="space-y-6">
      <PageIntro
        eyebrow={copy.eyebrow}
        title={copy.title}
        description={copy.description}
      />
      {content}
    </section>
  );
}
