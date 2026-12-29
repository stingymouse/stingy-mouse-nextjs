"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { LeftOutlined, RightOutlined } from "@ant-design/icons";
import {
  Alert,
  App,
  AutoComplete,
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

import { CatalogRequestModal } from "@/components/page/request/catalog-request-modal";
import { AppButtonLink } from "@/components/page/shared/app-button-link";
import { EmptyStateCard } from "@/components/page/shared/empty-state-card";
import { EntityRatingListGrid } from "@/components/page/shared/entity-rating-list-grid";
import { PageIntro } from "@/components/page/shared/page-intro";
import { useAuth } from "@/components/providers/auth-provider";
import { useLocaleOrDefault } from "@/components/providers/locale-provider";
import { formatMessage } from "@/i18n/format";
import { getAppMessages } from "@/i18n/get-app-messages";
import { getBackendErrorMessage } from "@/lib/auth-backend-client";
import { buildLoginHref } from "@/lib/auth-redirect";
import { canModerateEntities } from "@/lib/entity-management";
import type { EntityRecord } from "@/lib/stingy-mouse-api";
import {
  createFamily,
  deleteFamily,
  fetchFamilyBrands,
  fetchFamilyDetail,
  fetchFamilyItems,
  fetchTaxonomyFamilies,
  updateFamily,
  type FamilyBrandSummary,
} from "@/lib/taxonomy-api";
import {
  buildBrandFamiliesTree,
  collectNodeIds,
  countUniqueTaxonomyItems,
  filterTree,
  findTaxonomyNode,
  findTaxonomyPath,
  taxonomyNodeKey,
  type TaxonomyTreeNode,
} from "./taxonomy-tree.helpers";

type FamilyTaxonomyManagerProps = {
  embedded?: boolean;
};

type FamilyEditorState = {
  mode: "create" | "edit";
  id?: string;
  name: string;
  description: string;
  brand: string | null;
  brandInput: string;
  parentId: string | null;
};

type TaxonomySortKey = "created_at" | "updated_at" | "name";

const BRANDS_PAGE_SIZE = 30;
const MODAL_BRAND_AUTOCOMPLETE_LIMIT = 10;
const TAXONOMY_ITEMS_PAGE_SIZE = 24;
const BRAND_SEARCH_DEBOUNCE_MS = 180;

function readUrlParam(paramName: "bid" | "fid"): string | null {
  if (typeof window === "undefined") {
    return null;
  }
  const value = new URLSearchParams(window.location.search).get(paramName);
  return value && value.trim() ? value.trim() : null;
}

function syncFamilyUrlParams(brandId: string | null, familyId: string | null) {
  if (typeof window === "undefined") {
    return;
  }
  const url = new URL(window.location.href);
  if (brandId) {
    url.searchParams.set("bid", brandId);
  } else {
    url.searchParams.delete("bid");
  }
  if (familyId) {
    url.searchParams.set("fid", familyId);
  } else {
    url.searchParams.delete("fid");
  }
  const nextPath = `${url.pathname}${url.search}${url.hash}`;
  window.history.replaceState(null, "", nextPath);
}

function mergeBrandSummaries(
  existing: FamilyBrandSummary[],
  incoming: FamilyBrandSummary[],
): FamilyBrandSummary[] {
  const map = new Map<string, FamilyBrandSummary>();
  for (const brand of existing) {
    map.set(brand.pkey, brand);
  }
  for (const brand of incoming) {
    map.set(brand.pkey, brand);
  }
  return [...map.values()];
}

export function FamilyTaxonomyManager({
  embedded = false,
}: FamilyTaxonomyManagerProps) {
  const auth = useAuth();
  const pathname = usePathname();
  const { message } = App.useApp();
  const isAuthenticated = Boolean(auth.user || auth.profile);
  const canManage = canModerateEntities(auth.profile ?? {});
  const showGlobalExplorer = !embedded;

  const locale = useLocaleOrDefault();
  const appMessages = getAppMessages(locale);
  const messages = appMessages.taxonomy;

  // Level 1: Brands (paginated + server-searched)
  const [brandSearchInput, setBrandSearchInput] = React.useState("");
  const [brandSearchQuery, setBrandSearchQuery] = React.useState("");
  const [brandsVersion, setBrandsVersion] = React.useState(0);
  const [brandsState, setBrandsState] = React.useState<{
    requestKey: string;
    brands: FamilyBrandSummary[];
    totalCount: number;
    error: string | null;
  } | null>(null);
  const [loadingMoreBrands, setLoadingMoreBrands] = React.useState(false);

  // Level 2: Selected brand + lazily loaded per-brand family cache
  const [selectedBrand, setSelectedBrand] =
    React.useState<FamilyBrandSummary | null>(null);
  const [initialBrandId, setInitialBrandId] = React.useState<string | null>(
    () => (showGlobalExplorer && !readUrlParam("fid") ? readUrlParam("bid") : null),
  );
  const [familySearch, setFamilySearch] = React.useState("");
  const [selectedFamilyId, setSelectedFamilyId] = React.useState<string | null>(
    null,
  );
  const [userExpandedKeys, setUserExpandedKeys] = React.useState<
    React.Key[] | null
  >(null);
  const [familiesCache, setFamiliesCache] = React.useState<
    Record<
      string,
      { records: EntityRecord[]; version: number; error: string | null }
    >
  >({});
  const [brandVersions, setBrandVersions] = React.useState<
    Record<string, number>
  >({});

  // Moderator editor & member request state
  const [editor, setEditor] = React.useState<FamilyEditorState | null>(null);
  const [modalBrands, setModalBrands] = React.useState<FamilyBrandSummary[]>(
    [],
  );
  const [modalBrandsLoading, setModalBrandsLoading] = React.useState(false);
  const modalBrandSearchTimerRef = React.useRef<number | null>(null);
  const [requestModal, setRequestModal] = React.useState<{
    mode: "add" | "change";
    targetName?: string;
    targetContext?: string;
  } | null>(null);
  const [saving, setSaving] = React.useState(false);
  const [actionError, setActionError] = React.useState<string | null>(null);

  // Selected family's paginated items
  const [taxonomyItemsState, setTaxonomyItemsState] = React.useState<{
    requestKey: string;
    items: EntityRecord[];
    totalCount: number | null;
    error: string | null;
  } | null>(null);
  const [taxonomyItemsPage, setTaxonomyItemsPage] = React.useState(1);
  const [taxonomyItemsSort, setTaxonomyItemsSort] =
    React.useState<TaxonomySortKey>("created_at");

  // Debounce non-empty Level 1 brand searches
  React.useEffect(() => {
    const trimmed = brandSearchInput.trim();
    if (!trimmed) {
      return;
    }
    const timer = window.setTimeout(() => {
      setBrandSearchQuery(trimmed);
    }, BRAND_SEARCH_DEBOUNCE_MS);
    return () => window.clearTimeout(timer);
  }, [brandSearchInput]);

  // Fetch Level 1 brands page 1 whenever search query or version changes
  const brandsRequestKey =
    !auth.loading && isAuthenticated
      ? `${brandSearchQuery}::${brandsVersion}`
      : null;

  React.useEffect(() => {
    if (!brandsRequestKey) {
      return;
    }

    let cancelled = false;
    fetchFamilyBrands({
      search: brandSearchQuery || undefined,
      offset: 0,
      num: BRANDS_PAGE_SIZE,
    })
      .then((result) => {
        if (cancelled) {
          return;
        }
        setBrandsState({
          requestKey: brandsRequestKey,
          brands: result.brands,
          totalCount: result.totalCount,
          error: null,
        });
      })
      .catch((error) => {
        if (cancelled) {
          return;
        }
        setBrandsState({
          requestKey: brandsRequestKey,
          brands: [],
          totalCount: 0,
          error: getBackendErrorMessage(error, messages.loadFailed),
        });
      });

    return () => {
      cancelled = true;
    };
  }, [brandSearchQuery, brandsRequestKey, messages.loadFailed]);

  const currentBrandsState =
    brandsRequestKey && brandsState?.requestKey === brandsRequestKey
      ? brandsState
      : null;
  const brandsLoading = Boolean(
    brandsRequestKey && currentBrandsState === null,
  );
  const brands = React.useMemo(
    () => currentBrandsState?.brands ?? [],
    [currentBrandsState],
  );
  const brandsTotalCount = currentBrandsState?.totalCount ?? null;
  const brandsError = currentBrandsState?.error ?? null;

  // Deep-link hydration on mount (?fid=...)
  const deepLinkHandledRef = React.useRef(false);
  React.useEffect(() => {
    if (
      auth.loading ||
      !isAuthenticated ||
      !showGlobalExplorer ||
      deepLinkHandledRef.current
    ) {
      return;
    }

    const initialFid = readUrlParam("fid");
    if (!initialFid) {
      return;
    }

    deepLinkHandledRef.current = true;
    let cancelled = false;
    fetchFamilyDetail(initialFid)
      .then((detail) => {
        if (cancelled || !detail?.brand) {
          return;
        }
        const brandSummary: FamilyBrandSummary = detail.Brand
          ? {
              pkey: detail.Brand.pkey,
              name: detail.Brand.name,
              image: detail.Brand.image,
              familyCount: 1,
            }
          : {
              pkey: detail.brand,
              name: detail.brand,
              familyCount: 1,
            };
        setSelectedBrand(brandSummary);
        setSelectedFamilyId(detail.pkey);
      })
      .catch(() => {
        // Ignore invalid deep-link id and stay on Level 1 brands
      });

    return () => {
      cancelled = true;
    };
  }, [auth.loading, isAuthenticated, showGlobalExplorer]);

  // Keep selectedBrand metadata synced when Level 1 brand list refreshes
  const activeBrand = React.useMemo(() => {
    if (selectedBrand) {
      return (
        brands.find((entry) => entry.pkey === selectedBrand.pkey) ??
        selectedBrand
      );
    }
    if (initialBrandId) {
      return brands.find((entry) => entry.pkey === initialBrandId) ?? null;
    }
    return null;
  }, [brands, initialBrandId, selectedBrand]);

  // Level 2: Lazily load families ONLY for the active brand (cached per brand)
  const activeBrandId = activeBrand?.pkey ?? null;
  const activeBrandVersion = activeBrandId
    ? (brandVersions[activeBrandId] ?? 0)
    : 0;
  const cachedBrandFamilies = activeBrandId
    ? familiesCache[activeBrandId]
    : undefined;
  const needsBrandFamiliesFetch = Boolean(
    !auth.loading &&
      isAuthenticated &&
      activeBrandId &&
      (!cachedBrandFamilies ||
        cachedBrandFamilies.version !== activeBrandVersion),
  );

  React.useEffect(() => {
    if (!needsBrandFamiliesFetch || !activeBrandId) {
      return;
    }

    let cancelled = false;
    const requestedVersion = activeBrandVersion;

    fetchTaxonomyFamilies(activeBrandId)
      .then((records) => {
        if (cancelled) {
          return;
        }
        setFamiliesCache((prev) => ({
          ...prev,
          [activeBrandId]: {
            records,
            version: requestedVersion,
            error: null,
          },
        }));
      })
      .catch((error) => {
        if (cancelled) {
          return;
        }
        setFamiliesCache((prev) => ({
          ...prev,
          [activeBrandId]: {
            records: [],
            version: requestedVersion,
            error: getBackendErrorMessage(error, messages.loadFailed),
          },
        }));
      });

    return () => {
      cancelled = true;
    };
  }, [
    activeBrandId,
    activeBrandVersion,
    messages.loadFailed,
    needsBrandFamiliesFetch,
  ]);

  const brandFamiliesLoading = needsBrandFamiliesFetch;
  const brandFamiliesError =
    !brandFamiliesLoading && cachedBrandFamilies?.error
      ? cachedBrandFamilies.error
      : null;
  const activeBrandRecords = React.useMemo(
    () =>
      !brandFamiliesLoading && cachedBrandFamilies
        ? cachedBrandFamilies.records
        : [],
    [brandFamiliesLoading, cachedBrandFamilies],
  );

  const brandFamilyTree = React.useMemo(
    () => buildBrandFamiliesTree(activeBrandRecords),
    [activeBrandRecords],
  );

  const brandTotalItems = React.useMemo(
    () => countUniqueTaxonomyItems(brandFamilyTree),
    [brandFamilyTree],
  );

  const visibleFamilyNodes = React.useMemo(
    () => filterTree(brandFamilyTree, familySearch),
    [brandFamilyTree, familySearch],
  );

  const allVisibleFamilyKeys = React.useMemo(
    () => collectNodeIds(visibleFamilyNodes),
    [visibleFamilyNodes],
  );

  const selectedFamilyPath = React.useMemo(() => {
    if (!selectedFamilyId) {
      return [];
    }
    return findTaxonomyPath(brandFamilyTree, selectedFamilyId);
  }, [brandFamilyTree, selectedFamilyId]);

  const defaultExpandedKeys = React.useMemo(() => {
    if (selectedFamilyPath.length > 0) {
      return selectedFamilyPath.map((node) => taxonomyNodeKey(node.id));
    }
    return allVisibleFamilyKeys;
  }, [allVisibleFamilyKeys, selectedFamilyPath]);

  const expandedKeys = familySearch.trim()
    ? allVisibleFamilyKeys
    : (userExpandedKeys ?? defaultExpandedKeys);

  const selectedFamilyNode = React.useMemo(() => {
    if (!selectedFamilyId) {
      return null;
    }
    return findTaxonomyNode(brandFamilyTree, selectedFamilyId);
  }, [brandFamilyTree, selectedFamilyId]);

  // Selection handlers
  const handleSelectBrand = React.useCallback(
    (brand: FamilyBrandSummary) => {
      setInitialBrandId(null);
      setSelectedBrand(brand);
      setSelectedFamilyId(null);
      setFamilySearch("");
      setUserExpandedKeys(null);
      setTaxonomyItemsPage(1);
      if (showGlobalExplorer) {
        syncFamilyUrlParams(brand.pkey, null);
      }
    },
    [showGlobalExplorer],
  );

  const handleClearBrand = React.useCallback(() => {
    setInitialBrandId(null);
    setSelectedBrand(null);
    setSelectedFamilyId(null);
    setFamilySearch("");
    setUserExpandedKeys(null);
    setTaxonomyItemsPage(1);
    if (showGlobalExplorer) {
      syncFamilyUrlParams(null, null);
    }
  }, [showGlobalExplorer]);

  const handleSelectFamily = React.useCallback(
    (nextId: string | null) => {
      setSelectedFamilyId(nextId);
      setTaxonomyItemsPage(1);
      if (showGlobalExplorer) {
        syncFamilyUrlParams(activeBrandId, nextId);
      }
      if (nextId) {
        const pathKeys = findTaxonomyPath(brandFamilyTree, nextId).map((node) =>
          taxonomyNodeKey(node.id),
        );
        setUserExpandedKeys((prev) =>
          prev ? Array.from(new Set([...prev, ...pathKeys])) : pathKeys,
        );
      }
    },
    [activeBrandId, brandFamilyTree, showGlobalExplorer],
  );

  const handleLoadMoreBrands = React.useCallback(async () => {
    if (loadingMoreBrands || !brandsRequestKey) {
      return;
    }
    setLoadingMoreBrands(true);
    try {
      const result = await fetchFamilyBrands({
        search: brandSearchQuery || undefined,
        offset: brands.length,
        num: BRANDS_PAGE_SIZE,
      });
      setBrandsState((prev) => {
        if (!prev || prev.requestKey !== brandsRequestKey) {
          return prev;
        }
        return {
          ...prev,
          brands: mergeBrandSummaries(prev.brands, result.brands),
          totalCount: result.totalCount,
        };
      });
    } catch (error) {
      message.error(getBackendErrorMessage(error, messages.loadFailed));
    } finally {
      setLoadingMoreBrands(false);
    }
  }, [
    brandSearchQuery,
    brands.length,
    brandsRequestKey,
    loadingMoreBrands,
    message,
    messages.loadFailed,
  ]);

  // Fetch paginated items for the selected family
  const activeItemsRequestKey =
    showGlobalExplorer && isAuthenticated && selectedFamilyNode
      ? `family:${selectedFamilyNode.id}:${taxonomyItemsPage}:${taxonomyItemsSort}`
      : null;

  React.useEffect(() => {
    if (!activeItemsRequestKey || !selectedFamilyNode) {
      return;
    }

    let cancelled = false;
    const desc = taxonomyItemsSort !== "name";

    fetchFamilyItems({
      familyId: selectedFamilyNode.id,
      page: taxonomyItemsPage,
      pageSize: TAXONOMY_ITEMS_PAGE_SIZE,
      orderBy: taxonomyItemsSort,
      desc,
    })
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
          error: getBackendErrorMessage(error, messages.familyItemsLoadFailed),
        });
      });

    return () => {
      cancelled = true;
    };
  }, [
    activeItemsRequestKey,
    messages.familyItemsLoadFailed,
    selectedFamilyNode,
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

  // Moderator modal brand autocomplete (queries on input, including brands with 0 families)
  const loadModalBrands = React.useCallback(async (search: string) => {
    const trimmed = search.trim();
    if (!trimmed) {
      setModalBrands([]);
      setModalBrandsLoading(false);
      return;
    }
    setModalBrandsLoading(true);
    try {
      const result = await fetchFamilyBrands({
        search: trimmed,
        offset: 0,
        num: MODAL_BRAND_AUTOCOMPLETE_LIMIT,
        includeEmpty: true,
      });
      setModalBrands(result.brands);
    } catch {
      setModalBrands([]);
    } finally {
      setModalBrandsLoading(false);
    }
  }, []);

  React.useEffect(() => {
    return () => {
      if (modalBrandSearchTimerRef.current !== null) {
        window.clearTimeout(modalBrandSearchTimerRef.current);
      }
    };
  }, []);

  const handleModalBrandInputChange = React.useCallback(
    (value: string) => {
      setEditor((current) =>
        current
          ? {
              ...current,
              brandInput: value,
              brand: null,
            }
          : current,
      );
      if (modalBrandSearchTimerRef.current !== null) {
        window.clearTimeout(modalBrandSearchTimerRef.current);
      }
      if (!value.trim()) {
        setModalBrands([]);
        setModalBrandsLoading(false);
        return;
      }
      modalBrandSearchTimerRef.current = window.setTimeout(() => {
        void loadModalBrands(value);
      }, BRAND_SEARCH_DEBOUNCE_MS);
    },
    [loadModalBrands],
  );

  const openCreate = React.useCallback(
    (parentId: string | null) => {
      setActionError(null);
      const parentNode = parentId
        ? findTaxonomyNode(brandFamilyTree, parentId)
        : null;
      const defaultBrandId = parentNode?.brand ?? activeBrand?.pkey ?? null;
      const defaultBrandName =
        defaultBrandId && activeBrand?.pkey === defaultBrandId
          ? activeBrand.name
          : (brands.find((entry) => entry.pkey === defaultBrandId)?.name ?? "");

      setModalBrands([]);
      setModalBrandsLoading(false);
      setEditor({
        mode: "create",
        name: "",
        description: "",
        brand: defaultBrandId,
        brandInput: defaultBrandName,
        parentId,
      });
    },
    [activeBrand, brandFamilyTree, brands],
  );

  const openEdit = React.useCallback(
    (node: TaxonomyTreeNode) => {
      setActionError(null);
      setEditor({
        mode: "edit",
        id: node.id,
        name: node.name,
        description: node.description ?? "",
        brand: node.brand ?? null,
        brandInput: activeBrand?.name ?? "",
        parentId: node.parentId ?? null,
      });
    },
    [activeBrand],
  );

  const refreshBrandData = React.useCallback(
    (targetBrandId: string | null) => {
      setBrandsVersion((prev) => prev + 1);
      if (targetBrandId) {
        setBrandVersions((prev) => ({
          ...prev,
          [targetBrandId]: (prev[targetBrandId] ?? 0) + 1,
        }));
      }
    },
    [],
  );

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
      let targetBrandId = editor.brand ?? activeBrandId;

      if (editor.mode === "create") {
        const brandId =
          typeof editor.brand === "string" && editor.brand.trim()
            ? editor.brand.trim()
            : null;
        if (!brandId) {
          setActionError(messages.brandRequired);
          return;
        }
        targetBrandId = brandId;

        await createFamily({
          name,
          brand: brandId,
          parent_pkey: editor.parentId,
          description,
        });

        // Switch into the created family's brand so the moderator immediately sees it
        if (!activeBrand || activeBrand.pkey !== brandId) {
          const pickedBrand =
            modalBrands.find((b) => b.pkey === brandId) ??
            brands.find((b) => b.pkey === brandId) ?? {
              pkey: brandId,
              name: editor.brandInput.trim() || brandId,
              familyCount: 1,
            };
          setSelectedBrand(pickedBrand);
          setSelectedFamilyId(null);
          if (showGlobalExplorer) {
            syncFamilyUrlParams(pickedBrand.pkey, null);
          }
        }
      } else {
        await updateFamily({
          pkey: editor.id as string,
          name,
          parent_pkey: editor.parentId,
          description,
        });
      }

      message.success(
        editor.mode === "create" ? messages.created : messages.saved,
      );
      setEditor(null);
      refreshBrandData(targetBrandId);
    } catch (error) {
      setActionError(getBackendErrorMessage(error, messages.saveFailed));
    } finally {
      setSaving(false);
    }
  }, [
    activeBrand,
    activeBrandId,
    brands,
    editor,
    message,
    messages.brandRequired,
    messages.created,
    messages.nameRequired,
    messages.saveFailed,
    messages.saved,
    modalBrands,
    refreshBrandData,
    showGlobalExplorer,
  ]);

  const handleDelete = React.useCallback(
    async (node: TaxonomyTreeNode) => {
      setActionError(null);
      try {
        await deleteFamily(node.id);
        handleSelectFamily(null);
        message.success(messages.deleted);
        refreshBrandData(node.brand ?? activeBrandId);
      } catch (error) {
        setActionError(getBackendErrorMessage(error, messages.deleteFailed));
      }
    },
    [
      activeBrandId,
      handleSelectFamily,
      message,
      messages.deleted,
      messages.deleteFailed,
      refreshBrandData,
    ],
  );

  const parentLabel = React.useMemo(() => {
    if (!editor?.parentId) {
      return null;
    }
    const parent = findTaxonomyNode(brandFamilyTree, editor.parentId);
    return parent?.name ?? editor.parentId;
  }, [brandFamilyTree, editor]);

  function toDataNodes(nodes: TaxonomyTreeNode[]): DataNode[] {
    return nodes.map((node) => {
      const displayCount = node.totalItemCount ?? node.itemCount;
      return {
        key: taxonomyNodeKey(node.id),
        title: (
          <span>
            {node.name}
            {typeof displayCount === "number" ? (
              <span className="sm-numeral ml-2 text-xs text-[var(--sm-text-muted)]">
                ({displayCount})
              </span>
            ) : null}
          </span>
        ),
        children: node.children.length ? toDataNodes(node.children) : undefined,
      };
    });
  }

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
    const loginHref = buildLoginHref(pathname || "/item-families");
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
            {messages.familySignInTitle}
          </h1>
          <p className="mt-2 text-sm text-[var(--sm-text-secondary)]">
            {messages.familySignInDescription}
          </p>
        </EmptyStateCard>
      </div>
    );
  }

  const allExpanded =
    allVisibleFamilyKeys.length > 0 &&
    expandedKeys.length >= allVisibleFamilyKeys.length;
  const selectedDisplayCount = selectedFamilyNode
    ? (selectedFamilyNode.totalItemCount ?? selectedFamilyNode.itemCount)
    : undefined;
  const hasMoreBrands =
    brandsTotalCount !== null && brands.length < brandsTotalCount;

  const primaryAction = canManage ? (
    <Button type="primary" onClick={() => openCreate(null)}>
      {messages.newFamily}
    </Button>
  ) : !embedded ? (
    <Button
      onClick={() =>
        setRequestModal({
          mode: "add",
        })
      }
    >
      {appMessages.request.requestFamily}
    </Button>
  ) : null;

  const pageDescription = canManage
    ? messages.manageFamilies
    : messages.browseFamilies;

  const modalBrandOptions = modalBrands.map((brand) => ({
    value: brand.name,
    label: brand.name,
    brandId: brand.pkey,
  }));

  return (
    <section className={embedded ? "w-full" : "space-y-6"}>
      {embedded ? (
        primaryAction ? (
          <header className="mb-4 flex flex-wrap items-center justify-end gap-3">
            {primaryAction}
          </header>
        ) : null
      ) : (
        <PageIntro
          eyebrow={messages.familyEyebrow}
          title={messages.titleFamilies}
          subtitle={
            typeof brandsTotalCount === "number" && !brandSearchQuery ? (
              <span className="sm-numeral inline-flex rounded-[var(--sm-radius-pill)] bg-[var(--sm-surface-tint)] px-2.5 py-0.5 text-xs font-bold text-[var(--sm-link)]">
                {formatMessage(messages.brandsCount, {
                  count: brandsTotalCount.toLocaleString(),
                })}
              </span>
            ) : undefined
          }
          description={pageDescription}
          aside={primaryAction ?? undefined}
          compact
        />
      )}

      {brandsError ? (
        <Alert className="mb-4" type="error" title={brandsError} showIcon />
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
        {/* Left 2-Level Navigator: Level 1 (Brands) -> Level 2 (Brand's Item Families) */}
        <section
          aria-label={
            activeBrand ? activeBrand.name : messages.brandsTitle
          }
          className="sm-card min-w-0 p-4"
        >
          {!activeBrand ? (
            /* LEVEL 1: Brands */
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-[0.06em] text-[var(--sm-text-muted)]">
                  {messages.brandsTitle}
                </span>
                {typeof brandsTotalCount === "number" ? (
                  <span className="sm-numeral rounded-[var(--sm-radius-pill)] bg-[var(--sm-surface-subtle)] px-2 py-0.5 text-xs font-medium text-[var(--sm-text-muted)]">
                    {brandsTotalCount.toLocaleString()}
                  </span>
                ) : null}
              </div>

              <Input.Search
                placeholder={messages.searchBrands}
                aria-label={messages.searchBrands}
                allowClear
                value={brandSearchInput}
                onChange={(event) => {
                  const next = event.target.value;
                  setBrandSearchInput(next);
                  if (!next.trim()) {
                    setBrandSearchQuery("");
                  }
                }}
                onSearch={(value) => {
                  const trimmed = value.trim();
                  setBrandSearchInput(value);
                  setBrandSearchQuery(trimmed);
                }}
              />

              {brandsLoading ? (
                <div
                  role="status"
                  aria-label={messages.loadingBrands}
                  className="flex justify-center py-8"
                >
                  <Spin />
                </div>
              ) : brands.length === 0 ? (
                <p className="text-sm text-[var(--sm-text-muted)]">
                  {brandSearchQuery ? messages.noMatches : messages.emptyState}
                </p>
              ) : (
                <div
                  className={
                    showGlobalExplorer
                      ? "space-y-1 lg:max-h-[42rem] lg:overflow-y-auto lg:pr-1"
                      : "max-h-[34rem] space-y-1 overflow-y-auto pr-1"
                  }
                >
                  <ul className="m-0 list-none space-y-1 p-0">
                    {brands.map((brand) => (
                      <li key={brand.pkey}>
                        <button
                          type="button"
                          onClick={() => handleSelectBrand(brand)}
                          className="group flex w-full cursor-pointer items-center justify-between gap-2 rounded-[var(--sm-radius-sm)] px-2.5 py-2 text-left text-sm text-[var(--sm-text)] transition hover:bg-[var(--sm-surface-subtle)] hover:text-[var(--sm-link)]"
                        >
                          <span className="truncate font-medium">
                            {brand.name}
                          </span>
                          <span className="flex shrink-0 items-center gap-1.5 text-xs text-[var(--sm-text-muted)]">
                            <span className="sm-numeral">
                              ({brand.familyCount})
                            </span>
                            <RightOutlined
                              aria-hidden="true"
                              className="text-[10px] transition-transform group-hover:translate-x-0.5"
                            />
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                  {hasMoreBrands ? (
                    <div className="pt-2">
                      <Button
                        block
                        size="small"
                        loading={loadingMoreBrands}
                        onClick={() => void handleLoadMoreBrands()}
                      >
                        {messages.loadMoreBrands}
                      </Button>
                    </div>
                  ) : null}
                </div>
              )}
            </div>
          ) : (
            /* LEVEL 2: Selected Brand's Item Families */
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2 border-b border-[var(--sm-border-subtle)] pb-2.5">
                <button
                  type="button"
                  onClick={handleClearBrand}
                  className="inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-[var(--sm-link)] hover:underline"
                >
                  <LeftOutlined aria-hidden="true" className="text-[10px]" />
                  {messages.allBrands}
                </button>
                <span className="sm-numeral rounded-[var(--sm-radius-pill)] bg-[var(--sm-surface-tint)] px-2 py-0.5 text-xs font-semibold text-[var(--sm-link)]">
                  {formatMessage(messages.familiesCount, {
                    count: activeBrandRecords.length || activeBrand.familyCount,
                  })}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2">
                <h2 className="m-0 truncate text-sm font-bold text-[var(--sm-text)]">
                  {activeBrand.name}
                </h2>
              </div>

              <Input.Search
                placeholder={formatMessage(messages.searchBrandFamilies, {
                  brand: activeBrand.name,
                })}
                aria-label={messages.searchFamilies}
                allowClear
                value={familySearch}
                onChange={(event) => setFamilySearch(event.target.value)}
              />

              {brandFamilyTree.length > 0 ? (
                <div className="flex items-center justify-between text-xs">
                  {selectedFamilyNode && showGlobalExplorer ? (
                    <button
                      type="button"
                      onClick={() => handleSelectFamily(null)}
                      className="cursor-pointer font-semibold text-[var(--sm-link)] hover:underline"
                    >
                      ← {activeBrand.name}
                    </button>
                  ) : (
                    <span />
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      setUserExpandedKeys(
                        allExpanded ? [] : allVisibleFamilyKeys,
                      )
                    }
                    className="cursor-pointer font-semibold text-[var(--sm-link)] hover:underline"
                  >
                    {allExpanded ? messages.collapseAll : messages.expandAll}
                  </button>
                </div>
              ) : null}

              {brandFamiliesError ? (
                <Alert type="error" title={brandFamiliesError} showIcon />
              ) : brandFamiliesLoading ? (
                <div
                  role="status"
                  aria-label={messages.loadingFamilies}
                  className="flex justify-center py-8"
                >
                  <Spin />
                </div>
              ) : visibleFamilyNodes.length === 0 ? (
                <p className="text-sm text-[var(--sm-text-muted)]">
                  {familySearch.trim()
                    ? messages.noMatches
                    : messages.emptyBrandFamilies}
                </p>
              ) : (
                <div
                  className={
                    showGlobalExplorer
                      ? "lg:max-h-[40rem] lg:overflow-y-auto lg:pr-1"
                      : "max-h-[32rem] overflow-y-auto pr-1"
                  }
                >
                  <Tree
                    blockNode
                    treeData={toDataNodes(visibleFamilyNodes)}
                    expandedKeys={expandedKeys}
                    onExpand={(keys) => setUserExpandedKeys(keys)}
                    selectedKeys={
                      selectedFamilyId ? [taxonomyNodeKey(selectedFamilyId)] : []
                    }
                    onSelect={(keys) => {
                      const key = keys[0];
                      const nextId =
                        typeof key === "string" && key.startsWith("taxonomy:")
                          ? key.slice("taxonomy:".length)
                          : null;
                      handleSelectFamily(nextId);
                    }}
                  />
                </div>
              )}
            </div>
          )}
        </section>

        {/* Right Panel: Explorer or Embedded Inspector */}
        {showGlobalExplorer ? (
          <section className="sm-card min-w-0 p-5">
            {selectedFamilyNode && activeBrand ? (
              <div className="space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--sm-border-subtle)] pb-4">
                  <div className="min-w-0 space-y-1">
                    <nav
                      aria-label={messages.titleFamilies}
                      className="flex flex-wrap items-center gap-1.5 text-xs text-[var(--sm-text-muted)]"
                    >
                      <button
                        type="button"
                        onClick={handleClearBrand}
                        className="cursor-pointer font-medium text-[var(--sm-link)] hover:underline"
                      >
                        {messages.allBrands}
                      </button>
                      <span aria-hidden="true">/</span>
                      <button
                        type="button"
                        onClick={() => handleSelectFamily(null)}
                        className="cursor-pointer font-medium text-[var(--sm-link)] hover:underline"
                      >
                        {activeBrand.name}
                      </button>
                      {selectedFamilyPath.map((crumb, index) => (
                        <React.Fragment key={crumb.id}>
                          <span aria-hidden="true">/</span>
                          {index < selectedFamilyPath.length - 1 ? (
                            <button
                              type="button"
                              onClick={() => handleSelectFamily(crumb.id)}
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
                        {selectedFamilyNode.name}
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
                    {selectedFamilyNode.description ? (
                      <p className="m-0 text-sm text-[var(--sm-text-secondary)]">
                        {selectedFamilyNode.description}
                      </p>
                    ) : null}
                    <p className="m-0 text-xs text-[var(--sm-text-muted)]">
                      {messages.itemsInFamily}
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
                        <Button
                          onClick={() => openCreate(selectedFamilyNode.id)}
                        >
                          {messages.addSubFamily}
                        </Button>
                        <Button onClick={() => openEdit(selectedFamilyNode)}>
                          {messages.edit}
                        </Button>
                        <Popconfirm
                          title={messages.deleteConfirm.replace(
                            "{name}",
                            selectedFamilyNode.name,
                          )}
                          onConfirm={() =>
                            void handleDelete(selectedFamilyNode)
                          }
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
                            targetName: selectedFamilyNode.name,
                            targetContext: [
                              activeBrand.name,
                              ...selectedFamilyPath.map((crumb) => crumb.name),
                            ].join(" / "),
                          })
                        }
                      >
                        {appMessages.request.requestChange}
                      </Button>
                    )}
                  </div>
                </div>

                {selectedFamilyNode.children.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {selectedFamilyNode.children.map((child) => (
                      <button
                        key={child.id}
                        type="button"
                        onClick={() => handleSelectFamily(child.id)}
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
                          onChange={(nextPage) =>
                            setTaxonomyItemsPage(nextPage)
                          }
                        />
                      </div>
                    ) : null}
                  </>
                ) : (
                  <EmptyStateCard>{messages.noFamilyItems}</EmptyStateCard>
                )}
              </div>
            ) : activeBrand ? (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--sm-border-subtle)] pb-3">
                  <div>
                    <button
                      type="button"
                      onClick={handleClearBrand}
                      className="cursor-pointer text-xs font-semibold text-[var(--sm-link)] hover:underline"
                    >
                      ← {messages.allBrands}
                    </button>
                    <div className="mt-1 flex flex-wrap items-center gap-2">
                      <h2 className="m-0 text-xl font-bold text-[var(--sm-text)]">
                        {activeBrand.name}
                      </h2>
                      {typeof brandTotalItems === "number" ? (
                        <span className="sm-numeral inline-flex rounded-[var(--sm-radius-pill)] bg-[var(--sm-surface-tint)] px-2.5 py-0.5 text-xs font-bold text-[var(--sm-link)]">
                          {brandTotalItems}{" "}
                          {brandTotalItems === 1
                            ? messages.item
                            : messages.items}
                        </span>
                      ) : null}
                    </div>
                  </div>
                </div>

                {brandFamiliesLoading ? (
                  <div
                    role="status"
                    aria-label={messages.loadingFamilies}
                    className="flex items-center justify-center py-12"
                  >
                    <Spin />
                  </div>
                ) : visibleFamilyNodes.length > 0 ? (
                  <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                    {visibleFamilyNodes.map((familyNode) => {
                      const count =
                        familyNode.totalItemCount ?? familyNode.itemCount ?? 0;
                      return (
                        <button
                          key={familyNode.id}
                          type="button"
                          onClick={() => handleSelectFamily(familyNode.id)}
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
                ) : (
                  <EmptyStateCard>
                    {familySearch.trim()
                      ? messages.noMatches
                      : messages.emptyBrandFamilies}
                  </EmptyStateCard>
                )}
              </div>
            ) : brandsLoading ? (
              <div className="flex items-center justify-center py-12">
                <Spin />
              </div>
            ) : brands.length > 0 ? (
              <div className="space-y-4">
                <div>
                  <h2 className="m-0 text-lg font-semibold text-[var(--sm-text)]">
                    {messages.topLevelFamilies}
                  </h2>
                  <p className="mt-1 mb-0 text-sm text-[var(--sm-text-muted)]">
                    {messages.topLevelFamiliesHint}
                  </p>
                </div>
                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  {brands.map((brand) => (
                    <button
                      key={brand.pkey}
                      type="button"
                      onClick={() => handleSelectBrand(brand)}
                      className="group flex cursor-pointer flex-col justify-between gap-2 rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface)] p-4 text-left transition hover:-translate-y-0.5 hover:border-[var(--sm-brand-500)] hover:shadow-xs"
                    >
                      <span className="text-sm font-semibold text-[var(--sm-text)] group-hover:text-[var(--sm-link)]">
                        {brand.name}
                      </span>
                      <div className="flex items-center justify-between gap-2 text-xs text-[var(--sm-text-muted)]">
                        <span className="sm-numeral font-semibold text-[var(--sm-link)]">
                          {formatMessage(messages.familiesCount, {
                            count: brand.familyCount,
                          })}
                        </span>
                        <RightOutlined
                          aria-hidden="true"
                          className="text-[10px] transition-transform group-hover:translate-x-0.5"
                        />
                      </div>
                    </button>
                  ))}
                </div>
                {hasMoreBrands ? (
                  <div className="flex justify-center pt-2">
                    <Button
                      loading={loadingMoreBrands}
                      onClick={() => void handleLoadMoreBrands()}
                    >
                      {messages.loadMoreBrands}
                    </Button>
                  </div>
                ) : null}
              </div>
            ) : (
              <EmptyStateCard>
                {brandSearchQuery ? messages.noMatches : messages.emptyState}
              </EmptyStateCard>
            )}
          </section>
        ) : (
          <aside className="sm-card p-4">
            {selectedFamilyNode ? (
              <div className="space-y-3">
                <div>
                  <h2 className="text-base font-semibold text-[var(--sm-text)]">
                    {selectedFamilyNode.name}
                  </h2>
                  {selectedFamilyNode.description ? (
                    <p className="mt-1 text-sm text-[var(--sm-text-secondary)]">
                      {selectedFamilyNode.description}
                    </p>
                  ) : null}
                  {typeof selectedDisplayCount === "number" ? (
                    <p className="mt-1 text-xs text-[var(--sm-text-muted)]">
                      {selectedDisplayCount}{" "}
                      {selectedDisplayCount === 1
                        ? messages.item
                        : messages.items}
                    </p>
                  ) : null}
                </div>
                {canManage ? (
                  <Space orientation="vertical" className="w-full">
                    <Button
                      block
                      onClick={() => openCreate(selectedFamilyNode.id)}
                    >
                      {messages.addSubFamily}
                    </Button>
                    <Button
                      block
                      onClick={() => openEdit(selectedFamilyNode)}
                    >
                      {messages.edit}
                    </Button>
                    <Popconfirm
                      title={messages.deleteConfirm.replace(
                        "{name}",
                        selectedFamilyNode.name,
                      )}
                      onConfirm={() => void handleDelete(selectedFamilyNode)}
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
                {activeBrand ? messages.selectNode : messages.selectBrandHint}
              </p>
            )}
          </aside>
        )}
      </div>

      <Modal
        open={Boolean(editor)}
        title={
          editor?.mode === "create" ? messages.newFamily : messages.editFamily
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
                    current
                      ? { ...current, name: event.target.value }
                      : current,
                  )
                }
              />
            </div>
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
              <div>
                <label
                  htmlFor="taxonomy-editor-brand"
                  className="mb-1 block text-xs font-medium text-[var(--sm-text-secondary)]"
                >
                  {messages.brandAria}
                </label>
                <AutoComplete
                  className="w-full"
                  value={editor.brandInput}
                  options={modalBrandOptions}
                  showSearch={{ filterOption: false }}
                  onChange={handleModalBrandInputChange}
                  onSelect={(_value, option) => {
                    const selected = option as {
                      brandId: string;
                      label: string;
                    };
                    setEditor((current) =>
                      current
                        ? {
                            ...current,
                            brand: selected.brandId,
                            brandInput: selected.label,
                          }
                        : current,
                    );
                  }}
                  notFoundContent={
                    !editor.brandInput.trim()
                      ? messages.searchBrands
                      : modalBrandsLoading
                        ? messages.loadingBrands
                        : messages.noMatches
                  }
                >
                  <Input
                    id="taxonomy-editor-brand"
                    aria-label={messages.brandAria}
                    allowClear
                    placeholder={messages.searchBrands}
                  />
                </AutoComplete>
              </div>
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
          initialType="family"
          mode={requestModal.mode}
          targetName={requestModal.targetName}
          targetContext={requestModal.targetContext}
        />
      ) : null}
    </section>
  );
}
