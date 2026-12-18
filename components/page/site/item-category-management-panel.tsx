"use client";

import React from "react";
import {
  App as AntdApp,
  Button,
  Form,
  Input,
  Modal,
  Popconfirm,
  Select,
} from "antd";
import { useRouter } from "next/navigation";

import { buildAllCategoriesHref } from "@/components/page/site/site-category-section.helpers";
import { useAuth } from "@/components/providers/auth-provider";
import {
  fetchBackendWithAuth,
  getBackendErrorMessage,
  isBackendHttpError,
} from "@/lib/auth-backend-client";
import { canModerateEntities } from "@/lib/entity-management";
import {
  EntityRecord,
  resolveEntityId,
  resolveEntityTitle,
} from "@/lib/stingy-mouse-api";

type CategorySummary = {
  id: string;
  name: string;
  parentId: string | null;
  depth: number;
};

type CategoryFormValues = {
  name: string;
  parent_pkey?: string;
};

type ItemCategoryManagementPanelProps = {
  siteId?: string | null;
  categories: EntityRecord[];
  selectedCategoryId?: string | null;
  title?: string;
  description?: string;
  emptyMessage?: string;
  createLabel?: string;
};

function readParentId(category: EntityRecord) {
  const value = category.parent_pkey;
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function buildCategorySummaries(categories: EntityRecord[]) {
  const byId = new Map<string, EntityRecord>();
  const uniqueCategories: EntityRecord[] = [];

  for (const category of categories) {
    const id = resolveEntityId(category);
    if (!id || byId.has(id)) {
      continue;
    }
    byId.set(id, category);
    uniqueCategories.push(category);
  }

  const childrenByParent = new Map<string | null, string[]>();
  const rootIds: string[] = [];

  for (const category of uniqueCategories) {
    const id = resolveEntityId(category);
    const rawParentId = readParentId(category);
    const parentId = rawParentId && byId.has(rawParentId) ? rawParentId : null;

    if (!parentId) {
      rootIds.push(id);
      continue;
    }

    const siblings = childrenByParent.get(parentId);
    if (siblings) {
      siblings.push(id);
    } else {
      childrenByParent.set(parentId, [id]);
    }
  }

  const ordered: CategorySummary[] = [];

  const visit = (id: string, depth: number, ancestors: Set<string>) => {
    const category = byId.get(id);
    if (!category || ancestors.has(id)) {
      return;
    }

    const nextAncestors = new Set(ancestors);
    nextAncestors.add(id);
    const rawParentId = readParentId(category);

    ordered.push({
      id,
      name: resolveEntityTitle(category, "Category"),
      parentId: rawParentId && byId.has(rawParentId) ? rawParentId : null,
      depth,
    });

    for (const childId of childrenByParent.get(id) ?? []) {
      visit(childId, depth + 1, nextAncestors);
    }
  };

  for (const rootId of rootIds) {
    visit(rootId, 0, new Set());
  }

  return { ordered, byId };
}

function buildDescendantIds(categories: EntityRecord[], categoryId: string) {
  const ids = new Set<string>();
  const childrenByParent = new Map<string, string[]>();

  for (const category of categories) {
    const id = resolveEntityId(category);
    if (!id || ids.has(id)) {
      continue;
    }
    ids.add(id);

    const parentId = readParentId(category);
    if (!parentId) {
      continue;
    }

    const siblings = childrenByParent.get(parentId);
    if (siblings) {
      siblings.push(id);
    } else {
      childrenByParent.set(parentId, [id]);
    }
  }

  const descendantIds = new Set<string>();
  const collect = (id: string) => {
    for (const childId of childrenByParent.get(id) ?? []) {
      if (descendantIds.has(childId)) {
        continue;
      }
      descendantIds.add(childId);
      collect(childId);
    }
  };
  collect(categoryId);

  return descendantIds;
}

export function ItemCategoryManagementPanel({
  siteId = null,
  categories,
  selectedCategoryId = null,
  title = "Category management",
  description = "Add, rename, reorganize, or remove categories for this site.",
  emptyMessage = "No categories are available for this site yet.",
  createLabel = "Add category",
}: ItemCategoryManagementPanelProps) {
  const auth = useAuth();
  const router = useRouter();
  const { message } = AntdApp.useApp();
  const [form] = Form.useForm<CategoryFormValues>();
  const [editorOpen, setEditorOpen] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const submitInFlightRef = React.useRef(false);
  const [deletingId, setDeletingId] = React.useState<string | null>(null);
  const [editingCategoryId, setEditingCategoryId] = React.useState<string | null>(
    null,
  );
  const canManage = canModerateEntities(auth.profile);

  const { ordered: categorySummaries, byId } = React.useMemo(
    () => buildCategorySummaries(categories),
    [categories],
  );

  const parentOptions = React.useMemo(() => {
    const excludedIds = editingCategoryId
      ? buildDescendantIds(categories, editingCategoryId)
      : new Set<string>();
    if (editingCategoryId) {
      excludedIds.add(editingCategoryId);
    }

    return categorySummaries
      .filter((category) => !excludedIds.has(category.id))
      .map((category) => ({
        value: category.id,
        label: `${"— ".repeat(category.depth)}${category.name}`,
      }));
  }, [categories, categorySummaries, editingCategoryId]);

  const closeEditor = React.useCallback(() => {
    setEditorOpen(false);
    setEditingCategoryId(null);
    form.resetFields();
  }, [form]);

  const openCreate = React.useCallback(() => {
    form.resetFields();
    setEditingCategoryId(null);
    setEditorOpen(true);
  }, [form]);

  const openEdit = React.useCallback(
    (categoryId: string) => {
      const category = categories.find(
        (entry) => resolveEntityId(entry) === categoryId,
      );
      form.setFieldsValue({
        name: category ? resolveEntityTitle(category, "") : "",
        parent_pkey: category ? readParentId(category) ?? undefined : undefined,
      });
      setEditingCategoryId(categoryId);
      setEditorOpen(true);
    },
    [categories, form],
  );

  const handleSubmit = React.useCallback(async () => {
    if (submitInFlightRef.current) {
      return;
    }

    let values: CategoryFormValues;
    try {
      values = await form.validateFields();
    } catch {
      return;
    }

    const effectivePkey = editingCategoryId;
    submitInFlightRef.current = true;
    setSubmitting(true);

    try {
      await fetchBackendWithAuth("/category", {
        method: effectivePkey ? "PUT" : "POST",
        body: JSON.stringify({
          pkey: effectivePkey,
          site: siteId,
          name: values.name.trim(),
          parent_pkey: values.parent_pkey || "",
        }),
      });

      message.success(effectivePkey ? "Category updated." : "Category created.");
      closeEditor();
      router.refresh();
    } catch (error) {
      if (!isBackendHttpError(error) || error.status >= 500) {
        console.error(error);
      }
      message.error(getBackendErrorMessage(error, "We couldn't save that category."));
    } finally {
      submitInFlightRef.current = false;
      setSubmitting(false);
    }
  }, [closeEditor, editingCategoryId, form, message, router, siteId]);

  const handleDelete = React.useCallback(
    async (categoryId: string) => {
      setDeletingId(categoryId);

      try {
        await fetchBackendWithAuth(`/category/${encodeURIComponent(categoryId)}`, {
          method: "DELETE",
        });

        message.success("Category removed.");
        if (selectedCategoryId === categoryId && siteId) {
          router.push(buildAllCategoriesHref(siteId), { scroll: false });
        }
        router.refresh();
      } catch (error) {
        if (!isBackendHttpError(error) || error.status >= 500) {
          console.error(error);
        }
        message.error(getBackendErrorMessage(error, "We couldn't remove that category."));
      } finally {
        setDeletingId(null);
      }
    },
    [message, router, selectedCategoryId, siteId],
  );

  if (!canManage) {
    return null;
  }

  return (
    <>
      <div className="border border-[#d4f1f1] bg-[linear-gradient(180deg,#fdffff,#f2fbfb)] p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#5f99a0]">
              {title}
            </p>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              {description}
            </p>
          </div>
          <Button type="primary" onClick={openCreate}>
            {createLabel}
          </Button>
        </div>

        <div className="mt-4 space-y-3">
          {categorySummaries.length > 0 ? (
            categorySummaries.map((category) => (
              <div
                key={category.id}
                className="flex flex-wrap items-start justify-between gap-3 border border-[#d7eded] bg-white px-4 py-3"
              >
                <div className="min-w-0 flex-1">
                  <div
                    className="font-medium text-slate-900"
                    style={{ paddingLeft: `${category.depth * 1.25}rem` }}
                  >
                    {category.name}
                  </div>
                  {category.parentId ? (
                    <p className="mt-1 text-xs uppercase tracking-[0.14em] text-[#6c98a0]">
                      Parent:{" "}
                      {byId.get(category.parentId)
                        ? resolveEntityTitle(
                            byId.get(category.parentId) as EntityRecord,
                            "Category",
                          )
                        : "Unknown"}
                    </p>
                  ) : null}
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button onClick={() => openEdit(category.id)}>Edit</Button>
                  <Popconfirm
                    title={`Remove ${category.name}?`}
                    description="Child categories will be moved to the top level."
                    okText="Remove category"
                    okButtonProps={{
                      danger: true,
                      loading: deletingId === category.id,
                    }}
                    onConfirm={() => void handleDelete(category.id)}
                  >
                    <Button danger loading={deletingId === category.id}>
                      Remove
                    </Button>
                  </Popconfirm>
                </div>
              </div>
            ))
          ) : (
            <div className="border border-dashed border-[#cfeaea] bg-[#f7fcfc] px-4 py-6 text-sm leading-7 text-slate-600">
              {emptyMessage}
            </div>
          )}
        </div>
      </div>

      <Modal
        open={editorOpen}
        title={editingCategoryId ? "Edit category" : "Add category"}
        okText={editingCategoryId ? "Save changes" : "Create category"}
        confirmLoading={submitting}
        destroyOnHidden
        onOk={() => void handleSubmit()}
        onCancel={closeEditor}
      >
        <Form form={form} layout="vertical">
          <Form.Item
            name="name"
            label="Category name"
            rules={[{ required: true, message: "Category name is required." }]}
          >
            <Input placeholder="Deals" />
          </Form.Item>

          <Form.Item name="parent_pkey" label="Parent category">
            <Select
              allowClear
              placeholder="Top-level category"
              options={parentOptions}
              showSearch={{ optionFilterProp: "label" }}
            />
          </Form.Item>
        </Form>
      </Modal>
    </>
  );
}