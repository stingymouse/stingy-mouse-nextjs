"use client";

import React from "react";
import { useLocaleOrDefault } from "@/components/providers/locale-provider";
import { getAppMessages } from "@/i18n/get-app-messages";
import {
  Alert,
  App,
  Button,
  Input,
  Modal,
  Popconfirm,
  Space,
  Spin,
  Tree,
} from "antd";
import type { DataNode } from "antd/es/tree";
import { useAuth } from "@/components/providers/auth-provider";
import { canModerateEntities } from "@/lib/entity-management";
import { getBackendErrorMessage } from "@/lib/auth-backend-client";
import { getFamilies, getTaxonomyCategories, getEntityList } from "@/lib/stingy-mouse-api";
import type { EntityRecord } from "@/lib/stingy-mouse-api";
import {
  buildCategoryTree,
  buildFamilyTree,
  collectNodeIds,
  filterTree,
  findTaxonomyNode,
  taxonomyNodeKey,
} from "./taxonomy-tree.helpers";
import type { TaxonomyTreeNode } from "./taxonomy-tree.helpers";
import {
  createCategory,
  createFamily,
  deleteCategory,
  deleteFamily,
  updateCategory,
  updateFamily,
} from "@/lib/taxonomy-api";

type TaxonomyManagerProps = {
  kind: "family" | "category";
  /**
   * Embeds the manager inside another page (e.g. an admin tab): drops the
   * standalone <main> root and the title/description header while keeping
   * the management controls.
   */
  embedded?: boolean;
};

type EditorState = {
  mode: "create" | "edit";
  id?: string;
  name: string;
  description: string;
  brand: string | null;
  site: string | null;
  parentId: string | null;
};

function isGroupNode(node: TaxonomyTreeNode, kind: "family" | "category") {
  return kind === "family" && node.id.startsWith("brand-group:");
}

