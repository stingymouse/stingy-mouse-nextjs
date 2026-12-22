"use client";

import Link from "next/link";
import {
  App,
  Button,
  Checkbox,
  Empty,
  Input,
  Modal,
  Popconfirm,
  Select,
  Switch,
  Table,
  Tag,
} from "antd";
import {
  ApartmentOutlined,
  AppstoreOutlined,
  AuditOutlined,
  CalendarOutlined,
  DatabaseOutlined,
  GiftOutlined,
  InboxOutlined,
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
import { AppButtonLink } from "@/components/page/shared/app-button-link";
import { EntityImage, EntityImagePlaceholder } from "@/components/page/shared/entity-image";
import { PageIntro } from "@/components/page/shared/page-intro";
import {
  PanelLoadingSkeleton,
  PanelWorkspaceShell,
  type PanelNavItem,
} from "@/components/page/shared/panel-workspace-shell";
import { TaxonomyManager } from "@/components/page/taxonomy/taxonomy-manager";
import { fetchBackendWithAuth, unwrapBackendData } from "@/lib/auth-backend-client";
import { asRecord, canModerateEntities, getPermissionType } from "@/lib/entity-management";
import {
  formatProgramBenefitBadge,
  normalizeProgramRecord,
  type ProgramBenefitType,
} from "@/lib/program-pricing";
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
  completed?: boolean;
  reviewer_comment?: string | null;
  User?: Record<string, unknown> | null;
  Reviewer?: Record<string, unknown> | null;
};

