"use client";

import Link from "next/link";
import {
  Button,
  Checkbox,
  Empty,
  Input,
  Modal,
  Popconfirm,
  Select,
  Switch,
  Table,
  Tabs,
  Tag,
  message,
} from "antd";
import React from "react";

import { useAuth } from "@/components/providers/auth-provider";
import { EntityImage, EntityImagePlaceholder } from "@/components/page/shared/entity-image";
import { PageIntro } from "@/components/page/shared/page-intro";
import { TaxonomyManager } from "@/components/page/taxonomy/taxonomy-manager";
import { fetchBackendWithAuth, unwrapBackendData } from "@/lib/auth-backend-client";
import { canModerateEntities, getPermissionType } from "@/lib/entity-management";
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

function asRecord(value: unknown) {
  return typeof value === "object" && value ? (value as Record<string, unknown>) : null;
}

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

const ENTITY_PAGE_SIZE = 10;

export function AdminPageClient({ initialTab }: AdminPageClientProps) {
  const auth = useAuth();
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
  }, [isAdmin]);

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
  }, [includeArchived, setTabLoading]);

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
  }, [includeArchived, setTabLoading]);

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
  }, [setTabLoading]);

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
  }, [requestFilter, setTabLoading]);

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
  }, [setTabLoading]);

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
  }, [isAdmin, setTabLoading]);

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
  }, []);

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
  }, [setTabLoading]);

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
    [loadPrograms],
  );

  const createProgram = React.useCallback(async () => {
    const name = programName.trim();
    if (!name || !programEntityId) {
      message.error("Program name and offering are required.");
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
          ...(programDescription.trim()
            ? { description: programDescription.trim() }
            : {}),
        }),
      });
      message.success("Program created.");
      setProgramName("");
      setProgramEntityId(undefined);
      setProgramDescription("");
      void loadPrograms();
    } catch (error) {
      console.error(error);
      message.error("We couldn't create the program.");
    }
  }, [
    loadPrograms,
    programDescription,
    programEntityId,
    programEntityType,
    programName,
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
    [reloadCurrentTab],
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
    [loadBrandsAndSites],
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
        <div className="flex flex-wrap gap-3">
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
                    className="font-medium text-slate-900"
                  >
                    {title}
                  </Link>
                ) : (
                  <span className="font-medium text-slate-900">{title}</span>
                );
              },
            },
            {
              title: "Status",
              render: (_, record) => renderPublishedTag(record),
            },
            {
              title: "Created",
              render: (_, record) => formatDate(record.created_at) ?? "N/A",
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

        <Modal
          open={Boolean(entityHistoryTitle)}
          title={entityHistoryTitle ?? "History"}
          footer={null}
          onCancel={() => setEntityHistoryTitle(null)}
        >
          {entityHistoryLoading ? (
            <div className="py-6 text-center text-sm text-slate-500">Loading history…</div>
          ) : entityHistory.length === 0 ? (
            <div className="py-6 text-center text-sm text-slate-500">No history recorded yet.</div>
          ) : (
            <ul className="m-0 max-h-96 list-none space-y-3 overflow-y-auto p-0">
              {entityHistory.map((entry, index) => (
                <li
                  key={readString(entry, "pkey") ?? String(index)}
                  className="rounded-[0.75rem] border border-[#e4f4f4] bg-[#fbffff] px-3 py-2 text-sm"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold uppercase tracking-[0.08em] text-[#007c83]">
                      {readString(entry, "action") ?? "action"}
                    </span>
                    <span className="text-xs text-slate-500">
                      {formatDate(entry.timestamp) ?? "N/A"}
                    </span>
                  </div>
                  <div className="mt-1 text-slate-600">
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
      <div className="space-y-4">
        <div className="flex flex-wrap items-end gap-3 rounded-[1rem] border border-[#d9eeee] bg-[#f8ffff] p-4">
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
            className="!w-36"
          />
          <Select
            aria-label="Program offering"
            value={programEntityId}
            onChange={(value: string) => setProgramEntityId(value)}
            options={entityOptions}
            className="!w-48"
          />
          <Input
            aria-label="Program name"
            placeholder="Program name"
            value={programName}
            onChange={(event) => setProgramName(event.target.value)}
            className="!w-52"
          />
          <Select
            aria-label="Program type"
            value={programType}
            onChange={(value: string) => setProgramType(value)}
            options={[
              { value: "credit_card", label: "Credit card" },
              { value: "membership", label: "Membership" },
              { value: "other", label: "Other" },
            ]}
            className="!w-40"
          />
          <Input
            aria-label="Program description"
            placeholder="Description (optional)"
            value={programDescription}
            onChange={(event) => setProgramDescription(event.target.value)}
            className="!w-56"
          />
          <Button type="primary" onClick={() => void createProgram()}>
            Create program
          </Button>
        </div>

        <Table<Record<string, unknown>>
          rowKey={(record) => readString(record, "pkey") ?? Math.random().toString()}
          loading={loading.programs}
          dataSource={programs}
          locale={{ emptyText: <Empty description="No programs yet." /> }}
          columns={[
            {
              title: "Program",
              render: (_, record) => (
                <span className="font-medium text-slate-900">
                  {resolveEntityTitle(record, "Program")}
                </span>
              ),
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
              title: "Offered by",
              render: (_, record) => {
                const entityId = readString(record, "entity_id");
                const offeringName = readString(record, "offering_name");
                if (!entityId || !offeringName) {
                  return <span className="text-slate-500">Unknown</span>;
                }
                const base =
                  readString(record, "entity_type") === "b"
                    ? "/brand-detail"
                    : "/site-detail";
                return (
                  <Link
                    href={`${base}/${encodeURIComponent(entityId)}`}
                    className="font-medium text-slate-900"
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
    );
  }, [
    createProgram,
    loading.programs,
    programBrands,
    programDescription,
    programEntityId,
    programEntityType,
    programName,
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
      <div>
        <h3 className="mb-3 text-sm font-semibold uppercase tracking-[0.14em] text-slate-500">
          {options.heading}
        </h3>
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
                    className="font-medium text-slate-900"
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
              render: (_, record) => formatDate(record.created_at) ?? "N/A",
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
    [loadRequests, requestComments],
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
    [loadUsers],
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
    [loadUsers],
  );

  const content = !auth.profile && !auth.loading ? (
    <div className="rounded-[1.5rem] border border-dashed border-[#b8dddd] bg-[#f6fbfb] px-6 py-10 text-sm leading-7 text-slate-600">
      Sign in with an admin or moderator account to access this page.
      {" "}
      <Link href="/login" className="font-medium text-[#007c83] underline">
        Open login
      </Link>
    </div>
  ) : auth.loading ? (
    <div className="rounded-[1.5rem] border border-[#d9eeee] bg-white px-6 py-10 text-sm text-slate-600 shadow-[0_20px_50px_rgba(15,23,42,0.07)]">
      Loading moderation tools…
    </div>
  ) : !canModerate ? (
    <div className="rounded-[1.5rem] border border-dashed border-[#b8dddd] bg-[#f6fbfb] px-6 py-10 text-sm leading-7 text-slate-600">
      Your current account does not have moderator access for the admin console.
    </div>
  ) : (
    <div className="rounded-[1.5rem] border border-[#d9eeee] bg-white p-6 shadow-[0_20px_50px_rgba(15,23,42,0.07)]">
      <div className="mb-6 flex flex-wrap gap-3 rounded-[1.25rem] border border-[#d9eeee] bg-[#f8ffff] p-4">
        <Link href="/entity-create/item">
          <Button>Create item</Button>
        </Link>
        <Link href="/entity-create/brand">
          <Button>Create brand</Button>
        </Link>
        <Link href="/entity-create/site">
          <Button>Create site</Button>
        </Link>
        <Link href="/entity-create/event">
          <Button>Create event</Button>
        </Link>
        <Link href="/entity-create">
          <Button type="primary">Create news</Button>
        </Link>
      </div>

      <Tabs
        activeKey={activeTab}
        onChange={setActiveTab}
        tabBarExtraContent={
          activeTab === "news" || activeTab === "item" ? (
            <Checkbox
              checked={includeArchived}
              onChange={(event) => setIncludeArchived(event.target.checked)}
            >
              Include archived
            </Checkbox>
          ) : null
        }
        items={[
          {
            key: "programs",
            label: "Programs",
            children: renderProgramsSection(),
          },
          {
            key: "entities",
            label: "Entities",
            children: renderEntitiesSection(),
          },
          {
            key: "news",
            label: "Reviewing News",
            children: (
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
                        <Link href={`/news-detail/${encodeURIComponent(id)}`} className="font-medium text-slate-900">
                          {resolveEntityTitle(record, "Unpublished News")}
                        </Link>
                      );
                    },
                  },
                  {
                    title: "Created",
                    render: (_, record) => formatDate(record.created_at) ?? "N/A",
                  },
                  {
                    title: "Submitted by",
                    render: (_, record) =>
                      readAuthorName(record, "User_News_user_idToUser"),
                  },
                  {
                    title: "Actions",
                    render: (_, record) => {
                      const id = readString(record, "pkey") ?? "";
                      return (
                        <div className="flex gap-2">
                          <Button size="small" type="primary" onClick={() => void runAdminAction(`/admin/publish-news/${encodeURIComponent(id)}`, "News published.")}>
                            Publish
                          </Button>
                          <Button size="small" danger onClick={() => void runAdminAction(`/admin/archive-news/${encodeURIComponent(id)}`, "News archived.")}>
                            Archive
                          </Button>
                        </div>
                      );
                    },
                  },
                ]}
              />
            ),
          },
          {
            key: "item",
            label: "Reviewing Items",
            children: (
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {items.length > 0 ? (
                  items.map((item, index) => {
                    const id = resolveEntityId(item, `item-${index + 1}`);
                    const image = resolveEntityImage(item);
                    return (
                      <div key={id} className="rounded-[1.25rem] border border-slate-100 bg-[linear-gradient(180deg,#ffffff,#fbffff)] p-4">
                        <div className="flex gap-4">
                          <div className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-2xl bg-[#eef7f7]">
                            <EntityImage
                              src={image}
                              alt=""
                              width={80}
                              height={80}
                              className="h-full w-full object-cover"
                              unoptimized
                              fallback={
                                <EntityImagePlaceholder className="text-xs uppercase tracking-[0.18em] text-slate-400" />
                              }
                            />
                          </div>
                          <div className="min-w-0">
                            <Link href={`/item-detail/${encodeURIComponent(id)}`} className="text-base font-semibold text-slate-900">
                              {resolveEntityTitle(item, `Item ${index + 1}`)}
                            </Link>
                            <p className="mt-2 text-sm text-slate-500">
                              {formatDate(item.created_at) ?? "No timestamp"}
                            </p>
                            <p className="mt-1 text-xs text-slate-500">
                              {`Submitted by ${readAuthorName(item, "User_Item_user_idToUser")}`}
                            </p>
                          </div>
                        </div>
                        <div className="mt-4 flex gap-2">
                          <Button size="small" type="primary" onClick={() => void runAdminAction(`/admin/publish-item/${encodeURIComponent(id)}`, "Item published.")}>
                            Publish
                          </Button>
                          <Button size="small" danger onClick={() => void runAdminAction(`/admin/archive-item/${encodeURIComponent(id)}`, "Item archived.")}>
                            Archive
                          </Button>
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <Empty className="col-span-full" description="No unpublished items." />
                )}
              </div>
            ),
          },
          {
            key: "request",
            label: "Requests",
            children: (
              <div className="space-y-4">
                <Select
                  value={requestFilter}
                  onChange={setRequestFilter}
                  options={[
                    { value: "all", label: "All" },
                    { value: "incomplete", label: "Incomplete" },
                    { value: "complete", label: "Complete" },
                  ]}
                  style={{ width: 200 }}
                />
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
                        return userId ? <Link href={`/user/${encodeURIComponent(userId)}`}>{name}</Link> : name;
                      },
                    },
                    {
                      title: "Status",
                      render: (_, record) => (record.completed ? "Completed" : "In review"),
                    },
                  ]}
                  expandable={{
                    expandedRowRender: (record) => (
                      <div className="space-y-4">
                        <p className="m-0 text-sm leading-7 text-slate-600">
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
                        />
                        <Button disabled={record.completed} onClick={() => void completeRequest(record.pkey)}>
                          Mark as complete
                        </Button>
                      </div>
                    ),
                  }}
                />
              </div>
            ),
          },
          {
            key: "event",
            label: "Events",
            children: (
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
                        <Link href={`/event-list/view/${encodeURIComponent(id)}`}>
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
                      return userId ? <Link href={`/user/${encodeURIComponent(userId)}`}>{name}</Link> : name;
                    },
                  },
                  {
                    title: "Start",
                    render: (_, record) => formatDate(record.start_time) ?? "N/A",
                  },
                  {
                    title: "Actions",
                    render: (_, record) => {
                      const id = readString(record, "pkey") ?? "";
                      return (
                        <div className="flex gap-2">
                          <Button size="small" type="primary" onClick={() => void runAdminAction(`/admin/publish-event/${encodeURIComponent(id)}`, "Event published.")}>
                            Publish
                          </Button>
                          <Button size="small" danger onClick={() => void runAdminAction(`/admin/archive-event/${encodeURIComponent(id)}`, "Event archived.")}>
                            Archive
                          </Button>
                        </div>
                      );
                    },
                  },
                ]}
              />
            ),
          },
          {
            key: "user",
            label: "Users",
            children: (
              <Table<Record<string, unknown>>
                rowKey={(record) => readString(record, "pkey") ?? Math.random().toString()}
                loading={loading.user}
                dataSource={users}
                columns={[
                  { title: "Name", render: (_, record) => readString(record, "name") ?? "Unknown" },
                  { title: "Email", render: (_, record) => readString(record, "email") ?? "Unknown" },
                  { title: "Last signed in", render: (_, record) => formatDate(record.last_signed_in_time) ?? "N/A" },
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
            ),
          },
          {
            key: "family",
            label: "Item families",
            children: <TaxonomyManager kind="family" embedded />,
          },
          {
            key: "category",
            label: "Item categories",
            children: <TaxonomyManager kind="category" embedded />,
          },
          ...(isAdmin
            ? [
                {
                  key: "catalog",
                  label: "Brands & Sites",
                  children: (
                    <div className="space-y-8">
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
                },
              ]
            : []),
        ]}
      />
    </div>
  );

  return (
    <section className="space-y-8">
      <PageIntro
        eyebrow="Admin"
        title="Moderation and publishing"
        description="This route now restores the old admin console with real unpublished news, items, event moderation, request review, and user management data."
      />
      {content}
    </section>
  );
}