export function TaxonomyManager({
  kind,
  embedded = false,
}: TaxonomyManagerProps) {
  const auth = useAuth();
  const { message } = App.useApp();
  const canManage = canModerateEntities(auth.profile ?? {});

  const [records, setRecords] = React.useState<EntityRecord[]>([]);
  const [brands, setBrands] = React.useState<EntityRecord[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState<string | null>(null);
  const [searchValue, setSearchValue] = React.useState("");
  const [selectedId, setSelectedId] = React.useState<string | null>(null);
  const [userExpandedKeys, setUserExpandedKeys] = React.useState<React.Key[] | null>(null);
  const [editor, setEditor] = React.useState<EditorState | null>(null);
  const [saving, setSaving] = React.useState(false);
  const [actionError, setActionError] = React.useState<string | null>(null);

  const isFamily = kind === "family";
  const locale = useLocaleOrDefault();
  const messages = getAppMessages(locale).taxonomy;

  const title = isFamily ? messages.titleFamilies : messages.titleCategories;

  const load = React.useCallback(async () => {
    setLoading(true);
    setLoadError(null);

    try {
      if (isFamily) {
        const [families, firstBrandPage] = await Promise.all([
          getFamilies(),
          getEntityList("brand", 1),
        ]);
        const allBrands = [...firstBrandPage.items];
        const totalBrandCount = firstBrandPage.totalCount ?? allBrands.length;
        const pageSize = firstBrandPage.items.length;

        if (pageSize > 0 && allBrands.length < totalBrandCount) {
          const remainingPages = Math.min(
            Math.ceil(totalBrandCount / pageSize),
            20,
          );
          const extraPages = await Promise.all(
            Array.from({ length: remainingPages - 1 }, (_, index) =>
              getEntityList("brand", index + 2),
            ),
          );
          for (const page of extraPages) {
            allBrands.push(...page.items);
          }
        }

        setRecords(families);
        setBrands(allBrands);
      } else {
        setRecords(await getTaxonomyCategories());
      }
    } catch (error) {
      setLoadError(getBackendErrorMessage(error, messages.loadFailed));
    } finally {
      setLoading(false);
    }
  }, [isFamily, messages.loadFailed]);

  React.useEffect(() => {
    // Initial + refresh data fetch; setLoading mirrors the loading=true initial
    // state, so no extra render is triggered for the first pass.
    /* eslint-disable react-hooks/set-state-in-effect -- fetch-on-mount pattern */
    void load();
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [load]);

  const treeNodes = React.useMemo(() => {
    return isFamily ? buildFamilyTree(records, brands) : buildCategoryTree(records);
  }, [isFamily, records, brands]);

  const visibleNodes = React.useMemo(
    () => filterTree(treeNodes, searchValue),
    [treeNodes, searchValue],
  );

  const allVisibleKeys = React.useMemo(() => collectNodeIds(visibleNodes), [visibleNodes]);
  const expandedKeys = searchValue.trim()
    ? allVisibleKeys
    : (userExpandedKeys ?? allVisibleKeys);

  const selectedNode = React.useMemo(() => {
    if (!selectedId) {
      return null;
    }

    return findTaxonomyNode(treeNodes, selectedId);
  }, [treeNodes, selectedId]);

  function toDataNodes(nodes: TaxonomyTreeNode[]): DataNode[] {
    return nodes.map((node) => ({
      key: taxonomyNodeKey(node.id),
      title: isGroupNode(node, kind) ? (
        <span className="font-semibold">{node.name}</span>
      ) : (
        <span>
          {node.name}
          {typeof node.itemCount === "number" ? (
            <span className="ml-2 text-xs text-neutral-400">({node.itemCount})</span>
          ) : null}
        </span>
      ),
      selectable: !isGroupNode(node, kind),
      children: node.children.length ? toDataNodes(node.children) : undefined,
    }));
  }
  const openCreate = React.useCallback(
    (parentId: string | null) => {
      setActionError(null);
      const parentNode = parentId ? findTaxonomyNode(treeNodes, parentId) : null;
      const defaultBrand = isFamily
        ? (parentNode?.brand ?? (brands[0] ? String(brands[0].pkey) : null))
        : null;
      setEditor({
        mode: "create",
        name: "",
        description: "",
        brand: defaultBrand,
        site: !isFamily ? (parentNode?.site ?? null) : null,
        parentId,
      });
    },
    [brands, isFamily, treeNodes],
  );

  const openEdit = React.useCallback((node: TaxonomyTreeNode) => {
    setActionError(null);
    setEditor({
      mode: "edit",
      id: node.id,
      name: node.name,
      description: node.description ?? "",
      brand: node.brand ?? null,
      site: node.site ?? null,
      parentId: node.parentId ?? null,
    });
  }, []);

  const handleSave = React.useCallback(async () => {
    if (!editor) {
      return;
    }

    const name = editor.name.trim();
    if (!name) {
      setActionError(messages.nameRequired);
      return;
    }

    setSaving(true);
    setActionError(null);

    try {
      const description = editor.description.trim() || null;

      if (isFamily) {
        if (editor.mode === "create") {
          const brandId = typeof editor.brand === "string" ? editor.brand : null;
          if (!brandId) {
            setActionError(messages.brandRequired);
            return;
          }

          await createFamily({
            name,
            brand: brandId,
            parent_pkey: editor.parentId,
            description,
          });
        } else {
          await updateFamily({
            pkey: editor.id as string,
            name,
            parent_pkey: editor.parentId,
            description,
          });
        }
      } else if (editor.mode === "create") {
        await createCategory({
          name,
          parent_pkey: editor.parentId,
          ...(editor.site ? { site: editor.site } : {}),
        });
      } else {
        await updateCategory({
          pkey: editor.id as string,
          name,
          parent_pkey: editor.parentId,
          ...(editor.site ? { site: editor.site } : {}),
        });
      }

      message.success(editor.mode === "create" ? messages.created : messages.saved);
      setEditor(null);
      await load();
    } catch (error) {
      setActionError(getBackendErrorMessage(error, messages.saveFailed));
    } finally {
      setSaving(false);
    }
  }, [editor, isFamily, load, message, messages.brandRequired, messages.created, messages.nameRequired, messages.saveFailed, messages.saved]);

  const handleDelete = React.useCallback(
    async (node: TaxonomyTreeNode) => {
      setActionError(null);

      try {
        if (isFamily) {
          await deleteFamily(node.id);
        } else {
          await deleteCategory(node.id);
        }

        setSelectedId(null);
        message.success(messages.deleted);
        await load();
      } catch (error) {
        setActionError(getBackendErrorMessage(error, messages.deleteFailed));
      }
    },
    [isFamily, load, message, messages.deleted, messages.deleteFailed],
  );

  const parentLabel = React.useMemo(() => {
    if (!editor?.parentId) {
      return null;
    }

    const parent = findTaxonomyNode(treeNodes, editor.parentId);
    return parent?.name ?? editor.parentId;
  }, [editor, treeNodes]);
  return (
    <div
      className={
        embedded ? "w-full" : "mx-auto w-full max-w-5xl px-4 py-8"
      }
    >
      <header className="mb-4 flex flex-wrap items-center justify-between gap-3">
        {embedded ? null : (
          <div>
            <h1 className="text-2xl font-bold">{title}</h1>
            <p className="text-sm text-neutral-500">
              {canManage
                ? isFamily
                  ? messages.manageFamilies
                  : messages.manageCategories
                : isFamily
                  ? messages.browseFamilies
                  : messages.browseCategories}
            </p>
          </div>
        )}
        {canManage ? (
          <Button type="primary" onClick={() => openCreate(null)}>
            {isFamily ? messages.newFamily : messages.newCategory}
          </Button>
        ) : null}
      </header>

      {loadError ? (
        <Alert className="mb-4" type="error" message={loadError} showIcon />
      ) : null}
      {actionError && !editor ? (
        <Alert className="mb-4" type="error" message={actionError} showIcon />
      ) : null}

      <div className="grid gap-4 md:grid-cols-[1fr_280px]">
        <section
          aria-label={title}
          className="border border-[#d4f1f1] bg-[linear-gradient(180deg,#fdffff,#f2fbfb)] p-4"
        >
          <Input.Search
            placeholder={isFamily ? messages.searchFamilies : messages.searchCategories}
            aria-label={isFamily ? messages.searchFamilies : messages.searchCategories}
            allowClear
            value={searchValue}
            onChange={(event) => setSearchValue(event.target.value)}
            className="mb-3"
          />
          {loading ? (
            <Spin />
          ) : visibleNodes.length === 0 ? (
            <p className="text-sm text-neutral-500">
              {searchValue.trim() ? messages.noMatches : messages.emptyState}
            </p>
          ) : (
            <Tree
              blockNode
              treeData={toDataNodes(visibleNodes)}
              expandedKeys={expandedKeys}
              onExpand={(keys) => setUserExpandedKeys(keys)}
              selectedKeys={selectedId ? [taxonomyNodeKey(selectedId)] : []}
              onSelect={(keys) => {
                const key = keys[0];
                setSelectedId(
                  typeof key === "string" && key.startsWith("taxonomy:")
                    ? key.slice("taxonomy:".length)
                    : null,
                );
              }}
            />
          )}
        </section>
        <aside className="border border-[#d4f1f1] bg-[linear-gradient(180deg,#fdffff,#f2fbfb)] p-4">
          {selectedNode ? (
            <div className="space-y-3">
              <div>
                <h2 className="text-base font-semibold">{selectedNode.name}</h2>
                {selectedNode.description ? (
                  <p className="mt-1 text-sm text-neutral-600">{selectedNode.description}</p>
                ) : null}
                {typeof selectedNode.itemCount === "number" ? (
                  <p className="mt-1 text-xs text-neutral-500">
                    {selectedNode.itemCount} {selectedNode.itemCount === 1 ? messages.item : messages.items}
                  </p>
                ) : null}
              </div>
              {canManage ? (
                <Space direction="vertical" className="w-full">
                  <Button block onClick={() => openCreate(selectedNode.id)}>
                    {isFamily ? messages.addSubFamily : messages.addSubCategory}
                  </Button>
                  <Button block onClick={() => openEdit(selectedNode)}>
                    {messages.edit}
                  </Button>
                  <Popconfirm
                    title={messages.deleteConfirm.replace("{name}", selectedNode.name)}
                    onConfirm={() => void handleDelete(selectedNode)}
                    okText={messages.delete}
                    cancelText={messages.cancel}
                  >
                    <Button block danger>
                      {messages.delete}
                    </Button>
                  </Popconfirm>
                </Space>
              ) : null}
            </div>
          ) : (
            <p className="text-sm text-neutral-500">{messages.selectNode}</p>
          )}
        </aside>
      </div>
      <Modal
        open={Boolean(editor)}
        title={
          editor?.mode === "create"
            ? isFamily
              ? messages.newFamily
              : messages.newCategory
            : isFamily
              ? messages.editFamily
              : messages.editCategory
        }
        onCancel={() => setEditor(null)}
        onOk={() => void handleSave()}
        confirmLoading={saving}
        okText={messages.save}
        cancelText={messages.cancel}
        destroyOnHidden
      >
        {editor ? (
          <div className="space-y-3 pt-2">
            {parentLabel ? (
              <p className="text-xs text-neutral-500">
                {messages.under} <span className="font-medium">{parentLabel}</span>
              </p>
            ) : null}
            <div>
              <label
                htmlFor="taxonomy-editor-name"
                className="mb-1 block text-xs font-medium text-neutral-700"
              >
                {messages.namePlaceholder}
              </label>
              <Input
                id="taxonomy-editor-name"
                aria-label={messages.namePlaceholder}
                placeholder={messages.namePlaceholder}
                value={editor.name}
                onChange={(event) =>
                  setEditor((current) =>
                    current ? { ...current, name: event.target.value } : current,
                  )
                }
              />
            </div>
            {isFamily ? (
              <>
                <div>
                  <label
                    htmlFor="taxonomy-editor-description"
                    className="mb-1 block text-xs font-medium text-neutral-700"
                  >
                    Description
                  </label>
                  <Input.TextArea
                    id="taxonomy-editor-description"
                    aria-label={messages.descriptionOptional}
                    rows={3}
                    placeholder={messages.descriptionOptional}
                    value={editor.description}
                    onChange={(event) =>
                      setEditor((current) =>
                        current ? { ...current, description: event.target.value } : current,
                      )
                    }
                  />
                </div>
                {editor.mode === "create" ? (
                  <select
                    aria-label="Brand"
                    className="w-full rounded border border-neutral-300 px-2 py-1.5 text-sm"
                    value={editor.brand ?? ""}
                    onChange={(event) =>
                      setEditor((current) =>
                        current ? { ...current, brand: event.target.value || null } : current,
                      )
                    }
                  >
                    <option value="">{messages.pickBrand}</option>
                    {brands.map((brand) => (
                      <option key={String(brand.pkey)} value={String(brand.pkey)}>
                        {String(brand.name)}
                      </option>
                    ))}
                  </select>
                ) : null}
              </>
            ) : null}
            {actionError ? (
              <Alert type="error" message={actionError} showIcon />
            ) : null}
          </div>
        ) : null}
      </Modal>
    </div>
  );
}