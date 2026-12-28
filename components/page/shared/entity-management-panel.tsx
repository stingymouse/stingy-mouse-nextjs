"use client";

import { App as AntdApp, Button, Form, Input, Modal, Popconfirm, Select, Switch } from "antd";
import { usePathname, useRouter } from "next/navigation";
import { buildLoginHref } from "@/lib/auth-redirect";
import React from "react";

import { BrandSavePageClient } from "@/components/page/brand/brand-save-page-client";
import { EventCreatePanel } from "@/components/page/event/event-create-panel";
import { ItemSavePageClient } from "@/components/page/item/item-save-page-client";
import { NewsSavePageClient } from "@/components/page/news/news-save-page-client";
import { SiteSavePageClient } from "@/components/page/site/site-save-page-client";
import { SaveEditorTitleWithType } from "@/components/page/shared/save-editor-chrome";
import { useAuth } from "@/components/providers/auth-provider";
import { useLocaleOrDefault } from "@/components/providers/locale-provider";
import { formatMessage } from "@/i18n/format";
import { getAdminMessages } from "@/i18n/get-admin-messages";
import { getAppMessages } from "@/i18n/get-app-messages";
import { fetchAppApiWithAuth, fetchBackendWithAuth } from "@/lib/auth-backend-client";
import {
  asRecord,
  canDeleteEntity,
  canEditEntity,
  entityManagementListPath,
  getRequestTypeForEntityChange,
  ManagedEntityKind,
} from "@/lib/entity-management";
import { EntityRecord } from "@/lib/stingy-mouse-api";

type EntityManagementPanelProps = {
  kind: ManagedEntityKind;
  entityId: string;
  entityTitle: string;
  entity: EntityRecord | null;
  onDeleted?: () => void;
  variant?: "card" | "inline";
  editorMode?: "inline" | "modal";
  editorClassName?: string;
  dimTargetId?: string;
  actionSize?: "medium" | "small";
  requestActionLabel?: string;
  showExpiredToggle?: boolean;
  extraEditorContent?: React.ReactNode;
};

type RequestFormValues = {
  type?: string;
  details: string;
  expired: boolean;
};

async function tryDeleteEntity(kind: ManagedEntityKind, entityId: string) {
  const deletePathByKind: Record<ManagedEntityKind, string> = {
    news: `/admin/archive-news/${encodeURIComponent(entityId)}`,
    item: `/admin/archive-item/${encodeURIComponent(entityId)}`,
    event: `/admin/archive-event/${encodeURIComponent(entityId)}`,
    brand: `/admin/delete-brand/${encodeURIComponent(entityId)}`,
    site: `/admin/delete-site/${encodeURIComponent(entityId)}`,
  };

  try {
    await fetchBackendWithAuth(deletePathByKind[kind], { method: "POST" });
    return true;
  } catch {
    return false;
  }
}

function readPublishedValue(entity: EntityRecord | null) {
  const value = asRecord(entity)?.published;
  return value === false || value === 0 || value === "0" ? false : true;
}

function renderEditor(
  kind: ManagedEntityKind,
  entityId: string,
  footerAction: React.ReactNode,
  onSubmitted?: () => void,
  onViewNews?: () => void,
  extraEditorContent?: React.ReactNode,
) {
  if (kind === "news") {
    return (
      <NewsSavePageClient
        initialType="news"
        initialId={entityId}
        showIntro={false}
        footerAction={footerAction}
        onViewNews={onViewNews}
      />
    );
  }

  if (kind === "item") {
    return (
      <ItemSavePageClient
        initialType="item"
        initialId={entityId}
        showIntro={false}
        footerAction={footerAction}
        onViewItem={onSubmitted}
      />
    );
  }

  if (kind === "brand") {
    return (
      <BrandSavePageClient
        initialId={entityId}
        showIntro={false}
        footerAction={footerAction}
        onSubmitted={onSubmitted ? () => onSubmitted() : undefined}
        onViewBrand={onSubmitted}
        extraContent={extraEditorContent}
      />
    );
  }

  if (kind === "site") {
    return (
      <SiteSavePageClient
        initialId={entityId}
        showIntro={false}
        footerAction={footerAction}
        onSubmitted={onSubmitted ? () => onSubmitted() : undefined}
        onViewSite={onSubmitted}
      />
    );
  }

  return (
    <EventCreatePanel
      embedded
      initialId={entityId}
      showIntro={false}
      footerAction={footerAction}
      onSubmitted={onSubmitted ? () => onSubmitted() : undefined}
    />
  );
}

