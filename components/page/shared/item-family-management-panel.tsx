"use client";

import React from "react";
import { App as AntdApp, Button, Form, Input, Modal, Popconfirm, Select } from "antd";
import { useRouter } from "next/navigation";

import { useAuth } from "@/components/providers/auth-provider";
import { useLocaleOrDefault } from "@/components/providers/locale-provider";
import { formatMessage } from "@/i18n/format";
import { getAdminMessages } from "@/i18n/get-admin-messages";
import {
  fetchBackendWithAuth,
  getBackendErrorMessage,
  isBackendHttpError,
} from "@/lib/auth-backend-client";
import { canModerateEntities } from "@/lib/entity-management";
import { EntityRecord, resolveEntityId, resolveEntityTitle } from "@/lib/stingy-mouse-api";

export type DraftItemFamily = {
  client_id: string;
  name: string;
  description?: string;
  parent_client_id?: string | null;
};

type ItemFamilyLike = EntityRecord | DraftItemFamily;

type ItemFamilyManagementPanelProps = {
  mode?: "persisted" | "draft";
  brandId?: string | null;
  families: ItemFamilyLike[];
  selectedFamilyId?: string | null;
  title?: string;
  description?: string;
  emptyMessage?: string;
  createLabel?: string;
  onDraftFamiliesChange?: (families: DraftItemFamily[]) => void;
};

type FamilyFormValues = {
  name: string;
  description?: string;
  parent_pkey?: string;
};

type FamilySummary = {
  id: string;
  name: string;
  description: string | null;
  parentId: string | null;
  depth: number;
};