function readString(record: Record<string, unknown> | null, key: string) {
  const value = record?.[key];
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function readAuthorName(record: Record<string, unknown>, key: string) {
  const author = asRecord(asRecord(record[key]));
  return readString(author, "name") ?? readString(author, "email") ?? "Unknown";
}

function formatDate(value: unknown) {
  if (typeof value !== "string") {
    return null;
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return null;
  }

  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

function renderPublishedTag(record: Record<string, unknown>) {
  const published = record.published === true;
  return (
    <Tag color={published ? "green" : "orange"}>
      {published ? "Published" : "Unpublished"}
    </Tag>
  );
}

function renderTimestampCell(value: unknown) {
  return (
    <span className="sm-numeral text-xs text-[var(--sm-text-muted)]">
      {formatDate(value) ?? "N/A"}
    </span>
  );
}

const ENTITY_PAGE_SIZE = 10;

export function AdminPageClient({ initialTab }: AdminPageClientProps) {
  const auth = useAuth();
  const { message } = App.useApp();
  const permissionType = getPermissionType(auth.profile);
  const canModerate = canModerateEntities(auth.profile);
  const isAdmin = permissionType === "admin";

  const [activeTab, setActiveTab] = React.useState(initialTab || "news");
  const [includeArchived, setIncludeArchived] = React.useState(false);
  const [requestFilter, setRequestFilter] = React.useState("incomplete");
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
      message.error("We couldn't load permission options.");
    }
  }, [isAdmin, message]);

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
      message.error("We couldn't load unpublished news.");
    } finally {
      setTabLoading("news", false);
    }
  }, [includeArchived, message, setTabLoading]);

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
      message.error("We couldn't load unpublished items.");
    } finally {
      setTabLoading("item", false);
    }
  }, [includeArchived, message, setTabLoading]);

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
      message.error("We couldn't load unpublished events.");
    } finally {
      setTabLoading("event", false);
    }
  }, [message, setTabLoading]);

  const loadRequests = React.useCallback(async () => {
    setTabLoading("request", true);
    try {
      const path =
        requestFilter && requestFilter !== "all"
          ? `/admin/requests/${requestFilter}`
          : "/admin/requests";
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
      message.error("We couldn't load requests.");
    } finally {
      setTabLoading("request", false);
    }
  }, [message, requestFilter, setTabLoading]);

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
      message.error("We couldn't load users.");
    } finally {
      setTabLoading("user", false);
    }
  }, [message, setTabLoading]);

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
      message.error("We couldn't load brands and sites.");
    } finally {
      setTabLoading("catalog", false);
    }
  }, [isAdmin, message, setTabLoading]);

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
      message.error("We couldn't load entities.");
    } finally {
      setTabLoading("entities", false);
    }
  }, [
    entityNameFilter,
    entityPage,
    entityTypeFilter,
    entityStatusFilter,
    message,
    setTabLoading,
  ]);

  const openEntityHistory = React.useCallback(async (record: Record<string, unknown>) => {
    const id = readString(record, "pkey");
    if (!id) {
      return;
    }

    setEntityHistoryTitle(`${resolveEntityTitle(record, "Entity")} — history`);
    setEntityHistory([]);
    setEntityHistoryLoading(true);
    try {
      const response = await fetchBackendWithAuth<{ data?: Record<string, unknown>[] }>(
        `/entity-admin/history/${encodeURIComponent(id)}`,
      );
      setEntityHistory(unwrapBackendData(response) ?? []);
    } catch (error) {
      console.error(error);
      message.error("We couldn't load the history for this entity.");
    } finally {
      setEntityHistoryLoading(false);
    }
  }, [message]);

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
      message.error("We couldn't load programs.");
    } finally {
      setTabLoading("programs", false);
    }
  }, [message, setTabLoading]);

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
        message.error("The action could not be completed.");
      }
    },
    [loadPrograms, message],
  );

  const createProgram = React.useCallback(async () => {
    const name = programName.trim();
    if (!name || !programEntityId) {
      message.error("Program name and offering are required.");
      return;
    }

    const needsValue =
      programBenefitType === "percent_off" || programBenefitType === "dollar_off";
    const parsedValue = needsValue ? Number(programBenefitValue) : null;
    if (needsValue && (!Number.isFinite(parsedValue) || (parsedValue ?? 0) <= 0)) {
      message.error("Please enter a positive benefit value.");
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
      message.success("Program created.");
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
      message.error("We couldn't create the program.");
    }
  }, [
    loadPrograms,
    message,
    programBenefitType,
    programBenefitValue,
    programDescription,
    programEntityId,
    programEntityType,
    programName,
    programSignupSteps,
    programSignupUrl,
    programType,
  ]);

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
        message.error("The action could not be completed.");
      }
    },
    [message, reloadCurrentTab],
  );

  const renderPublishArchiveButtons = React.useCallback(
    (kind: "news" | "item" | "event", id: string) => {
      const label = kind === "news" ? "News" : kind === "item" ? "Item" : "Event";
      const encodedId = encodeURIComponent(id);
      return (
        <div className="flex gap-2">
          <Button
            size="small"
            type="primary"
            onClick={() =>
              void runAdminAction(`/admin/publish-${kind}/${encodedId}`, `${label} published.`)
            }
          >
            Publish
          </Button>
          <Button
            size="small"
            danger
            onClick={() =>
              void runAdminAction(`/admin/archive-${kind}/${encodedId}`, `${label} archived.`)
            }
          >
            Archive
          </Button>
        </div>
      );
    },
    [runAdminAction],
  );

  const toggleCatalogPublished = React.useCallback(
    async (kind: "brand" | "site", id: string, nextPublished: boolean) => {
      if (!id) {
        return;
      }

      try {
        await fetchBackendWithAuth(`/${kind}/published/${encodeURIComponent(id)}`, {
          method: "PUT",
          body: JSON.stringify({ published: nextPublished }),
        });
        message.success(
          `${kind === "brand" ? "Brand" : "Site"} ${nextPublished ? "published." : "unpublished."}`,
        );
        void loadBrandsAndSites();
      } catch (error) {
        console.error(error);
        message.error("The action could not be completed.");
      }
    },
    [loadBrandsAndSites, message],
  );

  const renderEntitiesSection = React.useCallback(() => {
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
            aria-label="Filter entities by name"
            placeholder="Search by name"
            allowClear
            value={entityNameFilter}
            onChange={(event) => {
              setEntityPage(1);
              setEntityNameFilter(event.target.value);
            }}
            className="!w-56"
          />
          {renderFilterSelect(
            "Filter entities by type",
            entityTypeFilter,
            (value) => {
              setEntityPage(1);
              setEntityTypeFilter(value);
            },
            [
              { value: "all", label: "All types" },
              { value: "news", label: "News" },
              { value: "item", label: "Items" },
              { value: "brand", label: "Brands" },
              { value: "site", label: "Sites" },
              { value: "event", label: "Events" },
            ],
            "!w-40",
          )}
          {renderFilterSelect(
            "Filter entities by status",
            entityStatusFilter,
            (value) => {
              setEntityPage(1);
              setEntityStatusFilter(value);
            },
            [
              { value: "all", label: "All statuses" },
              { value: "published", label: "Published" },
              { value: "unpublished", label: "Unpublished" },
            ],
            "!w-44",
          )}
        </div>

        <div className="overflow-x-auto">
          <Table<Record<string, unknown>>
            rowKey={(record) => readString(record, "pkey") ?? Math.random().toString()}
            loading={loading.entities}
            dataSource={entities}
            locale={{ emptyText: <Empty description="No entities match the filters." /> }}
            pagination={{
              current: entityPage,
              pageSize: ENTITY_PAGE_SIZE,
              total: entityTotal,
              showSizeChanger: false,
              onChange: (page: number) => setEntityPage(page),
            }}
            columns={[
              {
                title: "Type",
                render: (_, record) => (
                  <Tag className="uppercase">{readString(record, "type") ?? "unknown"}</Tag>
                ),
              },
              {
                title: "Name",
                render: (_, record) => {
                  const type = readString(record, "type") ?? "";
                  const title = resolveEntityTitle(record, "Untitled entity");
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
                title: "Status",
                render: (_, record) => renderPublishedTag(record),
              },
              {
                title: "Created",
                render: (_, record) => (
                  <span className="sm-numeral text-xs text-[var(--sm-text-muted)]">
                    {formatDate(record.created_at) ?? "N/A"}
                  </span>
                ),
              },
              {
                title: "Actions",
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
                  const destructiveLabel =
                    type === "brand" || type === "site" ? "Delete" : "Archive";
                  return (
                    <div className="flex flex-wrap gap-2">
                      <Button size="small" onClick={() => void openEntityHistory(record)}>
                        History
                      </Button>
                      {destructivePath ? (
                        <Popconfirm
                          title={
                            destructiveLabel === "Delete"
                              ? "Delete this entity permanently?"
                              : "Archive this entity?"
                          }
                          onConfirm={() =>
                            void runAdminAction(
                              destructivePath,
                              destructiveLabel === "Delete"
                                ? "Entity deleted."
                                : "Entity archived.",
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
          title={entityHistoryTitle ?? "History"}
          footer={null}
          onCancel={() => setEntityHistoryTitle(null)}
        >
          {entityHistoryLoading ? (
            <div className="py-6 text-center text-sm text-[var(--sm-text-muted)]">Loading history…</div>
          ) : entityHistory.length === 0 ? (
            <div className="py-6 text-center text-sm text-[var(--sm-text-muted)]">No history recorded yet.</div>
          ) : (
            <ul className="m-0 max-h-96 list-none space-y-2.5 overflow-y-auto p-0">
              {entityHistory.map((entry, index) => (
                <li
                  key={readString(entry, "pkey") ?? String(index)}
                  className="rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] px-3.5 py-2.5 text-sm"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold uppercase tracking-[0.08em] text-[var(--sm-link)]">
                      {readString(entry, "action") ?? "action"}
                    </span>
                    <span className="sm-numeral text-xs text-[var(--sm-text-muted)]">
                      {formatDate(entry.timestamp) ?? "N/A"}
                    </span>
                  </div>
                  <div className="mt-1 text-[var(--sm-text-secondary)]">
                    {readString(entry, "actor") ?? "System"}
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
  }, [
    entities,
    entityTotal,
    entityPage,
    entityNameFilter,
    entityTypeFilter,
    entityStatusFilter,
    entityHistory,
    entityHistoryLoading,
    entityHistoryTitle,
    loading.entities,
    openEntityHistory,
    runAdminAction,
  ]);

  const renderProgramsSection = React.useCallback(() => {
    const entityOptions = (
      programEntityType === "brand" ? programBrands : programSites
    )
      .map((record) => ({
        value: readString(record, "pkey") ?? "",
        label: resolveEntityTitle(record, "Entity"),
      }))
      .filter((option) => option.value);

    return (
      <div className="space-y-5">
        <div className="rounded-[var(--sm-radius-lg)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] p-4 sm:p-5">
          <p className="m-0 mb-3 text-xs font-bold uppercase tracking-[0.14em] text-[var(--sm-link)]">
            Add program
          </p>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <span className="mb-1 block text-xs font-semibold text-[var(--sm-text-secondary)]">
                Offering type
              </span>
              <Select
                aria-label="Program offering type"
                value={programEntityType}
                onChange={(value: string) => {
                  setProgramEntityType(value === "site" ? "site" : "brand");
                  setProgramEntityId(undefined);
                }}
                options={[
                  { value: "brand", label: "Brand" },
                  { value: "site", label: "Site" },
                ]}
                className="w-full"
              />
            </div>

            <div>
              <span className="mb-1 block text-xs font-semibold text-[var(--sm-text-secondary)]">
                Offering
              </span>
              <Select
                aria-label="Program offering"
                value={programEntityId}
                onChange={(value: string) => setProgramEntityId(value)}
                options={entityOptions}
                className="w-full"
              />
            </div>

            <div>
              <span className="mb-1 block text-xs font-semibold text-[var(--sm-text-secondary)]">
                Program name
              </span>
              <Input
                aria-label="Program name"
                placeholder="Program name"
                value={programName}
                onChange={(event) => setProgramName(event.target.value)}
              />
            </div>

            <div>
              <span className="mb-1 block text-xs font-semibold text-[var(--sm-text-secondary)]">
                Program type
              </span>
              <Select
                aria-label="Program type"
                value={programType}
                onChange={(value: string) => setProgramType(value)}
                options={[
                  { value: "credit_card", label: "Credit card" },
                  { value: "membership", label: "Membership" },
                  { value: "other", label: "Other" },
                ]}
                className="w-full"
              />
            </div>

            <div>
              <span className="mb-1 block text-xs font-semibold text-[var(--sm-text-secondary)]">
                Benefit type
              </span>
              <Select
                aria-label="Program benefit type"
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
                  { value: "info", label: "Info / Perk only" },
                  { value: "tax_exempt", label: "Saves sales tax" },
                  { value: "percent_off", label: "Percent off (%)" },
                  { value: "dollar_off", label: "Dollar off ($)" },
                ]}
                className="w-full"
              />
            </div>

            {programBenefitType === "percent_off" ||
            programBenefitType === "dollar_off" ? (
              <div>
                <span className="mb-1 block text-xs font-semibold text-[var(--sm-text-secondary)]">
                  {programBenefitType === "percent_off"
                    ? "Discount (%)"
                    : "Discount ($)"}
                </span>
                <Input
                  type="number"
                  min={0.01}
                  step="any"
                  aria-label="Program benefit value"
                  placeholder={
                    programBenefitType === "percent_off" ? "e.g. 5" : "e.g. 10"
                  }
                  value={programBenefitValue}
                  onChange={(event) => setProgramBenefitValue(event.target.value)}
                />
              </div>
            ) : null}

            <div>
              <span className="mb-1 block text-xs font-semibold text-[var(--sm-text-secondary)]">
                Sign-up URL
              </span>
              <Input
                aria-label="Program sign-up URL"
                placeholder="https://... (optional)"
                value={programSignupUrl}
                onChange={(event) => setProgramSignupUrl(event.target.value)}
              />
            </div>

            <div className="sm:col-span-2 lg:col-span-2">
              <span className="mb-1 block text-xs font-semibold text-[var(--sm-text-secondary)]">
                Description
              </span>
              <Input
                aria-label="Program description"
                placeholder="What does this program offer? (optional)"
                value={programDescription}
                onChange={(event) => setProgramDescription(event.target.value)}
              />
            </div>

            <div className="sm:col-span-2 lg:col-span-3">
              <span className="mb-1 block text-xs font-semibold text-[var(--sm-text-secondary)]">
                How to sign up (steps)
              </span>
              <Input.TextArea
                rows={3}
                aria-label="Program sign-up steps"
                placeholder="1. Visit the store's card page...\n2. Apply and link your account... (optional, supports Markdown)"
                value={programSignupSteps}
                onChange={(event) => setProgramSignupSteps(event.target.value)}
              />
            </div>

            <div className="flex items-end sm:col-span-2 lg:col-span-3">
              <Button type="primary" onClick={() => void createProgram()} className="w-full sm:w-auto">
                Create program
              </Button>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <Table<Record<string, unknown>>
            rowKey={(record) => readString(record, "pkey") ?? Math.random().toString()}
            loading={loading.programs}
            dataSource={programs}
            locale={{ emptyText: <Empty description="No programs yet." /> }}
            columns={[
              {
                title: "Program",
                render: (_, record) => {
                  const id = readString(record, "pkey");
                  const title = resolveEntityTitle(record, "Program");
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
                title: "Type",
                render: (_, record) => {
                  const type = readString(record, "type") ?? "";
                  return type ? (
                    <Tag color={type === "membership" ? "gold" : "blue"}>
                      {type.replace("_", " ")}
                    </Tag>
                  ) : null;
                },
              },
              {
                title: "Benefit",
                render: (_, record) => {
                  const normalized = normalizeProgramRecord(record);
                  const badge = normalized
                    ? formatProgramBenefitBadge(normalized)
                    : null;
                  return badge ? (
                    <Tag color="green">{badge}</Tag>
                  ) : (
                    <span className="text-xs text-[var(--sm-text-muted)]">
                      Info only
                    </span>
                  );
                },
              },
              {
                title: "Offered by",
                render: (_, record) => {
                  const entityId = readString(record, "entity_id");
                  const offeringName = readString(record, "offering_name");
                  if (!entityId || !offeringName) {
                    return <span className="text-[var(--sm-text-muted)]">Unknown</span>;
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
                title: "Active",
                render: (_, record) => {
                  const id = readString(record, "pkey") ?? "";
                  const active = record.active === true;
                  return (
                    <Switch
                      checked={active}
                      aria-label={`Active status for ${resolveEntityTitle(record, "program")}`}
                      onChange={(next) =>
                        void runProgramMutation(
                          `/program/${encodeURIComponent(id)}`,
                          "PUT",
                          next ? "Program activated." : "Program deactivated.",
                          { active: next },
                        )
                      }
                    />
                  );
                },
              },
              {
                title: "Actions",
                render: (_, record) => {
                  const id = readString(record, "pkey") ?? "";
                  return (
                    <Popconfirm
                      title="Delete this program?"
                      onConfirm={() =>
                        void runProgramMutation(
                          `/program/${encodeURIComponent(id)}`,
                          "DELETE",
                          "Program deleted.",
                        )
                      }
                    >
                      <Button size="small" danger>
                        Delete
                      </Button>
                    </Popconfirm>
                  );
                },
              },
            ]}
          />
        </div>
      </div>
    );
  }, [
    createProgram,
    loading.programs,
    programBenefitType,
    programBenefitValue,
    programBrands,
    programDescription,
    programEntityId,
    programEntityType,
    programName,
    programSignupSteps,
    programSignupUrl,
    programSites,
    programType,
    programs,
    runProgramMutation,
  ]);

  const renderCatalogSection = React.useCallback(
    (options: {
      heading: string;
      columnTitle: string;
      emptyText: string;
      detailPath: string;
      deletePath: (id: string) => string;
      deleteConfirmTitle: string;
      deleteSuccess: string;
      publishKind: "brand" | "site";
      fallbackTitle: string;
      records: Record<string, unknown>[];
    }) => (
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
            locale={{ emptyText: <Empty description={options.emptyText} /> }}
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
                title: "Status",
                render: (_, record) => renderPublishedTag(record),
              },
              {
                title: "Created",
                render: (_, record) => (
                  <span className="sm-numeral text-xs text-[var(--sm-text-muted)]">
                    {formatDate(record.created_at) ?? "N/A"}
                  </span>
                ),
              },
              {
                title: "Actions",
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
                        {published ? "Unpublish" : "Publish"}
                      </Button>
                      <Popconfirm
                        title={options.deleteConfirmTitle}
                        onConfirm={() =>
                          void runAdminAction(options.deletePath(id), options.deleteSuccess)
                        }
                      >
                        <Button size="small" danger>
                          {`Delete ${options.columnTitle.toLowerCase()}`}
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
    ),
    [loading.catalog, runAdminAction, toggleCatalogPublished],
  );

  const completeRequest = React.useCallback(
    async (requestId: string) => {
      try {
        await fetchBackendWithAuth("/admin/complete-request", {
          method: "POST",
          body: JSON.stringify({
            pkey: requestId,
            comment: requestComments[requestId] ?? "",
          }),
        });
        message.success("Request marked complete.");
        void loadRequests();
      } catch (error) {
        console.error(error);
        message.error("We couldn't update that request.");
      }
    },
    [loadRequests, message, requestComments],
  );

  const updateUserPermission = React.useCallback(
    async (userId: string, permissionId: string) => {
      try {
        await fetchBackendWithAuth(
          `/user/permission/${encodeURIComponent(userId)}/${encodeURIComponent(permissionId)}`,
          { method: "PUT" },
        );
        message.success("Permission updated.");
        void loadUsers();
      } catch (error) {
        console.error(error);
        message.error("We couldn't update that permission.");
      }
    },
    [loadUsers, message],
  );

  const updateUserStatus = React.useCallback(
    async (userId: string, active: boolean) => {
      try {
        await fetchBackendWithAuth(
          active
            ? `/user/activate/${encodeURIComponent(userId)}`
            : `/user/deactivate/${encodeURIComponent(userId)}`,
          { method: "POST" },
        );
        message.success("User status updated.");
        void loadUsers();
      } catch (error) {
        console.error(error);
        message.error("We couldn't update that user.");
      }
    },
    [loadUsers, message],
  );

  type AdminSectionDefinition = PanelNavItem & {
    sectionDescription: string;
    supportsRefresh?: boolean;
    children: React.ReactNode;
  };

  const adminSections: AdminSectionDefinition[] = [
    {
      key: "news",
      group: "Moderation Queue",
      label: "Reviewing News",
      accessibleLabel: "Reviewing News",
      icon: <ReadOutlined />,
      badge: news.length > 0 ? news.length : null,
      sectionDescription: "Approve or archive unpublished deal posts submitted by users and crawlers.",
      supportsRefresh: true,
      children: (
        <div className="overflow-x-auto">
          <Table<Record<string, unknown>>
            rowKey={(record) => readString(record, "pkey") ?? Math.random().toString()}
            loading={loading.news}
            dataSource={news}
            locale={{ emptyText: <Empty description="No unpublished news." /> }}
            columns={[
              {
                title: "News",
                render: (_, record) => {
                  const id = readString(record, "pkey") ?? "";
                  return (
                    <Link
                      href={`/news-detail/${encodeURIComponent(id)}`}
                      className="font-medium text-[var(--sm-text)] no-underline transition hover:text-[var(--sm-link)]"
                    >
                      {resolveEntityTitle(record, "Unpublished News")}
                    </Link>
                  );
                },
              },
              {
                title: "Created",
                render: (_, record) => renderTimestampCell(record.created_at),
              },
              {
                title: "Submitted by",
                render: (_, record) => (
                  <span className="text-sm text-[var(--sm-text-secondary)]">
                    {readAuthorName(record, "User_News_user_idToUser")}
                  </span>
                ),
              },
              {
                title: "Actions",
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
      group: "Moderation Queue",
      label: "Reviewing Items",
      accessibleLabel: "Reviewing Items",
      icon: <InboxOutlined />,
      badge: items.length > 0 ? items.length : null,
      sectionDescription: "Inspect newly submitted catalog items before publishing them live.",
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
                        {resolveEntityTitle(item, `Item ${index + 1}`)}
                      </Link>
                      <p className="sm-numeral mt-1.5 mb-0 text-xs text-[var(--sm-text-muted)]">
                        {formatDate(item.created_at) ?? "No timestamp"}
                      </p>
                      <p className="mt-1 mb-0 truncate text-xs text-[var(--sm-text-secondary)]">
                        {`Submitted by ${readAuthorName(item, "User_Item_user_idToUser")}`}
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
              <Empty description="No unpublished items." />
            </div>
          )}
        </div>
      ),
    },
    {
      key: "event",
      group: "Moderation Queue",
      label: "Events",
      accessibleLabel: "Events",
      icon: <CalendarOutlined />,
      badge: events.length > 0 ? events.length : null,
      sectionDescription: "Review community-submitted sales events and seasonal campaigns.",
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
                title: "Event",
                render: (_, record) => {
                  const id = readString(record, "pkey") ?? "";
                  return (
                    <Link
                      href={`/event-list/view/${encodeURIComponent(id)}`}
                      className="font-medium text-[var(--sm-text)] no-underline transition hover:text-[var(--sm-link)]"
                    >
                      {readString(record, "name") ?? "Event"}
                    </Link>
                  );
                },
              },
              {
                title: "User",
                render: (_, record) => {
                  const user = asRecord(record.User);
                  const userId = readString(user, "pkey");
                  const name = readString(user, "name") ?? "Unknown";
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
                title: "Start",
                render: (_, record) => renderTimestampCell(record.start_time),
              },
              {
                title: "Actions",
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
      group: "Moderation Queue",
      label: "Requests",
      accessibleLabel: "Requests",
      icon: <AuditOutlined />,
      badge: requests.length > 0 ? requests.length : null,
      sectionDescription: "Triage user catalog requests, add reviewer notes, and mark completed items.",
      supportsRefresh: true,
      children: (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--sm-radius-lg)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] p-3.5">
            <Select
              value={requestFilter}
              onChange={setRequestFilter}
              aria-label="Filter requests"
              options={[
                { value: "all", label: "All" },
                { value: "incomplete", label: "Incomplete" },
                { value: "complete", label: "Complete" },
              ]}
              style={{ width: 200 }}
            />
          </div>
          <div className="overflow-x-auto">
            <Table<AdminRequestRecord>
              rowKey="pkey"
              loading={loading.request}
              dataSource={requests}
              pagination={false}
              columns={[
                { title: "Type", dataIndex: "type", key: "type" },
                { title: "Title", dataIndex: "title", key: "title" },
                {
                  title: "User",
                  render: (_, record) => {
                    const user = asRecord(
                      record.User ??
                        (record as Record<string, unknown>)
                          .User_User_request_user_idToUser,
                    );
                    const userId = readString(user, "pkey");
                    const name = readString(user, "name") ?? readString(user, "email") ?? "Unknown";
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
                  title: "Status",
                  render: (_, record) => (
                    <Tag color={record.completed ? "green" : "orange"}>
                      {record.completed ? "Completed" : "In review"}
                    </Tag>
                  ),
                },
              ]}
              expandable={{
                expandedRowRender: (record) => (
                  <div className="space-y-3 rounded-[var(--sm-radius-md)] bg-[var(--sm-surface-subtle)] p-4">
                    <p className="m-0 text-sm leading-6 text-[var(--sm-text-secondary)]">
                      {record.description ?? "No request description."}
                    </p>
                    <Input.TextArea
                      rows={4}
                      value={requestComments[record.pkey] ?? ""}
                      disabled={record.completed}
                      onChange={(event) =>
                        setRequestComments((current) => ({
                          ...current,
                          [record.pkey]: event.target.value,
                        }))
                      }
                      placeholder="Reviewer comment"
                      aria-label="Reviewer comment"
                    />
                    <div className="flex justify-end">
                      <Button
                        type="primary"
                        disabled={record.completed}
                        onClick={() => void completeRequest(record.pkey)}
                      >
                        Mark as complete
                      </Button>
                    </div>
                  </div>
                ),
              }}
            />
          </div>
        </div>
      ),
    },
    {
      key: "entities",
      group: "Catalog & Operations",
      label: "Entities",
      accessibleLabel: "Entities",
      icon: <DatabaseOutlined />,
      badge: entityTotal > 0 ? entityTotal : null,
      sectionDescription: "Search across all catalog records, inspect audit history, and archive or delete entries.",
      supportsRefresh: true,
      children: renderEntitiesSection(),
    },
    {
      key: "programs",
      group: "Catalog & Operations",
      label: "Programs",
      accessibleLabel: "Programs",
      icon: <GiftOutlined />,
      badge: programs.length > 0 ? programs.length : null,
      sectionDescription: "Manage credit card, membership, and brand/site benefit programs.",
      supportsRefresh: true,
      children: renderProgramsSection(),
    },
    ...(isAdmin
      ? [
          {
            key: "catalog",
            group: "Catalog & Operations",
            label: "Brands & Sites",
            accessibleLabel: "Brands & Sites",
            icon: <ShopOutlined />,
            sectionDescription: "Publish, unpublish, or remove brand and retailer catalog profiles.",
            supportsRefresh: true,
            children: (
              <div className="space-y-6">
                {renderCatalogSection({
                  heading: "Brands",
                  columnTitle: "Brand",
                  emptyText: "No brands.",
                  detailPath: "/brand-detail",
                  deletePath: (id) => `/admin/delete-brand/${encodeURIComponent(id)}`,
                  deleteConfirmTitle:
                    "Delete this brand with all related items, families, and news?",
                  deleteSuccess: "Brand deleted.",
                  publishKind: "brand",
                  fallbackTitle: "Brand",
                  records: brands,
                })}
                {renderCatalogSection({
                  heading: "Sites",
                  columnTitle: "Site",
                  emptyText: "No sites.",
                  detailPath: "/site-detail",
                  deletePath: (id) => `/admin/delete-site/${encodeURIComponent(id)}`,
                  deleteConfirmTitle:
                    "Delete this site with all its news and categories?",
                  deleteSuccess: "Site deleted.",
                  publishKind: "site",
                  fallbackTitle: "Site",
                  records: sites,
                })}
              </div>
            ),
          } satisfies AdminSectionDefinition,
        ]
      : []),
    {
      key: "family",
      group: "Catalog & Operations",
      label: "Item families",
      accessibleLabel: "Item families",
      icon: <ApartmentOutlined />,
      sectionDescription: "Organize product lines and brand family hierarchies.",
      children: <TaxonomyManager kind="family" embedded />,
    },
    {
      key: "category",
      group: "Catalog & Operations",
      label: "Item categories",
      accessibleLabel: "Item categories",
      icon: <AppstoreOutlined />,
      sectionDescription: "Maintain item categories and store taxonomy mappings.",
      children: <TaxonomyManager kind="category" embedded />,
    },
    {
      key: "user",
      group: "Directory",
      label: "Users",
      accessibleLabel: "Users",
      icon: <TeamOutlined />,
      badge: users.length > 0 ? users.length : null,
      sectionDescription: isAdmin
        ? "Manage user permissions and account activation status."
        : "View user accounts and roles (read-only for moderators).",
      supportsRefresh: true,
      children: (
        <div className="overflow-x-auto">
          <Table<Record<string, unknown>>
            rowKey={(record) => readString(record, "pkey") ?? Math.random().toString()}
            loading={loading.user}
            dataSource={users}
            columns={[
              {
                title: "Name",
                render: (_, record) => (
                  <span className="font-medium text-[var(--sm-text)]">
                    {readString(record, "name") ?? "Unknown"}
                  </span>
                ),
              },
              {
                title: "Email",
                render: (_, record) => (
                  <span className="text-sm text-[var(--sm-text-secondary)]">
                    {readString(record, "email") ?? "Unknown"}
                  </span>
                ),
              },
              {
                title: "Last signed in",
                render: (_, record) => (
                  <span className="sm-numeral text-xs text-[var(--sm-text-muted)]">
                    {formatDate(record.last_signed_in_time) ?? "N/A"}
                  </span>
                ),
              },
              {
                title: "Permission",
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
                    currentPermissionName ?? "Unknown"
                  );
                },
              },
              {
                title: "Active",
                render: (_, record) => (
                  <Switch
                    checked={Boolean(record.active)}
                    disabled={!isAdmin}
                    aria-label={`Active status for ${readString(record, "name") ?? readString(record, "email") ?? "user"}`}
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
            Include archived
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
          Refresh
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
        Sign in with an admin or moderator account to access this page.{" "}
        <Link href="/login" className="font-semibold text-[var(--sm-link)] underline">
          Open login
        </Link>
      </p>
    </div>
  ) : auth.loading ? (
    <PanelLoadingSkeleton message="Loading moderation tools…" rows={5} />
  ) : !canModerate ? (
    <div className="sm-card flex flex-col items-center gap-3 px-6 py-12 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-full border border-rose-500/30 bg-rose-500/10 text-lg text-[var(--sm-accent-coral)]">
        <LockOutlined aria-hidden="true" />
      </span>
      <p className="m-0 max-w-md text-sm leading-7 text-[var(--sm-text-secondary)]">
        Your current account does not have moderator access for the admin console.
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
              Quick create
            </p>
            <p className="m-0 text-xs text-[var(--sm-text-secondary)]">
              Add new catalog records directly
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <AppButtonLink href="/entity-create/item">Create item</AppButtonLink>
          <AppButtonLink href="/entity-create/brand">Create brand</AppButtonLink>
          <AppButtonLink href="/entity-create/site">Create site</AppButtonLink>
          <AppButtonLink href="/entity-create/event">Create event</AppButtonLink>
          <AppButtonLink href="/entity-create/news" type="primary">
            Create news
          </AppButtonLink>
        </div>
      </div>

      <PanelWorkspaceShell
        navLabel="Admin sections"
        items={adminSections}
        activeKey={activeSection.key}
        onSelect={setActiveTab}
        sidebarHeader={
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-[var(--sm-text-muted)]">
              <SafetyCertificateOutlined aria-hidden="true" className="text-[var(--sm-link)]" />
              Console
            </span>
            <Tag color={isAdmin ? "cyan" : "blue"} className="!m-0">
              {isAdmin ? "Admin" : "Moderator"}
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
        eyebrow="Admin Panel"
        title="Moderation and catalog operations"
        description="Review pending submissions, triage community requests, and manage catalog entities, programs, and user permissions."
      />
      {content}
    </section>
  );
}