export function EntityManagementPanel({
  kind,
  entityId,
  entityTitle,
  entity,
  onDeleted,
  variant = "card",
  editorMode = "inline",
  editorClassName,
  dimTargetId,
  actionSize = "medium",
  requestActionLabel,
  showExpiredToggle = false,
  extraEditorContent,
}: EntityManagementPanelProps) {
  const auth = useAuth();
  const locale = useLocaleOrDefault();
  const copy = getAdminMessages(locale).entityManagement;
  const kindLabel = copy.kindLabels[kind];
  const requestCopy = getAppMessages(locale).request;
  const defaultRequestType = getRequestTypeForEntityChange(kind);
  const baseRequestOptions = requestCopy.typeOptions.map((option) => ({ ...option }));
  const requestTypeOptions = baseRequestOptions.some(
    (option) => option.value === defaultRequestType,
  )
    ? baseRequestOptions
    : [
        {
          value: defaultRequestType,
          label:
            (requestCopy.typeLabels as Record<string, string>)[defaultRequestType] ??
            kindLabel,
        },
        ...baseRequestOptions,
      ];
  const resolvedRequestActionLabel = requestActionLabel ?? copy.requestChange;
  const pathname = usePathname();
  const router = useRouter();
  const { message } = AntdApp.useApp();
  const [editorOpenState, setEditorOpenState] = React.useState<{
    entityId: string;
    open: boolean;
  } | null>(null);
  const [requestOpen, setRequestOpen] = React.useState(false);
  const [submittingRequest, setSubmittingRequest] = React.useState(false);
  const [deleting, setDeleting] = React.useState(false);
  const [updatingPublished, setUpdatingPublished] = React.useState(false);
  const [publishedOverrideState, setPublishedOverrideState] = React.useState<{
    entityId: string;
    published: boolean;
  } | null>(null);
  const editorOpen = editorOpenState?.entityId === entityId && editorOpenState.open;
  const setEditorOpen = React.useCallback(
    (next: boolean | ((current: boolean) => boolean)) => {
      setEditorOpenState((current) => {
        const currentOpen = current?.entityId === entityId && current.open;
        const resolved = typeof next === "function" ? next(currentOpen) : next;
        return { entityId, open: resolved };
      });
    },
    [entityId],
  );
  const publishedOverride =
    publishedOverrideState?.entityId === entityId
      ? publishedOverrideState.published
      : null;
  const [requestForm] = Form.useForm<RequestFormValues>();
  const [requestDraft, setRequestDraft] = React.useState<RequestFormValues>({
    type: defaultRequestType,
    details: "",
    expired: false,
  });

  const canEdit = canEditEntity(kind, auth.profile, entity);
  const canDelete = canDeleteEntity(kind, auth.profile, entity);
  const canRequestChange = !canEdit;
  const canTogglePublished = canEdit;
  const isPublished = publishedOverride ?? readPublishedValue(entity);
  const canSubmitRequest = Boolean(
    requestDraft.details.trim() || (showExpiredToggle && requestDraft.expired),
  );
  const removeLabel = formatMessage(copy.removeKind, { kind: kindLabel });
  const publishToggleLabel = formatMessage(
    isPublished ? copy.unpublishKind : copy.publishKind,
    { kind: kindLabel },
  );
  const requestModalTitle = formatMessage(
    auth.profile ? copy.requestModalTitleSignedIn : copy.requestModalTitleSignedOut,
    { title: entityTitle },
  );

  React.useEffect(() => {
    if (!dimTargetId) {
      return;
    }

    const escapedTargetId =
      typeof CSS !== "undefined" && typeof CSS.escape === "function"
        ? CSS.escape(dimTargetId)
        : dimTargetId.replaceAll("\\", "\\\\").replaceAll('"', '\\"');
    const targets = Array.from(
      document.querySelectorAll<HTMLElement>(`[data-edit-dim="${escapedTargetId}"]`),
    );

    for (const target of targets) {
      target.classList.toggle("pointer-events-none", editorOpen);
      target.classList.toggle("select-none", editorOpen);
      target.classList.toggle("opacity-35", editorOpen);
      target.classList.toggle("grayscale-[0.2]", editorOpen);
      target.classList.toggle("transition-opacity", true);
      target.classList.toggle("duration-200", true);
    }

    return () => {
      for (const target of targets) {
        target.classList.remove("pointer-events-none", "select-none", "opacity-35", "grayscale-[0.2]");
      }
    };
  }, [dimTargetId, editorOpen]);

  const actionButtons = (
    <div className="flex flex-wrap gap-3">
      {canEdit ? (
        <Button size={actionSize} type="primary" onClick={() => setEditorOpen((current) => !current)}>
          {editorOpen ? copy.closeEditMode : copy.editMode}
        </Button>
      ) : null}

      {canRequestChange ? (
        <Button
          size={actionSize}
          className="!border-[var(--sm-border)] !bg-[var(--sm-surface-subtle)] !text-[var(--sm-text)] hover:!border-[var(--sm-brand-500)] hover:!text-[var(--sm-link)]"
          onClick={() => {
            setRequestDraft({ type: defaultRequestType, details: "", expired: false });
            setRequestOpen(true);
          }}
        >
          {resolvedRequestActionLabel}
        </Button>
      ) : null}
    </div>
  );

  async function handleDelete() {
    setDeleting(true);

    try {
      const deleted = await tryDeleteEntity(kind, entityId);

      if (!deleted) {
        throw new Error("Entity delete failed.");
      }

      message.success(formatMessage(copy.removedToast, { title: entityTitle }));
      if (onDeleted) {
        onDeleted();
        return;
      }

      router.push(entityManagementListPath[kind]);
      router.refresh();
    } catch (error) {
      console.error(error);
      message.error(formatMessage(copy.removeError, { title: entityTitle }));
    } finally {
      setDeleting(false);
    }
  }

  async function handleTogglePublished() {
    const nextPublished = !isPublished;
    setUpdatingPublished(true);

    try {
      await fetchAppApiWithAuth(`/api/entity/${encodeURIComponent(entityId)}/published`, {
        method: "PATCH",
        body: JSON.stringify({
          kind,
          published: nextPublished,
        }),
      });

      setPublishedOverrideState({ entityId, published: nextPublished });
      message.success(
        formatMessage(
          nextPublished ? copy.publishedToast : copy.unpublishedToast,
          { title: entityTitle },
        ),
      );
      if (nextPublished) {
        router.refresh();
      } else {
        router.push(entityManagementListPath[kind]);
        router.refresh();
      }
    } catch (error) {
      console.error(error);
      message.error(
        formatMessage(
          nextPublished ? copy.publishError : copy.unpublishError,
          { title: entityTitle },
        ),
      );
    } finally {
      setUpdatingPublished(false);
    }
  }

  async function submitRequest() {
    if (!auth.profile) {
      router.push(buildLoginHref(pathname));
      return;
    }

    const values = await requestForm.validateFields();

    if (!(showExpiredToggle && values.expired) && !values.details.trim()) {
      return;
    }

    setSubmittingRequest(true);

    try {
      const trimmedDetails = values.details.trim();
      const description =
        showExpiredToggle && values.expired
          ? ["Expired: yes", trimmedDetails].filter(Boolean).join("\n")
          : trimmedDetails;

      const resolvedType =
        typeof values.type === "string" && values.type.trim()
          ? values.type.trim()
          : defaultRequestType;

      await fetchBackendWithAuth("/request/create", {
        method: "POST",
        body: JSON.stringify({
          entity_id: entityId,
          type: resolvedType,
          title: `Request to change: ${entityTitle}`,
          description,
        }),
      });

      message.success(copy.requestSubmittedToast);
      setRequestDraft({ type: defaultRequestType, details: "", expired: false });
      setRequestOpen(false);
    } catch (error) {
      console.error(error);
      message.error(copy.requestSubmitError);
    } finally {
      setSubmittingRequest(false);
    }
  }

  const closeRequestModal = () => {
    setRequestOpen(false);
    setRequestDraft({ type: defaultRequestType, details: "", expired: false });
  };

  React.useEffect(() => {
    if (!requestOpen || !auth.profile || auth.loading) {
      return;
    }

    requestForm.setFieldsValue({
      type: defaultRequestType,
      details: "",
      expired: false,
    });
  }, [auth.loading, auth.profile, defaultRequestType, requestForm, requestOpen]);

  const editorContentClassName =
    editorClassName ??
    (editorMode === "modal"
      ? ""
      : variant === "inline"
        ? "basis-full"
        : "mt-6 border-t border-[var(--sm-border-subtle)] pt-6");

  const editorFooterAction =
    canTogglePublished || canDelete ? (
      <div className="flex flex-wrap items-center gap-3">
        {canTogglePublished ? (
          <Button
            loading={updatingPublished}
            onClick={() => void handleTogglePublished()}
          >
            {publishToggleLabel}
          </Button>
        ) : null}
        {canDelete ? (
          <Popconfirm
            title={formatMessage(copy.removeConfirmTitle, { title: entityTitle })}
            description={copy.removeConfirmDescription}
            okText={removeLabel}
            cancelText={copy.cancel}
            okButtonProps={{ danger: true, loading: deleting }}
            onConfirm={() => void handleDelete()}
          >
            <Button danger loading={deleting}>
              {removeLabel}
            </Button>
          </Popconfirm>
        ) : null}
      </div>
    ) : null;

  const editorContent = editorOpen ? (
    <div className={editorContentClassName}>
      {renderEditor(
        kind,
        entityId,
        editorFooterAction,
        () => {
          setEditorOpen(false);
          router.refresh();
        },
        () => {
          setEditorOpen(false);
          router.refresh();
        },
        extraEditorContent,
      )}
    </div>
  ) : null;

  return (
    <>
      {variant === "inline" ? (
        <>
          <div className="shrink-0">{actionButtons}</div>
          {editorMode === "inline" ? editorContent : null}
        </>
      ) : (
        <div className="rounded-[var(--sm-radius-lg)] border border-[var(--sm-border)] bg-[var(--sm-surface)] p-5 shadow-xs">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--sm-link)]">
                {copy.recordWorkflow}
              </p>
              <p className="mt-2 text-sm leading-7 text-[var(--sm-text-secondary)]">
                {formatMessage(
                  canEdit ? copy.canEditDescription : copy.requestDescription,
                  { kind: kindLabel },
                )}
              </p>
            </div>

            {actionButtons}
          </div>

          {editorMode === "inline" ? editorContent : null}
        </div>
      )}

      <Modal
        open={editorMode === "modal" && editorOpen}
        title={
          <SaveEditorTitleWithType
            title={formatMessage(copy.editModalTitle, { title: entityTitle })}
            entityType={kind}
          />
        }
        footer={null}
        width={1200}
        destroyOnHidden
        onCancel={() => setEditorOpen(false)}
      >
        {editorMode === "modal" ? editorContent : null}
      </Modal>

      <Modal
        open={requestOpen}
        title={requestModalTitle}
        okText={auth.profile ? copy.sendRequest : copy.goToLogin}
        cancelText={auth.profile ? copy.cancel : copy.notNow}
        confirmLoading={submittingRequest}
        okButtonProps={auth.profile ? { disabled: !canSubmitRequest } : undefined}
        onOk={() => void submitRequest()}
        onCancel={closeRequestModal}
      >
        {!auth.profile && !auth.loading ? (
          <div className="space-y-4 rounded-[var(--sm-radius-md)] border border-dashed border-[var(--sm-border-strong)] bg-[var(--sm-surface-subtle)] p-5 text-sm leading-7 text-[var(--sm-text-secondary)]">
            <p>
              {formatMessage(copy.signInRequiredLine1, { kind: kindLabel })}
            </p>
            <p>
              {copy.signInRequiredLine2}
            </p>
          </div>
        ) : auth.loading ? (
          <div className="rounded-[var(--sm-radius-md)] border border-dashed border-[var(--sm-border-strong)] bg-[var(--sm-surface-subtle)] p-5 text-sm leading-7 text-[var(--sm-text-secondary)]">
            {copy.checkingAccount}
          </div>
        ) : (
          <Form
            form={requestForm}
            layout="vertical"
            initialValues={{ type: defaultRequestType, details: "", expired: false }}
            onValuesChange={(_changedValues, allValues) => {
              setRequestDraft({
                type:
                  typeof allValues.type === "string"
                    ? allValues.type
                    : defaultRequestType,
                details: typeof allValues.details === "string" ? allValues.details : "",
                expired: Boolean(allValues.expired),
              });
            }}
          >
            <div className="mb-4 rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] p-4 text-sm leading-7 text-[var(--sm-text-secondary)]">
              {copy.requestInstructions}
            </div>
            <Form.Item name="type" label={requestCopy.typeLabel}>
              <Select
                options={requestTypeOptions}
                aria-label={requestCopy.typeLabel}
              />
            </Form.Item>
            <Form.Item
              name="details"
              label={(
                <div className="flex w-full flex-wrap items-center justify-between gap-3">
                  <span>{copy.whatShouldChange}</span>
                  {showExpiredToggle ? (
                    <div className="flex items-center gap-3 text-sm font-medium text-[var(--sm-text)]">
                      <span>{copy.expired}</span>
                      <Form.Item name="expired" valuePropName="checked" noStyle>
                        <Switch aria-label={copy.expired} />
                      </Form.Item>
                    </div>
                  ) : null}
                </div>
              )}
            >
              <Input.TextArea
                rows={8}
                placeholder={formatMessage(copy.detailsPlaceholder, { kind: kindLabel })}
              />
            </Form.Item>
          </Form>
        )}
      </Modal>
    </>
  );
}
