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
  Spin,
  Switch,
  Table,
  Tag,
  Tooltip,
} from "antd";
import type { ColumnsType } from "antd/es/table";

import { useAuth } from "@/components/providers/auth-provider";
import {
  fetchBackendWithAuth,
  unwrapBackendData,
} from "@/lib/auth-backend-client";
import { canModerateEntities } from "@/lib/entity-management";
import {
  DEFAULT_SUPPORTED_SCRAPE_SITES,
  formatAvailableScrapeSites,
  matchSupportedScrapeSite,
  type ItemScrapeTargetRecord,
  type ItemScrapeTargetsPayload,
  type SupportedScrapeSite,
} from "@/lib/scrape-targets";
import { toSafeHttpUrl } from "@/lib/utils";

type ItemScrapingPanelProps = {
  entityId: string;
};

function formatDateTime(value: string | null | undefined): string {
  if (!value) {
    return "—";
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "—";
  }
  return date.toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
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

export function ItemScrapingPanel({ entityId }: ItemScrapingPanelProps) {
  const { message } = AntdApp.useApp();
  const auth = useAuth();
  const isSignedIn = Boolean(auth.profile);
  const canManage = canModerateEntities(auth.profile);

  const [payload, setPayload] = React.useState<ItemScrapeTargetsPayload | null>(
    null,
  );
  const [reloadNonce, setReloadNonce] = React.useState(0);
  const [loadedNonce, setLoadedNonce] = React.useState(-1);
  const [error, setError] = React.useState<string | null>(null);

  const [newUrl, setNewUrl] = React.useState("");
  const [newEnabled, setNewEnabled] = React.useState(true);
  const [adding, setAdding] = React.useState(false);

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

  const loading = isSignedIn && loadedNonce !== reloadNonce;

  const refreshTargets = React.useCallback(() => {
    setReloadNonce((current) => current + 1);
  }, []);

  React.useEffect(() => {
    if (!isSignedIn) {
      return;
    }

    let cancelled = false;
    const currentNonce = reloadNonce;

    const load = async () => {
      try {
        const response = await fetchBackendWithAuth<{
          data?: ItemScrapeTargetsPayload;
        }>(`/scrape-target/item/${encodeURIComponent(entityId)}`);
        if (!cancelled) {
          setPayload(unwrapBackendData(response) ?? null);
          setError(null);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Failed to load scraping targets.",
          );
        }
      } finally {
        if (!cancelled) {
          setLoadedNonce(currentNonce);
        }
      }
    };

    void load();

    return () => {
      cancelled = true;
    };
  }, [entityId, isSignedIn, reloadNonce]);

  const matchedNewSite = matchSupportedScrapeSite(newUrl, supportedSites);
  const canSubmitNew = Boolean(newUrl.trim() && matchedNewSite);
  const addDisabledTooltip =
    !newUrl.trim() || matchedNewSite
      ? undefined
      : `Scraping is not available for this site. Available for: ${availableSitesLabel}`;

  const matchedEditSite = matchSupportedScrapeSite(editUrl, supportedSites);
  const canSubmitEdit = Boolean(editUrl.trim() && matchedEditSite);
  const editDisabledTooltip =
    !editUrl.trim() || matchedEditSite
      ? undefined
      : `Scraping is not available for this site. Available for: ${availableSitesLabel}`;

  const handleAdd = async () => {
    if (!canSubmitNew) {
      return;
    }
    setAdding(true);
    try {
      await fetchBackendWithAuth(
        `/scrape-target/item/${encodeURIComponent(entityId)}`,
        {
          method: "POST",
          body: JSON.stringify({
            url: newUrl.trim(),
            enabled: newEnabled,
          }),
        },
      );
      setNewUrl("");
      setNewEnabled(true);
      message.success("Scrape URL added.");
      refreshTargets();
    } catch (err) {
      message.error(
        err instanceof Error ? err.message : "Failed to add scrape URL.",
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
        nextEnabled ? "Scraping URL enabled." : "Scraping URL disabled.",
      );
      refreshTargets();
    } catch (err) {
      message.error(
        err instanceof Error ? err.message : "Failed to update scraping URL.",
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
      message.success("Scrape URL updated.");
      refreshTargets();
    } catch (err) {
      message.error(
        err instanceof Error ? err.message : "Failed to update scrape URL.",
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
      message.success("Scrape URL removed.");
      refreshTargets();
    } catch (err) {
      message.error(
        err instanceof Error ? err.message : "Failed to remove scrape URL.",
      );
    } finally {
      setDeletingId(null);
    }
  };

  if (auth.loading) {
    return (
      <div className="flex min-h-40 items-center justify-center">
        <Spin />
      </div>
    );
  }

  if (!isSignedIn) {
    return (
      <Alert
        type="info"
        showIcon
        title="Sign in required"
        description="Sign in to view the scraping list and run history for this item."
      />
    );
  }

  const targets = payload?.targets ?? [];
  const summary = payload?.summary ?? {
    total: 0,
    enabled: 0,
    disabled: 0,
    first_scraped_at: null,
    last_scraped_at: null,
  };

  const columns: ColumnsType<ItemScrapeTargetRecord> = [
    {
      title: "Site & URL",
      key: "url",
      render: (_, record) => {
        const safeUrl = toSafeHttpUrl(record.url);
        return (
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-medium text-[var(--sm-text)]">
                {record.Site?.name ?? "Store"}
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
      title: "Enabled",
      dataIndex: "enabled",
      key: "enabled",
      width: 130,
      render: (enabled: boolean, record) =>
        canManage ? (
          <Switch
            checked={enabled}
            checkedChildren="Enabled"
            unCheckedChildren="Disabled"
            loading={togglingId === record.pkey}
            onChange={(checked) => void handleToggleEnabled(record, checked)}
          />
        ) : (
          <Tag color={enabled ? "green" : "default"}>
            {enabled ? "Enabled" : "Disabled"}
          </Tag>
        ),
    },
    {
      title: "Status",
      dataIndex: "last_status",
      key: "last_status",
      width: 120,
      render: (status: string | null, record) => {
        const tag = (
          <Tag color={statusTagColor(status)}>{status ?? "pending"}</Tag>
        );
        return record.last_error_message ? (
          <Tooltip title={record.last_error_message}>{tag}</Tooltip>
        ) : (
          tag
        );
      },
    },
    {
      title: "First Started",
      dataIndex: "first_scraped_at",
      key: "first_scraped_at",
      width: 165,
      render: (value: string | null) => (
        <span className="text-xs text-[var(--sm-text-secondary)]">
          {formatDateTime(value)}
        </span>
      ),
    },
    {
      title: "Last Run",
      dataIndex: "last_scraped_at",
      key: "last_scraped_at",
      width: 165,
      render: (value: string | null) => (
        <span className="text-xs text-[var(--sm-text-secondary)]">
          {formatDateTime(value)}
        </span>
      ),
    },
    {
      title: "Last Scraped News",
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
            <span className="text-xs text-[var(--sm-text-secondary)]">
              {formatMoney(record.News.price ?? record.last_price)}
            </span>
          </div>
        ) : record.last_price !== null && record.last_price !== undefined ? (
          <span className="text-xs text-[var(--sm-text-secondary)]">
            {formatMoney(record.last_price)}
          </span>
        ) : (
          <span className="text-xs text-[var(--sm-text-secondary)]">—</span>
        ),
    },
  ];

  if (canManage) {
    columns.push({
      title: "Actions",
      key: "actions",
      width: 140,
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
            Edit
          </Button>
          <Popconfirm
            title="Remove this scraping URL?"
            okText="Remove"
            cancelText="Cancel"
            onConfirm={() => void handleDelete(record.pkey)}
          >
            <Button
              size="small"
              danger
              loading={deletingId === record.pkey}
            >
              Remove
            </Button>
          </Popconfirm>
        </div>
      ),
    });
  }

  return (
    <div className="space-y-4">
      <dl className="grid grid-cols-2 gap-2.5 text-sm sm:grid-cols-4 [&>div]:rounded-[var(--sm-radius-md)] [&>div]:bg-[var(--sm-surface-subtle)] [&>div]:px-3.5 [&>div]:py-2.5 [&_dd]:mt-1 [&_dd]:font-semibold [&_dd]:text-[var(--sm-text)] [&_dt]:text-xs [&_dt]:text-[var(--sm-text-secondary)]">
        <div>
          <dt>Associated URLs</dt>
          <dd>{summary.total}</dd>
        </div>
        <div>
          <dt>Enabled / Disabled</dt>
          <dd>
            {summary.enabled} enabled · {summary.disabled} disabled
          </dd>
        </div>
        <div>
          <dt>First Started</dt>
          <dd className="text-xs sm:text-sm">
            {formatDateTime(summary.first_scraped_at)}
          </dd>
        </div>
        <div>
          <dt>Last Run</dt>
          <dd className="text-xs sm:text-sm">
            {formatDateTime(summary.last_scraped_at)}
          </dd>
        </div>
      </dl>

      {canManage ? (
        <div className="space-y-2 rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[var(--sm-text)]">
              Add Scraping URL
            </span>
            <span className="text-xs text-[var(--sm-text-secondary)]">
              Available sites: {availableSitesLabel}
            </span>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <Input
              value={newUrl}
              onChange={(event) => setNewUrl(event.target.value)}
              placeholder="https://www.amazon.com/dp/..."
              aria-label="Scraping URL"
              className="flex-1"
            />
            <div className="flex items-center gap-2">
              <Switch
                checked={newEnabled}
                checkedChildren="Enabled"
                unCheckedChildren="Disabled"
                onChange={setNewEnabled}
              />
              <Tooltip title={addDisabledTooltip}>
                <span>
                  <Button
                    type="primary"
                    loading={adding}
                    disabled={!canSubmitNew}
                    onClick={() => void handleAdd()}
                  >
                    Add URL
                  </Button>
                </span>
              </Tooltip>
            </div>
          </div>
        </div>
      ) : null}

      {error ? <Alert type="error" showIcon title={error} /> : null}

      <Table<ItemScrapeTargetRecord>
        rowKey="pkey"
        size="small"
        loading={loading}
        dataSource={targets}
        columns={columns}
        pagination={targets.length > 10 ? { pageSize: 10 } : false}
        scroll={{ x: 760 }}
        locale={{
          emptyText: "No scraping URLs are associated with this item yet.",
        }}
      />

      <Modal
        open={Boolean(editingTarget)}
        title="Edit Scraping URL"
        onCancel={() => setEditingTarget(null)}
        footer={[
          <Button key="cancel" onClick={() => setEditingTarget(null)}>
            Cancel
          </Button>,
          <Tooltip key="save" title={editDisabledTooltip}>
            <span>
              <Button
                type="primary"
                loading={savingEdit}
                disabled={!canSubmitEdit}
                onClick={() => void handleSaveEdit()}
              >
                Save
              </Button>
            </span>
          </Tooltip>,
        ]}
      >
        <div className="space-y-3 pt-2">
          <div className="text-xs text-[var(--sm-text-secondary)]">
            Available sites: {availableSitesLabel}
          </div>
          <Input
            value={editUrl}
            onChange={(event) => setEditUrl(event.target.value)}
            placeholder="https://www.amazon.com/dp/..."
            aria-label="Edit scraping URL"
          />
          <div className="flex items-center gap-2">
            <Switch
              checked={editEnabled}
              checkedChildren="Enabled"
              unCheckedChildren="Disabled"
              onChange={setEditEnabled}
            />
            <span className="text-xs text-[var(--sm-text-secondary)]">
              {editEnabled
                ? "Enabled for scheduled scraping"
                : "Paused / disabled"}
            </span>
          </div>
        </div>
      </Modal>
    </div>
  );
}