function readRecordString(record: EntityRecord | null, key: string) {
  const value = record?.[key];
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function asEntityRecord(value: ItemFamilyLike) {
  return typeof value === "object" && value ? (value as EntityRecord) : null;
}

function resolveFamilyId(family: ItemFamilyLike) {
  if ("client_id" in family && typeof family.client_id === "string" && family.client_id.trim()) {
    return family.client_id.trim();
  }

  return resolveEntityId(asEntityRecord(family) ?? {}, "");
}

function resolveFamilyName(family: ItemFamilyLike) {
  if ("name" in family && typeof family.name === "string" && family.name.trim()) {
    return family.name.trim();
  }

  return resolveEntityTitle(asEntityRecord(family) ?? {}, "Family");
}

function resolveFamilyDescription(family: ItemFamilyLike) {
  if ("description" in family && typeof family.description === "string" && family.description.trim()) {
    return family.description.trim();
  }

  return readRecordString(asEntityRecord(family), "description");
}

function resolveFamilyParentId(family: ItemFamilyLike) {
  if ("parent_client_id" in family && typeof family.parent_client_id === "string" && family.parent_client_id.trim()) {
    return family.parent_client_id.trim();
  }

  if ("parent_client_id" in family && family.parent_client_id === null) {
    return null;
  }

  return readRecordString(asEntityRecord(family), "parent_pkey");
}

function buildFamilySummaries(families: ItemFamilyLike[]) {
  const byParent = new Map<string | null, ItemFamilyLike[]>();
  const byId = new Map<string, ItemFamilyLike>();

  for (const family of families) {
    const id = resolveFamilyId(family);
    if (!id) {
      continue;
    }

    byId.set(id, family);
    const parentId = resolveFamilyParentId(family);
    const bucket = byParent.get(parentId) ?? [];
    bucket.push(family);
    byParent.set(parentId, bucket);
  }

  for (const bucket of byParent.values()) {
    bucket.sort((left, right) => resolveFamilyName(left).localeCompare(resolveFamilyName(right)));
  }

  const ordered: FamilySummary[] = [];

  const visit = (parentId: string | null, depth: number) => {
    for (const family of byParent.get(parentId) ?? []) {
      const id = resolveFamilyId(family);
      if (!id) {
        continue;
      }

      ordered.push({
        id,
        name: resolveFamilyName(family),
        description: resolveFamilyDescription(family),
        parentId: resolveFamilyParentId(family),
        depth,
      });

      visit(id, depth + 1);
    }
  };

  visit(null, 0);

  for (const family of families) {
    const id = resolveFamilyId(family);
    if (!id || ordered.some((entry) => entry.id === id)) {
      continue;
    }

    ordered.push({
      id,
      name: resolveFamilyName(family),
      description: resolveFamilyDescription(family),
      parentId: resolveFamilyParentId(family),
      depth: 0,
    });
  }

  return { ordered, byId };
}

function buildDescendantIds(families: ItemFamilyLike[], familyId: string) {
  const byParent = new Map<string, string[]>();

  for (const family of families) {
    const id = resolveFamilyId(family);
    const parentId = resolveFamilyParentId(family);

    if (!id || !parentId) {
      continue;
    }

    const bucket = byParent.get(parentId) ?? [];
    bucket.push(id);
    byParent.set(parentId, bucket);
  }

  const descendants = new Set<string>();
  const stack = [...(byParent.get(familyId) ?? [])];

  while (stack.length > 0) {
    const current = stack.pop();

    if (!current || descendants.has(current)) {
      continue;
    }

    descendants.add(current);
    stack.push(...(byParent.get(current) ?? []));
  }

  return descendants;
}

function buildDraftFamily(values: FamilyFormValues, editingFamilyId: string | null) {
  return {
    client_id: editingFamilyId ?? `draft-family-${crypto.randomUUID()}`,
    name: values.name.trim(),
    description: values.description?.trim() || "",
    parent_client_id: values.parent_pkey || null,
  } satisfies DraftItemFamily;
}

export function ItemFamilyManagementPanel({
  mode = "persisted",
  brandId = null,
  families,
  selectedFamilyId = null,
  title,
  description,
  emptyMessage,
  createLabel,
  onDraftFamiliesChange,
}: ItemFamilyManagementPanelProps) {
  const auth = useAuth();
  const locale = useLocaleOrDefault();
  const copy = getAdminMessages(locale).familyPanel;
  const resolvedTitle = title ?? copy.title;
  const resolvedDescription = description ?? copy.description;
  const resolvedEmptyMessage = emptyMessage ?? copy.emptyMessage;
  const resolvedCreateLabel = createLabel ?? copy.createLabel;
  const router = useRouter();
  const { message } = AntdApp.useApp();
  const [form] = Form.useForm<FamilyFormValues>();
  const [editorOpen, setEditorOpen] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const submitInFlightRef = React.useRef(false);
  const [deletingId, setDeletingId] = React.useState<string | null>(null);
  const [editingFamilyId, setEditingFamilyId] = React.useState<string | null>(null);
  const canManage = mode === "draft" ? Boolean(auth.profile) : canModerateEntities(auth.profile);

  const { ordered: familySummaries, byId } = React.useMemo(
    () => buildFamilySummaries(families),
    [families],
  );

  const parentOptions = React.useMemo(() => {
    const excludedIds = editingFamilyId ? buildDescendantIds(families, editingFamilyId) : new Set<string>();
    if (editingFamilyId) {
      excludedIds.add(editingFamilyId);
    }

    return familySummaries
      .filter((family) => !excludedIds.has(family.id))
      .map((family) => ({
        value: family.id,
        label: `${"\u00A0\u00A0".repeat(family.depth)}${family.name}`,
      }));
  }, [editingFamilyId, families, familySummaries]);

  const openCreate = React.useCallback(() => {
    setEditingFamilyId(null);
    form.resetFields();
    form.setFieldsValue({
      parent_pkey: selectedFamilyId ?? undefined,
    });
    setEditorOpen(true);
  }, [form, selectedFamilyId]);

  const openEdit = React.useCallback((familyId: string) => {
    const family = byId.get(familyId);
    if (!family) {
      return;
    }

    setEditingFamilyId(familyId);
    form.setFieldsValue({
      name: resolveFamilyName(family),
      description: resolveFamilyDescription(family) ?? "",
      parent_pkey: resolveFamilyParentId(family) ?? undefined,
    });
    setEditorOpen(true);
  }, [byId, form]);

  const closeEditor = React.useCallback(() => {
    setEditorOpen(false);
    setEditingFamilyId(null);
    form.resetFields();
  }, [form]);

  async function handleSubmit() {
    if (submitInFlightRef.current) {
      return;
    }
    // Set synchronously so rapid double-clicks cannot slip through the
    // await below.
    submitInFlightRef.current = true;
    setSubmitting(true);

    let values: FamilyFormValues;
    try {
      values = await form.validateFields();
    } catch {
      // antd renders per-field validation errors inline; nothing else to do.
      submitInFlightRef.current = false;
      setSubmitting(false);
      return;
    }

    const effectivePkey = editingFamilyId ?? null;

    try {
      if (mode === "draft") {
        const nextFamily = buildDraftFamily(values, effectivePkey);
        const nextFamilies = effectivePkey
          ? (families as DraftItemFamily[]).map((family) => (
              family.client_id === effectivePkey ? nextFamily : family
            ))
          : [...(families as DraftItemFamily[]), nextFamily];

        onDraftFamiliesChange?.(nextFamilies);
        message.success(effectivePkey ? copy.updatedToast : copy.addedToast);
        closeEditor();
        return;
      }

      await fetchBackendWithAuth("/family", {
        method: effectivePkey ? "PUT" : "POST",
        body: JSON.stringify({
          pkey: effectivePkey,
          brand: brandId,
          name: values.name.trim(),
          description: values.description?.trim() || "",
          parent_pkey: values.parent_pkey || "",
        }),
      });

      message.success(effectivePkey ? copy.updatedToast : copy.createdToast);
      closeEditor();
      router.refresh();
    } catch (error) {
      if (!isBackendHttpError(error) || error.status >= 500) {
        console.error(error);
      }
      message.error(getBackendErrorMessage(error, copy.saveError));
    } finally {
      submitInFlightRef.current = false;
      setSubmitting(false);
    }
  }

  async function handleDelete(familyId: string) {
    setDeletingId(familyId);

    try {
      if (mode === "draft") {
        const draftFamilies = families as DraftItemFamily[];
        const nextFamilies = draftFamilies
          .filter((family) => family.client_id !== familyId)
          .map((family) => (
            family.parent_client_id === familyId
              ? { ...family, parent_client_id: null }
              : family
          ));
        onDraftFamiliesChange?.(nextFamilies);
        message.success(copy.removedToast);
        return;
      }

      await fetchBackendWithAuth(`/family/${encodeURIComponent(familyId)}`, {
        method: "DELETE",
      });

      message.success(copy.removedToast);
      if (selectedFamilyId === familyId && brandId) {
        router.push(`/brand-detail/${encodeURIComponent(brandId)}/family`, { scroll: false });
      }
      router.refresh();
    } catch (error) {
      if (!isBackendHttpError(error) || error.status >= 500) {
        console.error(error);
      }
      message.error(getBackendErrorMessage(error, copy.removeError));
    } finally {
      setDeletingId(null);
    }
  }

  if (!canManage) {
    return null;
  }

  return (
    <>
      <div className="rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface-tint)] p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--sm-text-muted)]">
              {resolvedTitle}
            </p>
            <p className="mt-2 text-sm leading-6 text-[var(--sm-text-secondary)]">
              {resolvedDescription}
            </p>
          </div>
          <Button type="primary" onClick={openCreate}>
            {resolvedCreateLabel}
          </Button>
        </div>

        <div className="mt-4 space-y-3">
          {familySummaries.length > 0 ? (
            familySummaries.map((family) => (
              <div
                key={family.id}
                className="flex flex-wrap items-start justify-between gap-3 rounded-[var(--sm-radius-sm)] border border-[var(--sm-border)] bg-[var(--sm-surface)] px-4 py-3"
              >
                <div className="min-w-0 flex-1">
                  <div
                    className="font-medium text-[var(--sm-text)]"
                    style={{ paddingLeft: `${family.depth * 1.25}rem` }}
                  >
                    {family.name}
                  </div>
                  {family.description ? (
                    <p className="mt-1 text-sm leading-6 text-[var(--sm-text-secondary)]">
                      {family.description}
                    </p>
                  ) : null}
                  {family.parentId ? (
                    <p className="mt-1 text-xs uppercase tracking-[0.14em] text-[var(--sm-text-muted)]">
                      {copy.parentPrefix}{" "}
                      {byId.get(family.parentId)
                        ? resolveFamilyName(byId.get(family.parentId) as ItemFamilyLike)
                        : copy.unknown}
                    </p>
                  ) : null}
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button onClick={() => openEdit(family.id)}>{copy.editButton}</Button>
                  <Popconfirm
                    title={formatMessage(copy.removeConfirmTitle, { name: family.name })}
                    description={
                      mode === "draft"
                        ? copy.removeConfirmDraftDesc
                        : copy.removeConfirmPersistedDesc
                    }
                    okText={copy.removeOkText}
                    okButtonProps={{ danger: true, loading: deletingId === family.id }}
                    onConfirm={() => void handleDelete(family.id)}
                  >
                    <Button danger loading={deletingId === family.id}>
                      {copy.removeButton}
                    </Button>
                  </Popconfirm>
                </div>
              </div>
            ))
          ) : (
            <div className="rounded-[var(--sm-radius-sm)] border border-dashed border-[var(--sm-border-strong)] bg-[var(--sm-surface-subtle)] px-4 py-6 text-sm leading-7 text-[var(--sm-text-secondary)]">
              {resolvedEmptyMessage}
            </div>
          )}
        </div>
      </div>

      <Modal
        open={editorOpen}
        title={editingFamilyId ? copy.editModalTitle : copy.addModalTitle}
        okText={editingFamilyId ? copy.saveChangesButton : copy.createFamilyButton}
        confirmLoading={submitting}
        destroyOnHidden
        onOk={() => void handleSubmit()}
        onCancel={closeEditor}
      >
        <Form form={form} layout="vertical">
          <Form.Item
            name="name"
            label={copy.nameLabel}
            rules={[{ required: true, message: copy.nameRequired }]}
          >
            <Input placeholder={copy.namePlaceholder} />
          </Form.Item>

          <Form.Item name="parent_pkey" label={copy.parentLabel}>
            <Select
              allowClear
              placeholder={copy.parentPlaceholder}
              options={parentOptions}
              showSearch={{ optionFilterProp: "label" }}
            />
          </Form.Item>

          <Form.Item name="description" label={copy.descriptionLabel}>
            <Input.TextArea
              rows={4}
              placeholder={copy.descriptionPlaceholder}
            />
          </Form.Item>
        </Form>
      </Modal>
    </>
  );
}
