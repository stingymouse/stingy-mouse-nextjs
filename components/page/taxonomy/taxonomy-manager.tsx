"use client";

import React from "react";
import { usePathname } from "next/navigation";
import {
  Alert,
  App,
  Button,
  Input,
  Modal,
  Pagination,
  Popconfirm,
  Select,
  Space,
  Spin,
  Tree,
} from "antd";
import type { DataNode } from "antd/es/tree";

import { AppButtonLink } from "@/components/page/shared/app-button-link";
import { CatalogRequestModal } from "@/components/page/request/catalog-request-modal";
import { EmptyStateCard } from "@/components/page/shared/empty-state-card";
import { EntityRatingListGrid } from "@/components/page/shared/entity-rating-list-grid";
import { useAuth } from "@/components/providers/auth-provider";
import { useLocaleOrDefault } from "@/components/providers/locale-provider";
import { formatMessage } from "@/i18n/format";
import { getAppMessages } from "@/i18n/get-app-messages";
import { getBackendErrorMessage } from "@/lib/auth-backend-client";
import { buildLoginHref } from "@/lib/auth-redirect";
import { canModerateEntities } from "@/lib/entity-management";
import {
  getEntityList,
  type EntityRecord,
} from "@/lib/stingy-mouse-api";
import {
  createCategory,
  createFamily,
  deleteCategory,
  deleteFamily,
  fetchCategoryItems,
  fetchFamilyItems,
  fetchTaxonomyCategories,
  fetchTaxonomyFamilies,
  updateCategory,
  updateFamily,
} from "@/lib/taxonomy-api";
import {
  buildCategoryTree,
  buildFamilyTree,
  collectNodeIds,
  countUniqueTaxonomyItems,
  filterTree,
  findTaxonomyNode,
  findTaxonomyPath,
  taxonomyNodeKey,
  type TaxonomyTreeNode,
} from "./taxonomy-tree.helpers";

type TaxonomyManagerProps = {
  kind: "family" | "category";
  /**
   * Embeds the manager inside another page (e.g. an admin tab): drops the
   * standalone header and item browser while keeping management controls.
   */
  embedded?: boolean;
};

type EditorState = {
  mode: "create" | "edit";
  id?: string;
  name: string;
  description: string;
  brand: string | null;
  parentId: string | null;
};

type TaxonomySortKey = "created_at" | "updated_at" | "name";

const TAXONOMY_ITEMS_PAGE_SIZE = 24;

function isGroupNode(node: TaxonomyTreeNode, kind: "family" | "category") {
  return kind === "family" && node.id.startsWith("brand-group:");
}

function readInitialSelectionParam(paramName: "cid" | "fid"): string | null {
  if (typeof window === "undefined") {
    return null;
  }
  const value = new URLSearchParams(window.location.search).get(paramName);
  return value && value.trim() ? value.trim() : null;
}

function syncSelectionUrlParam(
  paramName: "cid" | "fid",
  nodeId: string | null,
) {
  if (typeof window === "undefined") {
    return;
  }
  const url = new URL(window.location.href);
  if (nodeId) {
    url.searchParams.set(paramName, nodeId);
  } else {
    url.searchParams.delete(paramName);
  }
  const nextPath = `${url.pathname}${url.search}${url.hash}`;
  window.history.replaceState(null, "", nextPath);
}

