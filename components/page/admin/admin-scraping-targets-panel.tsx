"use client";

import Link from "next/link";
import React from "react";
import {
  Alert,
  App as AntdApp,
  Button,
  Input,
  Modal,
  Popconfirm,
  Select,
  Switch,
  Table,
  Tag,
  Tooltip,
} from "antd";
import type { ColumnsType } from "antd/es/table";
import { PlusOutlined } from "@ant-design/icons";

import { AppEmpty } from "@/components/page/shared/app-empty";
import {
  EntityImage,
  EntityImagePlaceholder,
} from "@/components/page/shared/entity-image";
import { useLocaleOrDefault } from "@/components/providers/locale-provider";
import { formatMessage } from "@/i18n/format";
import { getAdminMessages } from "@/i18n/get-admin-messages";
import { getEntityDetailMessages } from "@/i18n/get-entity-detail-messages";
import { getIntlLocale } from "@/i18n/locale";
import {
  fetchBackendWithAuth,
  unwrapBackendData,
} from "@/lib/auth-backend-client";
import { asRecord } from "@/lib/entity-management";
import {
  DEFAULT_SUPPORTED_SCRAPE_SITES,
  formatAvailableScrapeSites,
  matchSupportedScrapeSite,
  type ItemScrapeTargetRecord,
  type ScrapeOverviewSort,
  type ScrapeOverviewStatusFilter,
  type ScrapeTargetOverviewItem,
  type ScrapeTargetOverviewPayload,
  type SupportedScrapeSite,
} from "@/lib/scrape-targets";
import { toSafeHttpUrl } from "@/lib/utils";

type AdminScrapingTargetsPanelProps = {
  refreshNonce?: number;
  onCountChange?: (count: number) => void;
};

type ItemLookupOption = {
  value: string;
  label: string;
};