export function TaxonomyManager({
  kind,
  embedded = false,
}: TaxonomyManagerProps) {
  const auth = useAuth();
  const pathname = usePathname();
  const { message } = App.useApp();
  const isFamily = kind === "family";
  const urlParamName: "cid" | "fid" = isFamily ? "fid" : "cid";
  const isAuthenticated = Boolean(auth.user || auth.profile);
  const canManage = canModerateEntities(auth.profile ?? {});
  const showGlobalExplorer = !embedded;

  const [records, setRecords] = React.useState<EntityRecord[]>([]);
  const [brands, setBrands] = React.useState<EntityRecord[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState<string | null>(null);
  const [searchValue, setSearchValue] = React.useState("");
  const [selectedId, setSelectedId] = React.useState<string | null>(() =>
    showGlobalExplorer ? readInitialSelectionParam(urlParamName) : null,
  );
  const [selectedBrandGroupId, setSelectedBrandGroupId] = React.useState<
    string | null
  >(null);
  const [userExpandedKeys, setUserExpandedKeys] = React.useState<React.Key[] | null>(
    null,
  );
  const [editor, setEditor] = React.useState<EditorState | null>(null);
  const [requestModal, setRequestModal] = React.useState<{
    mode: "add" | "change";
    targetName?: string;
    targetContext?: string;
  } | null>(null);
  const [saving, setSaving] = React.useState(false);
  const [actionError, setActionError] = React.useState<string | null>(null);

  const [taxonomyItemsState, setTaxonomyItemsState] = React.useState<{
    requestKey: string;
    items: EntityRecord[];
    totalCount: number | null;
    error: string | null;
  } | null>(null);
  const [taxonomyItemsPage, setTaxonomyItemsPage] = React.useState(1);
  const [taxonomyItemsSort, setTaxonomyItemsSort] =
    React.useState<TaxonomySortKey>("created_at");

  const locale = useLocaleOrDefault();
  const appMessages = getAppMessages(locale);
  const messages = appMessages.taxonomy;

  const title = isFamily ? messages.titleFamilies : messages.titleCategories;

  const load = React.useCallback(async () => {
    if (!isAuthenticated) {
      setRecords([]);
      setBrands([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setLoadError(null);

    try {
      if (isFamily) {
        const [families, firstBrandPage] = await Promise.all([
          fetchTaxonomyFamilies(),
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
        setRecords(await fetchTaxonomyCategories());
      }
    } catch (error) {
      setLoadError(getBackendErrorMessage(error, messages.loadFailed));
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, isFamily, messages.loadFailed]);

  React.useEffect(() => {
    if (auth.loading) {
      return;
    }
    /* eslint-disable react-hooks/set-state-in-effect -- fetch-on-mount pattern */
    void load();
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [auth.loading, load]);

  const treeNodes = React.useMemo(() => {
    return isFamily ? buildFamilyTree(records, brands) : buildCategoryTree(records);
  }, [isFamily, records, brands]);

  const totalTaxonomyItems = React.useMemo(
    () => countUniqueTaxonomyItems(treeNodes),
    [treeNodes],
  );

  const visibleNodes = React.useMemo(
    () => filterTree(treeNodes, searchValue),
    [treeNodes, searchValue],
  );

  const allVisibleKeys = React.useMemo(
    () => collectNodeIds(visibleNodes),
    [visibleNodes],
  );
  const selectedPath = React.useMemo(() => {
    if (!selectedId) {
      return [];
    }
    return findTaxonomyPath(treeNodes, selectedId);
  }, [treeNodes, selectedId]);

  const defaultExpandedKeys = React.useMemo(() => {
    if (isFamily && embedded) {
      return allVisibleKeys;
    }
    if (isFamily) {
      return selectedPath.length > 0
        ? selectedPath.map((node) => taxonomyNodeKey(node.id))
        : allVisibleKeys;
    }
    return selectedPath.map((node) => taxonomyNodeKey(node.id));
  }, [allVisibleKeys, embedded, isFamily, selectedPath]);

  const expandedKeys = searchValue.trim()
    ? allVisibleKeys
    : (userExpandedKeys ?? defaultExpandedKeys);

  const selectedNode = React.useMemo(() => {
    if (!selectedId) {
      return null;
    }
    const found = findTaxonomyNode(treeNodes, selectedId);
    return found && !isGroupNode(found, kind) ? found : null;
  }, [kind, treeNodes, selectedId]);

  const activeBrandGroup = React.useMemo(() => {
    if (!isFamily || !selectedBrandGroupId) {
      return null;
    }
    return (
      treeNodes.find((group) => group.id === selectedBrandGroupId) ?? null
    );
  }, [isFamily, selectedBrandGroupId, treeNodes]);

  const selectNode = React.useCallback(
    (nextId: string | null) => {
      setSelectedId(nextId);
      setTaxonomyItemsPage(1);
      if (nextId) {
        setSelectedBrandGroupId(null);
      }
      if (showGlobalExplorer) {
        syncSelectionUrlParam(urlParamName, nextId);
      }
      if (nextId) {
        const pathKeys = findTaxonomyPath(treeNodes, nextId).map((node) =>
          taxonomyNodeKey(node.id),
        );
        setUserExpandedKeys((prev) =>
          prev ? Array.from(new Set([...prev, ...pathKeys])) : pathKeys,
        );
      }
    },
    [showGlobalExplorer, treeNodes, urlParamName],
  );

  const selectBrandGroup = React.useCallback(
    (groupId: string | null) => {
      setSelectedId(null);
      setSelectedBrandGroupId(groupId);
      setTaxonomyItemsPage(1);
      if (showGlobalExplorer) {
        syncSelectionUrlParam(urlParamName, null);
      }
      if (groupId) {
        const groupKey = taxonomyNodeKey(groupId);
        setUserExpandedKeys((prev) =>
          prev ? Array.from(new Set([...prev, groupKey])) : [groupKey],
        );
      }
    },
    [showGlobalExplorer, urlParamName],
  );

  const activeItemsRequestKey =
    showGlobalExplorer && isAuthenticated && selectedNode
      ? `${kind}:${selectedNode.id}:${taxonomyItemsPage}:${taxonomyItemsSort}`
      : null;

  React.useEffect(() => {
    if (!activeItemsRequestKey || !selectedNode) {
      return;
    }

    let cancelled = false;
    const desc = taxonomyItemsSort !== "name";
    const promise = isFamily
      ? fetchFamilyItems({
          familyId: selectedNode.id,
          page: taxonomyItemsPage,
          pageSize: TAXONOMY_ITEMS_PAGE_SIZE,
          orderBy: taxonomyItemsSort,
          desc,
        })
      : fetchCategoryItems({
          categoryId: selectedNode.id,
          page: taxonomyItemsPage,
          pageSize: TAXONOMY_ITEMS_PAGE_SIZE,
          orderBy: taxonomyItemsSort,
          desc,
        });

    promise
      .then((result) => {
        if (cancelled) {
          return;
        }
        setTaxonomyItemsState({
          requestKey: activeItemsRequestKey,
          items: result.items,
          totalCount: result.totalCount,
          error: null,
        });
      })
      .catch((error) => {
        if (cancelled) {
          return;
        }
        setTaxonomyItemsState({
          requestKey: activeItemsRequestKey,
          items: [],
          totalCount: null,
          error: getBackendErrorMessage(
            error,
            isFamily ? messages.familyItemsLoadFailed : messages.itemsLoadFailed,
          ),
        });
      });

    return () => {
      cancelled = true;
    };
  }, [
    activeItemsRequestKey,
    isFamily,
    messages.familyItemsLoadFailed,
    messages.itemsLoadFailed,
    selectedNode,
    taxonomyItemsPage,
    taxonomyItemsSort,
  ]);

  const currentItemsState =
    activeItemsRequestKey &&
    taxonomyItemsState?.requestKey === activeItemsRequestKey
      ? taxonomyItemsState
      : null;
  const taxonomyItemsLoading = Boolean(
    activeItemsRequestKey && currentItemsState === null,
  );
  const taxonomyItems = currentItemsState?.items ?? [];
  const taxonomyItemsTotal = currentItemsState?.totalCount ?? null;
  const taxonomyItemsError = currentItemsState?.error ?? null;

  function toDataNodes(nodes: TaxonomyTreeNode[]): DataNode[] {
    return nodes.map((node) => {
      const displayCount = node.totalItemCount ?? node.itemCount;
      const groupNode = isGroupNode(node, kind);

      return {
        key: taxonomyNodeKey(node.id),
        title: groupNode ? (
          <span className="font-semibold">
            {node.name}
            {typeof displayCount === "number" ? (
              <span className="sm-numeral ml-2 text-xs font-normal text-[var(--sm-text-muted)]">
                ({displayCount})
              </span>
            ) : null}
          </span>
        ) : (
          <span>
            {node.name}
            {typeof displayCount === "number" ? (
              <span className="sm-numeral ml-2 text-xs text-[var(--sm-text-muted)]">
                ({displayCount})
              </span>
            ) : null}
          </span>
        ),
        selectable: !groupNode,
        children: node.children.length ? toDataNodes(node.children) : undefined,
      };
    });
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
        });
      } else {
        await updateCategory({
          pkey: editor.id as string,
          name,
          parent_pkey: editor.parentId,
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
  }, [
    editor,
    isFamily,
    load,
    message,
    messages.brandRequired,
    messages.created,
    messages.nameRequired,
    messages.saveFailed,
    messages.saved,
  ]);

  const handleDelete = React.useCallback(
    async (node: TaxonomyTreeNode) => {
      setActionError(null);

      try {
        if (isFamily) {
          await deleteFamily(node.id);
        } else {
          await deleteCategory(node.id);
        }

        selectNode(null);
        message.success(messages.deleted);
        await load();
      } catch (error) {
        setActionError(getBackendErrorMessage(error, messages.deleteFailed));
      }
    },
    [isFamily, load, message, messages.deleted, messages.deleteFailed, selectNode],
  );

  const parentLabel = React.useMemo(() => {
    if (!editor?.parentId) {
      return null;
    }

    const parent = findTaxonomyNode(treeNodes, editor.parentId);
    return parent?.name ?? editor.parentId;
  }, [editor, treeNodes]);

  // Guests cannot view app-wide item categories or item families.
  if (auth.loading) {
    return (
      <div
        className={
          embedded
            ? "flex w-full justify-center py-10"
            : "mx-auto flex w-full max-w-5xl justify-center px-4 py-16"
        }
      >
        <Spin />
      </div>
    );
  }

  if (!isAuthenticated) {
    const fallbackPath = isFamily ? "/item-families" : "/item-categories";
    const loginHref = buildLoginHref(pathname || fallbackPath);
    return (
      <div
        className={
          embedded ? "w-full py-6" : "mx-auto w-full max-w-2xl px-4 py-12"
        }
      >
        <EmptyStateCard
          action={
            <AppButtonLink href={loginHref} type="primary" size="large">
              {messages.categorySignInCta}
            </AppButtonLink>
          }
        >
          <h1 className="text-lg font-semibold text-[var(--sm-text)]">
            {isFamily
              ? messages.familySignInTitle
              : messages.categorySignInTitle}
          </h1>
          <p className="mt-2 text-sm text-[var(--sm-text-secondary)]">
            {isFamily
              ? messages.familySignInDescription
              : messages.categorySignInDescription}
          </p>
        </EmptyStateCard>
      </div>
    );
  }

  const allExpanded =
    allVisibleKeys.length > 0 && expandedKeys.length >= allVisibleKeys.length;
  const selectedDisplayCount = selectedNode
    ? (selectedNode.totalItemCount ?? selectedNode.itemCount)
    : undefined;
  const allRootLabel = isFamily ? messages.allFamilies : messages.allCategories;

  return (
    <div
      className={
        embedded
          ? "w-full"
          : "mx-auto w-full max-w-7xl px-4 py-8"
      }
    >
      <header className="mb-4 flex flex-wrap items-center justify-between gap-3">
        {embedded ? null : (
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="m-0 text-2xl font-bold text-[var(--sm-text)]">
                {title}
              </h1>
              {typeof totalTaxonomyItems === "number" ? (
                <span className="sm-numeral inline-flex rounded-[var(--sm-radius-pill)] bg-[var(--sm-surface-tint)] px-2.5 py-0.5 text-xs font-bold text-[var(--sm-link)]">
                  {formatMessage(messages.totalItemsSummary, {
                    count: totalTaxonomyItems.toLocaleString(),
                  })}
                </span>
              ) : null}
            </div>
            <p className="mt-1 mb-0 text-sm text-[var(--sm-text-muted)]">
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
        ) : !embedded ? (
          <Button
            onClick={() =>
              setRequestModal({
                mode: "add",
              })
            }
          >
            {isFamily
              ? appMessages.request.requestFamily
              : appMessages.request.requestCategory}
          </Button>
        ) : null}
      </header>

      {loadError ? (
        <Alert className="mb-4" type="error" title={loadError} showIcon />
      ) : null}
      {actionError && !editor ? (
        <Alert className="mb-4" type="error" title={actionError} showIcon />
      ) : null}

      <div
        className={
          showGlobalExplorer
            ? "grid gap-5 lg:grid-cols-[20rem_minmax(0,1fr)]"
            : "grid gap-4 md:grid-cols-[1fr_280px]"
        }
      >
        <section aria-label={title} className="sm-card min-w-0 p-4">
          <div className="mb-3 flex items-center gap-2">
            <Input.Search
              placeholder={
                isFamily ? messages.searchFamilies : messages.searchCategories
              }
              aria-label={
                isFamily ? messages.searchFamilies : messages.searchCategories
              }
              allowClear
              value={searchValue}
              onChange={(event) => setSearchValue(event.target.value)}
            />
          </div>
          {treeNodes.length > 0 ? (
            <div className="mb-2 flex items-center justify-between text-xs">
              {(selectedNode || activeBrandGroup) && showGlobalExplorer ? (
                <button
                  type="button"
                  onClick={() => selectBrandGroup(null)}
                  className="cursor-pointer font-semibold text-[var(--sm-link)] hover:underline"
                >
                  ← {allRootLabel}
                </button>
              ) : (
                <span />
              )}
              <button
                type="button"
                onClick={() =>
                  setUserExpandedKeys(allExpanded ? [] : allVisibleKeys)
                }
                className="cursor-pointer font-semibold text-[var(--sm-link)] hover:underline"
              >
                {allExpanded ? messages.collapseAll : messages.expandAll}
              </button>
            </div>
          ) : null}
          {loading ? (
            <Spin />
          ) : visibleNodes.length === 0 ? (
            <p className="text-sm text-[var(--sm-text-muted)]">
              {searchValue.trim() ? messages.noMatches : messages.emptyState}
            </p>
          ) : (
            <div
              className={
                showGlobalExplorer
                  ? "lg:max-h-[44rem] lg:overflow-y-auto lg:pr-1"
                  : undefined
              }
            >
              <Tree
                blockNode
                treeData={toDataNodes(visibleNodes)}
                expandedKeys={expandedKeys}
                onExpand={(keys) => setUserExpandedKeys(keys)}
                selectedKeys={selectedId ? [taxonomyNodeKey(selectedId)] : []}
                onSelect={(keys) => {
                  const key = keys[0];
                  const nextId =
                    typeof key === "string" && key.startsWith("taxonomy:")
                      ? key.slice("taxonomy:".length)
                      : null;
                  selectNode(nextId);
                }}
              />
            </div>
          )}
        </section>

        {showGlobalExplorer ? (
          <section className="sm-card min-w-0 p-5">
            {selectedNode ? (
              <div className="space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--sm-border-subtle)] pb-4">
                  <div className="min-w-0 space-y-1">
                    <nav
                      aria-label={title}
                      className="flex flex-wrap items-center gap-1.5 text-xs text-[var(--sm-text-muted)]"
                    >
                      <button
                        type="button"
                        onClick={() => selectBrandGroup(null)}
                        className="cursor-pointer font-medium text-[var(--sm-link)] hover:underline"
                      >
                        {allRootLabel}
                      </button>
                      {selectedPath.map((crumb, index) => (
                        <React.Fragment key={crumb.id}>
                          <span aria-hidden="true">/</span>
                          {index < selectedPath.length - 1 ? (
                            <button
                              type="button"
                              onClick={() =>
                                isGroupNode(crumb, kind)
                                  ? selectBrandGroup(crumb.id)
                                  : selectNode(crumb.id)
                              }
                              className="cursor-pointer font-medium text-[var(--sm-link)] hover:underline"
                            >
                              {crumb.name}
                            </button>
                          ) : (
                            <span className="font-semibold text-[var(--sm-text)]">
                              {crumb.name}
                            </span>
                          )}
                        </React.Fragment>
                      ))}
                    </nav>

                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="m-0 text-xl font-bold text-[var(--sm-text)]">
                        {selectedNode.name}
                      </h2>
                      {typeof (taxonomyItemsTotal ?? selectedDisplayCount) ===
                      "number" ? (
                        <span className="sm-numeral inline-flex rounded-[var(--sm-radius-pill)] bg-[var(--sm-surface-tint)] px-2.5 py-0.5 text-xs font-bold text-[var(--sm-link)]">
                          {taxonomyItemsTotal ?? selectedDisplayCount}{" "}
                          {(taxonomyItemsTotal ?? selectedDisplayCount) === 1
                            ? messages.item
                            : messages.items}
                        </span>
                      ) : null}
                    </div>
                    {selectedNode.description ? (
                      <p className="m-0 text-sm text-[var(--sm-text-secondary)]">
                        {selectedNode.description}
                      </p>
                    ) : null}
                    <p className="m-0 text-xs text-[var(--sm-text-muted)]">
                      {isFamily
                        ? messages.itemsInFamily
                        : messages.itemsAcrossAllSites}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Select
                      aria-label={messages.sortLabel}
                      value={taxonomyItemsSort}
                      onChange={(value) => {
                        setTaxonomyItemsSort(value);
                        setTaxonomyItemsPage(1);
                      }}
                      options={[
                        { value: "created_at", label: messages.sortNewest },
                        { value: "updated_at", label: messages.sortUpdated },
                        { value: "name", label: messages.sortName },
                      ]}
                      className="min-w-[10.5rem]"
                    />
                    {canManage ? (
                      <>
                        <Button onClick={() => openCreate(selectedNode.id)}>
                          {isFamily
                            ? messages.addSubFamily
                            : messages.addSubCategory}
                        </Button>
                        <Button onClick={() => openEdit(selectedNode)}>
                          {messages.edit}
                        </Button>
                        <Popconfirm
                          title={messages.deleteConfirm.replace(
                            "{name}",
                            selectedNode.name,
                          )}
                          onConfirm={() => void handleDelete(selectedNode)}
                          okText={messages.delete}
                          cancelText={messages.cancel}
                        >
                          <Button danger>{messages.delete}</Button>
                        </Popconfirm>
                      </>
                    ) : (
                      <Button
                        onClick={() =>
                          setRequestModal({
                            mode: "change",
                            targetName: selectedNode.name,
                            targetContext: selectedPath
                              .map((crumb) => crumb.name)
                              .join(" / "),
                          })
                        }
                      >
                        {appMessages.request.requestChange}
                      </Button>
                    )}
                  </div>
                </div>

                {selectedNode.children.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {selectedNode.children.map((child) => (
                      <button
                        key={child.id}
                        type="button"
                        onClick={() => selectNode(child.id)}
                        className="cursor-pointer rounded-[var(--sm-radius-pill)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] px-3 py-1 text-xs font-medium text-[var(--sm-text-secondary)] transition hover:border-[var(--sm-brand-500)] hover:text-[var(--sm-link)]"
                      >
                        {child.name}
                        {typeof (child.totalItemCount ?? child.itemCount) ===
                        "number" ? (
                          <span className="sm-numeral ml-1.5 text-[var(--sm-text-muted)]">
                            ({child.totalItemCount ?? child.itemCount})
                          </span>
                        ) : null}
                      </button>
                    ))}
                  </div>
                ) : null}

                {taxonomyItemsError ? (
                  <Alert type="error" title={taxonomyItemsError} showIcon />
                ) : taxonomyItemsLoading ? (
                  <div
                    role="status"
                    aria-label={messages.loadingItems}
                    className="flex items-center justify-center py-12"
                  >
                    <Spin />
                  </div>
                ) : taxonomyItems.length > 0 ? (
                  <>
                    <EntityRatingListGrid
                      items={taxonomyItems}
                      kind="item"
                      emptyImageLabel={appMessages.search.noImage}
                    />
                    {taxonomyItemsTotal !== null &&
                    taxonomyItemsTotal > TAXONOMY_ITEMS_PAGE_SIZE ? (
                      <div className="flex justify-center pt-2">
                        <Pagination
                          current={taxonomyItemsPage}
                          pageSize={TAXONOMY_ITEMS_PAGE_SIZE}
                          total={taxonomyItemsTotal}
                          showSizeChanger={false}
                          onChange={(nextPage) => setTaxonomyItemsPage(nextPage)}
                        />
                      </div>
                    ) : null}
                  </>
                ) : (
                  <EmptyStateCard>
                    {isFamily ? messages.noFamilyItems : messages.noCategoryItems}
                  </EmptyStateCard>
                )}
              </div>
            ) : loading ? (
              <div className="flex items-center justify-center py-12">
                <Spin />
              </div>
            ) : activeBrandGroup ? (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--sm-border-subtle)] pb-3">
                  <div>
                    <button
                      type="button"
                      onClick={() => selectBrandGroup(null)}
                      className="cursor-pointer text-xs font-semibold text-[var(--sm-link)] hover:underline"
                    >
                      ← {messages.allFamilies}
                    </button>
                    <div className="mt-1 flex flex-wrap items-center gap-2">
                      <h2 className="m-0 text-xl font-bold text-[var(--sm-text)]">
                        {activeBrandGroup.name}
                      </h2>
                      {typeof activeBrandGroup.totalItemCount === "number" ? (
                        <span className="sm-numeral inline-flex rounded-[var(--sm-radius-pill)] bg-[var(--sm-surface-tint)] px-2.5 py-0.5 text-xs font-bold text-[var(--sm-link)]">
                          {activeBrandGroup.totalItemCount}{" "}
                          {activeBrandGroup.totalItemCount === 1
                            ? messages.item
                            : messages.items}
                        </span>
                      ) : null}
                    </div>
                  </div>
                </div>
                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  {activeBrandGroup.children.map((familyNode) => {
                    const count =
                      familyNode.totalItemCount ?? familyNode.itemCount ?? 0;
                    return (
                      <button
                        key={familyNode.id}
                        type="button"
                        onClick={() => selectNode(familyNode.id)}
                        className="group flex cursor-pointer flex-col justify-between gap-2 rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface)] p-4 text-left transition hover:-translate-y-0.5 hover:border-[var(--sm-brand-500)] hover:shadow-xs"
                      >
                        <span className="text-sm font-semibold text-[var(--sm-text)] group-hover:text-[var(--sm-link)]">
                          {familyNode.name}
                        </span>
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--sm-text-muted)]">
                          <span className="sm-numeral font-semibold text-[var(--sm-link)]">
                            {count}{" "}
                            {count === 1 ? messages.item : messages.items}
                          </span>
                          {familyNode.children.length > 0 ? (
                            <span className="sm-numeral">
                              {formatMessage(messages.subfamiliesCount, {
                                count: familyNode.children.length,
                              })}
                            </span>
                          ) : null}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : treeNodes.length > 0 ? (
              <div className="space-y-4">
                <div>
                  <h2 className="m-0 text-lg font-semibold text-[var(--sm-text)]">
                    {isFamily
                      ? messages.topLevelFamilies
                      : messages.topLevelCategories}
                  </h2>
                  <p className="mt-1 mb-0 text-sm text-[var(--sm-text-muted)]">
                    {isFamily
                      ? messages.topLevelFamiliesHint
                      : messages.topLevelHint}
                  </p>
                </div>
                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  {treeNodes.map((root) => {
                    const count = root.totalItemCount ?? root.itemCount ?? 0;
                    return (
                      <button
                        key={root.id}
                        type="button"
                        onClick={() =>
                          isGroupNode(root, kind)
                            ? selectBrandGroup(root.id)
                            : selectNode(root.id)
                        }
                        className="group flex cursor-pointer flex-col justify-between gap-2 rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface)] p-4 text-left transition hover:-translate-y-0.5 hover:border-[var(--sm-brand-500)] hover:shadow-xs"
                      >
                        <span className="text-sm font-semibold text-[var(--sm-text)] group-hover:text-[var(--sm-link)]">
                          {root.name}
                        </span>
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--sm-text-muted)]">
                          <span className="sm-numeral font-semibold text-[var(--sm-link)]">
                            {count}{" "}
                            {count === 1 ? messages.item : messages.items}
                          </span>
                          {root.children.length > 0 ? (
                            <span className="sm-numeral">
                              {formatMessage(
                                isFamily
                                  ? messages.familiesCount
                                  : messages.subcategoriesCount,
                                { count: root.children.length },
                              )}
                            </span>
                          ) : null}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              <EmptyStateCard>{messages.emptyState}</EmptyStateCard>
            )}
          </section>
        ) : (
          <aside className="sm-card p-4">
            {selectedNode ? (
              <div className="space-y-3">
                <div>
                  <h2 className="text-base font-semibold text-[var(--sm-text)]">
                    {selectedNode.name}
                  </h2>
                  {selectedNode.description ? (
                    <p className="mt-1 text-sm text-[var(--sm-text-secondary)]">
                      {selectedNode.description}
                    </p>
                  ) : null}
                  {typeof selectedDisplayCount === "number" ? (
                    <p className="mt-1 text-xs text-[var(--sm-text-muted)]">
                      {selectedDisplayCount}{" "}
                      {selectedDisplayCount === 1 ? messages.item : messages.items}
                    </p>
                  ) : null}
                </div>
                {canManage ? (
                  <Space orientation="vertical" className="w-full">
                    <Button block onClick={() => openCreate(selectedNode.id)}>
                      {isFamily ? messages.addSubFamily : messages.addSubCategory}
                    </Button>
                    <Button block onClick={() => openEdit(selectedNode)}>
                      {messages.edit}
                    </Button>
                    <Popconfirm
                      title={messages.deleteConfirm.replace(
                        "{name}",
                        selectedNode.name,
                      )}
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
              <p className="text-sm text-[var(--sm-text-muted)]">
                {messages.selectNode}
              </p>
            )}
          </aside>
        )}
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
              <p className="text-xs text-[var(--sm-text-muted)]">
                {messages.under}{" "}
                <span className="font-medium text-[var(--sm-text)]">
                  {parentLabel}
                </span>
              </p>
            ) : null}
            <div>
              <label
                htmlFor="taxonomy-editor-name"
                className="mb-1 block text-xs font-medium text-[var(--sm-text-secondary)]"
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
                    className="mb-1 block text-xs font-medium text-[var(--sm-text-secondary)]"
                  >
                    {messages.descriptionLabel}
                  </label>
                  <Input.TextArea
                    id="taxonomy-editor-description"
                    aria-label={messages.descriptionOptional}
                    rows={3}
                    placeholder={messages.descriptionOptional}
                    value={editor.description}
                    onChange={(event) =>
                      setEditor((current) =>
                        current
                          ? { ...current, description: event.target.value }
                          : current,
                      )
                    }
                  />
                </div>
                {editor.mode === "create" ? (
                  <select
                    aria-label={messages.brandAria}
                    className="w-full rounded border border-[var(--sm-border)] bg-[var(--sm-surface)] px-2 py-1.5 text-sm text-[var(--sm-text)]"
                    value={editor.brand ?? ""}
                    onChange={(event) =>
                      setEditor((current) =>
                        current
                          ? { ...current, brand: event.target.value || null }
                          : current,
                      )
                    }
                  >
                    <option value="">{messages.pickBrand}</option>
                    {brands.map((brand) => (
                      <option
                        key={String(brand.pkey)}
                        value={String(brand.pkey)}
                      >
                        {String(brand.name)}
                      </option>
                    ))}
                  </select>
                ) : null}
              </>
            ) : null}
            {actionError ? (
              <Alert type="error" title={actionError} showIcon />
            ) : null}
          </div>
        ) : null}
      </Modal>
      {requestModal ? (
        <CatalogRequestModal
          open
          onClose={() => setRequestModal(null)}
          initialType={isFamily ? "family" : "category"}
          mode={requestModal.mode}
          targetName={requestModal.targetName}
          targetContext={requestModal.targetContext}
        />
      ) : null}
    </div>
  );
}