function formatDateTime(
  value: string | null | undefined,
  locale: string,
): string {
  if (!value) {
    return "—";
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "—";
  }
  return new Intl.DateTimeFormat(locale, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function formatMoney(value: number | string | null | undefined): string {
  if (value === null || value === undefined || value === "") {
    return "—";
  }
  const numeric = Number(value);
  return Number.isFinite(numeric) ? `$${numeric.toFixed(2)}` : "—";
}

function statusTagColor(status: string | null | undefined): string {
  switch (status) {
    case "success":
      return "green";
    case "unchanged":
      return "blue";
    case "skipped":
      return "gold";
    case "blocked":
      return "volcano";
    case "failed":
      return "red";
    default:
      return "default";
  }
}

function toItemLookupOption(record: unknown): ItemLookupOption | null {
  const row = asRecord(record);
  const pkey =
    typeof row?.pkey === "string" && row.pkey.trim() ? row.pkey.trim() : null;
  if (!pkey) {
    return null;
  }
  const name =
    typeof row?.name === "string" && row.name.trim() ? row.name.trim() : pkey;
  const brand = asRecord(row?.Brand);
  const brandName =
    typeof brand?.name === "string" && brand.name.trim()
      ? brand.name.trim()
      : null;

  return {
    value: pkey,
    label: brandName ? `${name} (${brandName})` : name,
  };
}

export function AdminScrapingTargetsPanel({
  refreshNonce = 0,
  onCountChange,
}: AdminScrapingTargetsPanelProps) {
  const { message } = AntdApp.useApp();
  const locale = useLocaleOrDefault();
  const intlLocale = getIntlLocale(locale);
  const adminCopy = getAdminMessages(locale).adminPanel;
  const tabCopy = adminCopy.scrapingTab;
  const scrapingCopy = getEntityDetailMessages(locale).itemDetail.scraping;

  const statusLabels: Record<string, string> = {
    pending: scrapingCopy.statusPending,
    success: scrapingCopy.statusSuccess,
    unchanged: scrapingCopy.statusUnchanged,
    skipped: scrapingCopy.statusSkipped,
    blocked: scrapingCopy.statusBlocked,
    failed: scrapingCopy.statusFailed,
  };

  const [payload, setPayload] =
    React.useState<ScrapeTargetOverviewPayload | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState<string | null>(null);
  const [searchInput, setSearchInput] = React.useState("");
  const [debouncedQuery, setDebouncedQuery] = React.useState("");
  const [statusFilter, setStatusFilter] =
    React.useState<ScrapeOverviewStatusFilter>("all");
  const [sortBy, setSortBy] =
    React.useState<ScrapeOverviewSort>("recent_added");
  const [localReloadNonce, setLocalReloadNonce] = React.useState(0);
  const [expandedRowKeys, setExpandedRowKeys] = React.useState<React.Key[]>([]);

  // Add modal state
  const [addModalOpen, setAddModalOpen] = React.useState(false);
  const [addLockedItem, setAddLockedItem] =
    React.useState<ItemLookupOption | null>(null);
  const [selectedItemId, setSelectedItemId] = React.useState<
    string | undefined
  >(undefined);
  const [itemSearchOptions, setItemSearchOptions] = React.useState<
    ItemLookupOption[]
  >([]);
  const [itemSearchLoading, setItemSearchLoading] = React.useState(false);
  const [newUrl, setNewUrl] = React.useState("");
  const [newEnabled, setNewEnabled] = React.useState(true);
  const [adding, setAdding] = React.useState(false);
  const itemSearchTimerRef = React.useRef<number | null>(null);

  // Edit / toggle / delete state
  const [togglingId, setTogglingId] = React.useState<string | null>(null);
  const [deletingId, setDeletingId] = React.useState<string | null>(null);
  const [editingTarget, setEditingTarget] =
    React.useState<ItemScrapeTargetRecord | null>(null);
  const [editUrl, setEditUrl] = React.useState("");
  const [editEnabled, setEditEnabled] = React.useState(true);
  const [savingEdit, setSavingEdit] = React.useState(false);

  const supportedSites: SupportedScrapeSite[] =
    payload?.supported_sites?.length
      ? payload.supported_sites
      : DEFAULT_SUPPORTED_SCRAPE_SITES;
  const availableSitesLabel = formatAvailableScrapeSites(supportedSites);

  React.useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(searchInput.trim());
    }, 250);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  React.useEffect(() => {
    return () => {
      if (itemSearchTimerRef.current) {
        window.clearTimeout(itemSearchTimerRef.current);
      }
    };
  }, []);

  React.useEffect(() => {
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      try {
        const params = new URLSearchParams();
        if (debouncedQuery) {
          params.set("q", debouncedQuery);
        }
        if (statusFilter !== "all") {
          params.set("status", statusFilter);
        }
        if (sortBy !== "recent_added") {
          params.set("sort", sortBy);
        }
        const queryString = params.toString();
        const path = queryString
          ? `/scrape-target/overview?${queryString}`
          : "/scrape-target/overview";
        const response = await fetchBackendWithAuth<{
          data?: ScrapeTargetOverviewPayload;
        }>(path);
        const data = unwrapBackendData(response) ?? null;
        if (!cancelled) {
          setPayload(data);
          setLoadError(null);
          onCountChange?.(data?.summary?.total_items ?? 0);
        }
      } catch (error) {
        if (!cancelled) {
          console.error(error);
          setLoadError(
            error instanceof Error ? error.message : tabCopy.loadError,
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    void load();
    return () => {
      cancelled = true;
    };
  }, [
    debouncedQuery,
    localReloadNonce,
    onCountChange,
    refreshNonce,
    sortBy,
    statusFilter,
    tabCopy.loadError,
  ]);

  const reloadOverview = () => {
    setLocalReloadNonce((current) => current + 1);
  };

  const openGlobalAddModal = () => {
    setAddLockedItem(null);
    setSelectedItemId(undefined);
    setItemSearchOptions([]);
    setNewUrl("");
    setNewEnabled(true);
    setAddModalOpen(true);
  };

  const openAddModalForItem = (record: ScrapeTargetOverviewItem) => {
    const option: ItemLookupOption = {
      value: record.item_id,
      label: record.item.brand_name
        ? `${record.item.name} (${record.item.brand_name})`
        : record.item.name,
    };
    setAddLockedItem(option);
    setSelectedItemId(option.value);
    setItemSearchOptions([option]);
    setNewUrl("");
    setNewEnabled(true);
    setAddModalOpen(true);
  };

  const runItemSearch = async (keyword: string) => {
    const trimmed = keyword.trim();
    if (trimmed.length < 2) {
      setItemSearchOptions((current) => {
        if (!selectedItemId) {
          return [];
        }
        return current.filter((option) => option.value === selectedItemId);
      });
      setItemSearchLoading(false);
      return;
    }

    setItemSearchLoading(true);
    try {
      const response = await fetchBackendWithAuth<{ data?: unknown[] }>(
        "/search/item",
        {
          method: "POST",
          body: JSON.stringify({
            name: trimmed,
            offset: 0,
            num: 15,
            getTotalCount: false,
          }),
        },
      );
      const rawItems = unwrapBackendData(response) ?? [];
      const nextOptions = rawItems
        .map(toItemLookupOption)
        .filter((option): option is ItemLookupOption => Boolean(option));
      setItemSearchOptions((current) => {
        const selectedOption = selectedItemId
          ? (nextOptions.find((option) => option.value === selectedItemId) ??
            current.find((option) => option.value === selectedItemId))
          : null;
        return selectedOption
          ? [
              selectedOption,
              ...nextOptions.filter(
                (option) => option.value !== selectedOption.value,
              ),
            ]
          : nextOptions;
      });
    } catch (error) {
      console.error(error);
      message.error(tabCopy.itemSearchError);
    } finally {
      setItemSearchLoading(false);
    }
  };

  const scheduleItemSearch = (keyword: string) => {
    if (itemSearchTimerRef.current) {
      window.clearTimeout(itemSearchTimerRef.current);
    }
    itemSearchTimerRef.current = window.setTimeout(() => {
      void runItemSearch(keyword);
    }, 250);
  };

  const targetItemId = addLockedItem?.value ?? selectedItemId;
  const matchedNewSite = matchSupportedScrapeSite(newUrl, supportedSites);
  const canSubmitAdd = Boolean(targetItemId && newUrl.trim() && matchedNewSite);
  const addDisabledTooltip =
    !newUrl.trim() || matchedNewSite
      ? undefined
      : formatMessage(scrapingCopy.unsupportedSiteTooltip, {
          sites: availableSitesLabel,
        });

  const matchedEditSite = matchSupportedScrapeSite(editUrl, supportedSites);
  const canSubmitEdit = Boolean(editUrl.trim() && matchedEditSite);
  const editDisabledTooltip =
    !editUrl.trim() || matchedEditSite
      ? undefined
      : formatMessage(scrapingCopy.unsupportedSiteTooltip, {
          sites: availableSitesLabel,
        });

  const handleAddTarget = async () => {
    if (!canSubmitAdd || !targetItemId) {
      return;
    }
    setAdding(true);
    try {
      await fetchBackendWithAuth(
        `/scrape-target/item/${encodeURIComponent(targetItemId)}`,
        {
          method: "POST",
          body: JSON.stringify({
            url: newUrl.trim(),
            enabled: newEnabled,
          }),
        },
      );
      message.success(scrapingCopy.addedSuccess);
      setAddModalOpen(false);
      setExpandedRowKeys((current) =>
        current.includes(targetItemId) ? current : [...current, targetItemId],
      );
      reloadOverview();
    } catch (error) {
      message.error(
        error instanceof Error ? error.message : scrapingCopy.addError,
      );
    } finally {
      setAdding(false);
    }
  };

  const handleToggleEnabled = async (
    record: ItemScrapeTargetRecord,
    nextEnabled: boolean,
  ) => {
    setTogglingId(record.pkey);
    try {
      await fetchBackendWithAuth(
        `/scrape-target/${encodeURIComponent(record.pkey)}`,
        {
          method: "PUT",
          body: JSON.stringify({ enabled: nextEnabled }),
        },
      );
      message.success(
        nextEnabled ? scrapingCopy.enabledSuccess : scrapingCopy.disabledSuccess,
      );
      reloadOverview();
    } catch (error) {
      message.error(
        error instanceof Error ? error.message : scrapingCopy.toggleError,
      );
    } finally {
      setTogglingId(null);
    }
  };

  const handleSaveEdit = async () => {
    if (!editingTarget || !canSubmitEdit) {
      return;
    }
    setSavingEdit(true);
    try {
      await fetchBackendWithAuth(
        `/scrape-target/${encodeURIComponent(editingTarget.pkey)}`,
        {
          method: "PUT",
          body: JSON.stringify({
            url: editUrl.trim(),
            enabled: editEnabled,
          }),
        },
      );
      setEditingTarget(null);
      message.success(scrapingCopy.updatedSuccess);
      reloadOverview();
    } catch (error) {
      message.error(
        error instanceof Error ? error.message : scrapingCopy.updateError,
      );
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDelete = async (targetId: string) => {
    setDeletingId(targetId);
    try {
      await fetchBackendWithAuth(
        `/scrape-target/${encodeURIComponent(targetId)}`,
        {
          method: "DELETE",
        },
      );
      message.success(scrapingCopy.removedSuccess);
      reloadOverview();
    } catch (error) {
      message.error(
        error instanceof Error ? error.message : scrapingCopy.removeError,
      );
    } finally {
      setDeletingId(null);
    }
  };

  const summary = payload?.summary ?? {
    total_items: 0,
    total_targets: 0,
    enabled_targets: 0,
    disabled_targets: 0,
    failing_targets: 0,
  };
  const items = payload?.items ?? [];

  const targetColumns: ColumnsType<ItemScrapeTargetRecord> = [
    {
      title: scrapingCopy.siteAndUrlCol,
      key: "url",
      render: (_, record) => {
        const safeUrl = toSafeHttpUrl(record.url);
        return (
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-medium text-[var(--sm-text)]">
                {record.Site?.name ?? scrapingCopy.storeFallback}
              </span>
              <Tag className="!m-0 text-xs">{record.source}</Tag>
            </div>
            {safeUrl ? (
              <a
                href={safeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="block max-w-md truncate text-xs text-[var(--sm-link)] hover:underline"
                title={record.url}
              >
                {record.url}
              </a>
            ) : (
              <span className="block max-w-md truncate text-xs text-[var(--sm-text-secondary)]">
                {record.url}
              </span>
            )}
          </div>
        );
      },
    },
    {
      title: scrapingCopy.enabledCol,
      dataIndex: "enabled",
      key: "enabled",
      width: 120,
      render: (enabled: boolean, record) => (
        <Switch
          checked={enabled}
          checkedChildren={scrapingCopy.enabledLabel}
          unCheckedChildren={scrapingCopy.disabledLabel}
          loading={togglingId === record.pkey}
          aria-label={`${scrapingCopy.enabledCol}: ${record.url}`}
          onChange={(checked) => void handleToggleEnabled(record, checked)}
        />
      ),
    },
    {
      title: scrapingCopy.statusCol,
      dataIndex: "last_status",
      key: "last_status",
      width: 110,
      render: (status: string | null, record) => {
        const statusKey = status ?? "pending";
        const tag = (
          <Tag color={statusTagColor(status)}>
            {statusLabels[statusKey] ?? statusKey}
          </Tag>
        );
        return record.last_error_message ? (
          <Tooltip title={record.last_error_message}>{tag}</Tooltip>
        ) : (
          tag
        );
      },
    },
    {
      title: scrapingCopy.lastRunCol,
      dataIndex: "last_scraped_at",
      key: "last_scraped_at",
      width: 155,
      render: (value: string | null) => (
        <span className="sm-numeral text-xs text-[var(--sm-text-secondary)]">
          {formatDateTime(value, intlLocale)}
        </span>
      ),
    },
    {
      title: scrapingCopy.lastScrapedNewsCol,
      key: "last_news",
      render: (_, record) =>
        record.News ? (
          <div className="min-w-0 space-y-0.5">
            <Link
              href={`/news-detail/${encodeURIComponent(record.News.pkey)}`}
              className="block max-w-xs truncate text-xs font-medium text-[var(--sm-link)] hover:underline"
              title={record.News.title}
            >
              {record.News.title}
            </Link>
            <span className="sm-numeral text-xs text-[var(--sm-text-secondary)]">
              {formatMoney(record.News.price ?? record.last_price)}
            </span>
          </div>
        ) : record.last_price !== null && record.last_price !== undefined ? (
          <span className="sm-numeral text-xs text-[var(--sm-text-secondary)]">
            {formatMoney(record.last_price)}
          </span>
        ) : (
          <span className="text-xs text-[var(--sm-text-secondary)]">—</span>
        ),
    },
    {
      title: scrapingCopy.actionsCol,
      key: "actions",
      width: 145,
      render: (_, record) => (
        <div className="flex items-center gap-2">
          <Button
            size="small"
            onClick={() => {
              setEditingTarget(record);
              setEditUrl(record.url);
              setEditEnabled(record.enabled);
            }}
          >
            {scrapingCopy.editButton}
          </Button>
          <Popconfirm
            title={scrapingCopy.removeConfirmTitle}
            okText={scrapingCopy.removeButton}
            cancelText={scrapingCopy.cancelButton}
            onConfirm={() => void handleDelete(record.pkey)}
          >
            <Button size="small" danger loading={deletingId === record.pkey}>
              {scrapingCopy.removeButton}
            </Button>
          </Popconfirm>
        </div>
      ),
    },
  ];

  const itemColumns: ColumnsType<ScrapeTargetOverviewItem> = [
    {
      title: tabCopy.itemCol,
      key: "item",
      render: (_, record) => (
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-[var(--sm-radius-sm)] border border-[var(--sm-border)] bg-[var(--sm-surface)]">
            <EntityImage
              src={record.item.image}
              alt=""
              width={40}
              height={40}
              unoptimized
              className="h-full w-full object-cover"
              fallback={
                <EntityImagePlaceholder className="text-[9px] font-semibold uppercase text-[var(--sm-text-muted)]" />
              }
            />
          </div>
          <div className="min-w-0">
            <Link
              href={`/item-detail/${encodeURIComponent(record.item_id)}`}
              className="block truncate font-semibold text-[var(--sm-text)] no-underline transition hover:text-[var(--sm-link)] hover:underline"
            >
              {record.item.name}
            </Link>
            <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
              {record.item.brand_name ? (
                <span className="text-xs text-[var(--sm-text-muted)]">
                  {record.item.brand_name}
                </span>
              ) : null}
              {record.item.disable_scraping ? (
                <Tag color="orange" className="!m-0 text-[11px]">
                  {tabCopy.scrapingDisabledTag}
                </Tag>
              ) : null}
            </div>
          </div>
        </div>
      ),
    },
    {
      title: tabCopy.targetsCol,
      key: "targets",
      width: 210,
      render: (_, record) => (
        <div className="flex flex-wrap items-center gap-1.5">
          <Tag color="blue" className="!m-0">
            {record.target_count === 1
              ? formatMessage(tabCopy.targetSummarySingular, {
                  enabled: record.enabled_count,
                })
              : formatMessage(tabCopy.targetSummary, {
                  total: record.target_count,
                  enabled: record.enabled_count,
                })}
          </Tag>
          {record.error_count > 0 ? (
            <Tag color="red" className="!m-0">
              {formatMessage(tabCopy.errorCountTag, {
                count: record.error_count,
              })}
            </Tag>
          ) : null}
        </div>
      ),
    },
    {
      title: tabCopy.latestAddedCol,
      dataIndex: "latest_added_at",
      key: "latest_added_at",
      width: 160,
      render: (value: string | null) => (
        <span className="sm-numeral text-xs text-[var(--sm-text-muted)]">
          {formatDateTime(value, intlLocale)}
        </span>
      ),
    },
    {
      title: tabCopy.lastScrapedCol,
      dataIndex: "last_scraped_at",
      key: "last_scraped_at",
      width: 160,
      render: (value: string | null) => (
        <span className="sm-numeral text-xs text-[var(--sm-text-muted)]">
          {formatDateTime(value, intlLocale)}
        </span>
      ),
    },
    {
      title: adminCopy.common.actionsCol,
      key: "actions",
      width: 120,
      render: (_, record) => (
        <Button
          size="small"
          icon={<PlusOutlined aria-hidden="true" />}
          onClick={() => openAddModalForItem(record)}
        >
          {tabCopy.addUrlForItemButton}
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <dl className="grid grid-cols-2 gap-2.5 text-sm sm:grid-cols-4 [&>div]:rounded-[var(--sm-radius-md)] [&>div]:border [&>div]:border-[var(--sm-border)] [&>div]:bg-[var(--sm-surface-subtle)] [&>div]:px-3.5 [&>div]:py-2.5 [&_dd]:mt-1 [&_dd]:font-semibold [&_dd]:text-[var(--sm-text)] [&_dt]:text-xs [&_dt]:text-[var(--sm-text-secondary)]">
        <div>
          <dt>{tabCopy.trackedItemsLabel}</dt>
          <dd className="sm-numeral">{summary.total_items}</dd>
        </div>
        <div>
          <dt>{tabCopy.totalUrlsLabel}</dt>
          <dd className="sm-numeral">{summary.total_targets}</dd>
        </div>
        <div>
          <dt>{tabCopy.enabledDisabledLabel}</dt>
          <dd className="sm-numeral text-xs sm:text-sm">
            {formatMessage(tabCopy.enabledDisabledCount, {
              enabled: summary.enabled_targets,
              disabled: summary.disabled_targets,
            })}
          </dd>
        </div>
        <div>
          <dt>{tabCopy.failingUrlsLabel}</dt>
          <dd className="sm-numeral">{summary.failing_targets}</dd>
        </div>
      </dl>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--sm-radius-lg)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] p-3.5">
        <div className="flex flex-1 flex-wrap items-center gap-2.5">
          <Input
            allowClear
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder={tabCopy.searchPlaceholder}
            aria-label={tabCopy.searchAria}
            className="min-w-[220px] flex-1 sm:max-w-xs"
          />
          <Select
            value={statusFilter}
            onChange={(value) =>
              setStatusFilter(value as ScrapeOverviewStatusFilter)
            }
            aria-label={tabCopy.statusFilterAria}
            options={[
              { value: "all", label: tabCopy.statusAll },
              { value: "enabled", label: tabCopy.statusEnabled },
              { value: "disabled", label: tabCopy.statusDisabled },
              { value: "failing", label: tabCopy.statusFailing },
              { value: "never_scraped", label: tabCopy.statusNeverScraped },
              { value: "success", label: tabCopy.statusSuccess },
            ]}
            style={{ width: 185 }}
          />
          <Select
            value={sortBy}
            onChange={(value) => setSortBy(value as ScrapeOverviewSort)}
            aria-label={tabCopy.sortAria}
            options={[
              { value: "recent_added", label: tabCopy.sortRecentAdded },
              { value: "most_targets", label: tabCopy.sortMostTargets },
              { value: "recent_scraped", label: tabCopy.sortRecentScraped },
              { value: "most_errors", label: tabCopy.sortMostErrors },
              { value: "name_asc", label: tabCopy.sortNameAsc },
            ]}
            style={{ width: 205 }}
          />
        </div>

        <Button
          type="primary"
          icon={<PlusOutlined aria-hidden="true" />}
          onClick={openGlobalAddModal}
        >
          {tabCopy.addTargetButton}
        </Button>
      </div>

      {loadError ? <Alert type="error" showIcon title={loadError} /> : null}

      <div className="overflow-x-auto">
        <Table<ScrapeTargetOverviewItem>
          rowKey="item_id"
          loading={loading}
          dataSource={items}
          columns={itemColumns}
          pagination={items.length > 15 ? { pageSize: 15 } : false}
          locale={{ emptyText: <AppEmpty description={tabCopy.empty} /> }}
          expandable={{
            expandedRowKeys,
            onExpandedRowsChange: (keys) => setExpandedRowKeys([...keys]),
            expandedRowRender: (record) => (
              <div className="rounded-[var(--sm-radius-md)] border border-[var(--sm-border-subtle)] bg-[var(--sm-surface-subtle)] p-3">
                <Table<ItemScrapeTargetRecord>
                  rowKey="pkey"
                  size="small"
                  pagination={false}
                  dataSource={record.targets}
                  columns={targetColumns}
                />
              </div>
            ),
          }}
        />
      </div>

      <Modal
        open={addModalOpen}
        title={
          addLockedItem
            ? formatMessage(tabCopy.addModalTitleForItem, {
                name: addLockedItem.label,
              })
            : tabCopy.addModalTitle
        }
        onCancel={() => setAddModalOpen(false)}
        destroyOnHidden
        footer={[
          <Button key="cancel" onClick={() => setAddModalOpen(false)}>
            {scrapingCopy.cancelButton}
          </Button>,
          <Tooltip key="add" title={addDisabledTooltip}>
            <span>
              <Button
                type="primary"
                loading={adding}
                disabled={!canSubmitAdd}
                onClick={() => void handleAddTarget()}
              >
                {tabCopy.addButton}
              </Button>
            </span>
          </Tooltip>,
        ]}
      >
        <div className="space-y-4 pt-2">
          <div>
            <label
              htmlFor="admin-scrape-item-select"
              className="mb-1.5 block text-sm font-medium text-[var(--sm-text)]"
            >
              {tabCopy.itemSelectLabel}
            </label>
            {addLockedItem ? (
              <Input
                id="admin-scrape-item-select"
                value={addLockedItem.label}
                disabled
              />
            ) : (
              <Select
                id="admin-scrape-item-select"
                className="w-full"
                allowClear
                showSearch={{
                  filterOption: false,
                  onSearch: scheduleItemSearch,
                }}
                value={selectedItemId}
                onChange={(value) => setSelectedItemId(value)}
                options={itemSearchOptions}
                loading={itemSearchLoading}
                placeholder={tabCopy.itemSelectPlaceholder}
                aria-label={tabCopy.itemSelectAria}
                notFoundContent={
                  itemSearchLoading
                    ? tabCopy.itemSearching
                    : tabCopy.itemSelectHint
                }
              />
            )}
          </div>

          <div>
            <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="admin-scrape-url-input"
                className="text-sm font-medium text-[var(--sm-text)]"
              >
                {tabCopy.urlLabel}
              </label>
              <span className="text-xs text-[var(--sm-text-muted)]">
                {formatMessage(scrapingCopy.availableSites, {
                  sites: availableSitesLabel,
                })}
              </span>
            </div>
            <Input
              id="admin-scrape-url-input"
              value={newUrl}
              onChange={(event) => setNewUrl(event.target.value)}
              placeholder="https://www.amazon.com/dp/..."
              aria-label={scrapingCopy.urlInputAria}
            />
          </div>

          <div className="flex items-center gap-2.5">
            <Switch
              checked={newEnabled}
              checkedChildren={scrapingCopy.enabledLabel}
              unCheckedChildren={scrapingCopy.disabledLabel}
              onChange={setNewEnabled}
            />
            <span className="text-xs text-[var(--sm-text-secondary)]">
              {newEnabled
                ? scrapingCopy.scheduledHint
                : scrapingCopy.pausedHint}
            </span>
          </div>
        </div>
      </Modal>

      <Modal
        open={Boolean(editingTarget)}
        title={scrapingCopy.editModalTitle}
        onCancel={() => setEditingTarget(null)}
        destroyOnHidden
        footer={[
          <Button key="cancel" onClick={() => setEditingTarget(null)}>
            {scrapingCopy.cancelButton}
          </Button>,
          <Tooltip key="save" title={editDisabledTooltip}>
            <span>
              <Button
                type="primary"
                loading={savingEdit}
                disabled={!canSubmitEdit}
                onClick={() => void handleSaveEdit()}
              >
                {scrapingCopy.saveButton}
              </Button>
            </span>
          </Tooltip>,
        ]}
      >
        <div className="space-y-3 pt-2">
          <div className="text-xs text-[var(--sm-text-secondary)]">
            {formatMessage(scrapingCopy.availableSites, {
              sites: availableSitesLabel,
            })}
          </div>
          <Input
            value={editUrl}
            onChange={(event) => setEditUrl(event.target.value)}
            placeholder="https://www.amazon.com/dp/..."
            aria-label={scrapingCopy.editUrlAria}
          />
          <div className="flex items-center gap-2">
            <Switch
              checked={editEnabled}
              checkedChildren={scrapingCopy.enabledLabel}
              unCheckedChildren={scrapingCopy.disabledLabel}
              onChange={setEditEnabled}
            />
            <span className="text-xs text-[var(--sm-text-secondary)]">
              {editEnabled
                ? scrapingCopy.scheduledHint
                : scrapingCopy.pausedHint}
            </span>
          </div>
        </div>
      </Modal>
    </div>
  );
}
