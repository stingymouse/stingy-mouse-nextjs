"use client";

import Link from "next/link";
import {
  App as AntdApp,
  Button,
  Form,
  Result,
  Spin,
  type UploadFile,
} from "antd";
import React from "react";

import { ItemDetailPage } from "@/components/page/item/item-detail-page";
import { htmlToPlainText } from "@/components/page/item/item-save-page-client.helpers";
import {
  ItemAssociationsSection,
  ItemBasicsSection,
  ItemMediaSection,
  ItemResourcesSection,
} from "@/components/page/item/item-save-sections";
import { PageIntro } from "@/components/page/shared/page-intro";
import {
  SaveEditorActionsRow,
  SaveEditorNotices,
  SaveEditorSteps,
} from "@/components/page/shared/save-editor-chrome";
import { useAuth } from "@/components/providers/auth-provider";
import { useLocale } from "@/components/providers/locale-provider";
import { getAppMessages } from "@/i18n/get-app-messages";
import {
  fetchBackendWithAuth,
  getBackendErrorMessage,
  isBackendHttpError,
  unwrapBackendData,
} from "@/lib/auth-backend-client";
import {
  buildPreviewImageUrls,
  toRemoteUploadFile,
  uploadManagedImages,
} from "@/lib/entity-image-files";
import { canModerateEntities, getRequestTypeForEntityChange } from "@/lib/entity-management";
import { EntityRecord, resolveEntityId } from "@/lib/stingy-mouse-api";

type ItemSavePageClientProps = {
  initialType: string;
  initialId?: string | null;
  showIntro?: boolean;
  footerAction?: React.ReactNode;
  onViewItem?: () => void;
  submissionMode?: "manage" | "request";
  autoPublishOnCreate?: boolean;
  autoPublishOnUpdate?: boolean;
  submitActionLabel?: string;
  initialDraft?: {
    name?: string;
    rating?: number;
    year?: number;
    model?: string;
    scraping?: boolean;
    barcode_type?: string;
    barcode?: string;
    description?: string;
    brand?: string;
    family?: string;
    resources?: Array<{ title?: string; link?: string }>;
    images?: string[];
  } | null;
};

type ItemFormValues = {
  pkey?: string;
  name: string;
  rating: number;
  year: number;
  model: string;
  scraping: boolean;
  barcode_type?: string;
  barcode?: string;
  description: string;
  brand: string;
  family: string;
  resources?: Array<{ title?: string; link?: string }>;
};

type LookupOption = {
  value: string;
  label: string;
};

type OptionRecord = Record<string, unknown>;

type FamilyRecord = Record<string, unknown>;

type FamilyTreeNode = {
  title: string;
  value: string;
  key: string;
  children?: FamilyTreeNode[];
};

const BARCODE_TYPES = ["ASIN", "UPC", "EAN", "ISBN", "SKU", "ePID"] as const;

function asRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === "object" && value ? (value as Record<string, unknown>) : null;
}

function readString(record: Record<string, unknown> | null, keys: string[]) {
  for (const key of keys) {
    const value = record?.[key];
    if (typeof value === "string" && value.trim()) {
      return value.trim();
    }
  }

  return null;
}

function readNumberLike(record: Record<string, unknown> | null, keys: string[]) {
  for (const key of keys) {
    const value = record?.[key];
    if (typeof value === "number" && Number.isFinite(value)) {
      return value;
    }

    if (typeof value === "string" && value.trim()) {
      const parsed = Number(value);
      if (Number.isFinite(parsed)) {
        return parsed;
      }
    }
  }

  return null;
}

function readBooleanLike(record: Record<string, unknown> | null, key: string) {
  const value = record?.[key];
  return value === true || value === 1 || value === "1";
}

function resolveLookupOption(record: Record<string, unknown> | null) {
  const value = record ? resolveEntityId(record, "") : "";
  if (!value) {
    return null;
  }

  const label = readString(record, ["name", "title", "label"]) ?? value;
  return { value, label };
}

function mergeLookupOptions(current: LookupOption[], incoming: LookupOption[]) {
  const byValue = new Map<string, LookupOption>();

  for (const option of [...current, ...incoming]) {
    if (!option.value) {
      continue;
    }

    byValue.set(option.value, option);
  }

  return Array.from(byValue.values());
}

function looksLikeHtml(value: string) {
  return /<\/?[a-z][\s\S]*>/i.test(value);
}

function sanitizeString(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

function buildCurrentPageLink(label: string) {
  if (typeof window === "undefined") {
    return label;
  }

  return `[${label}](${window.location.href})`;
}

function parseResources(value: unknown) {
  if (Array.isArray(value)) {
    return value
      .map((entry) => asRecord(entry))
      .filter((entry): entry is Record<string, unknown> => Boolean(entry))
      .map((entry) => ({
        title: readString(entry, ["title"]) ?? "",
        link: readString(entry, ["link"]) ?? "",
      }));
  }

  if (typeof value === "string" && value.trim()) {
    try {
      return parseResources(JSON.parse(value));
    } catch {
      return [];
    }
  }

  return [];
}

function buildFamilyTree(families: FamilyRecord[]) {
  const nodesById = new Map<string, FamilyTreeNode>();
  const parentById = new Map<string, string | null>();

  for (const family of families) {
    const id = readString(family, ["pkey"]);
    if (!id) {
      continue;
    }

    nodesById.set(id, {
      title: readString(family, ["name"]) ?? id,
      value: id,
      key: id,
      children: [],
    });
    parentById.set(id, readString(family, ["parent_pkey"]));
  }

  const roots: FamilyTreeNode[] = [];

  for (const [id, node] of nodesById.entries()) {
    const parentId = parentById.get(id);
    const parent = parentId ? nodesById.get(parentId) : null;

    if (parent) {
      parent.children = [...(parent.children ?? []), node];
    } else {
      roots.push(node);
    }
  }

  const sortNodes = (nodes: FamilyTreeNode[]) => {
    nodes.sort((left, right) => left.title.localeCompare(right.title));
    for (const node of nodes) {
      if (node.children?.length) {
        sortNodes(node.children);
      } else {
        delete node.children;
      }
    }
  };

  sortNodes(roots);
  return roots;
}

// Returns the label (title) for a family node matching the target value.
// Explicit return type helps TypeScript infer the recursive calls correctly.
function findFamilyLabel(nodes: FamilyTreeNode[], target: string | undefined): string | null {
  if (!target) {
    return null;
  }

  for (const node of nodes) {
    if (node.value === target) {
      return node.title;
    }

    if (node.children?.length) {
      const childMatch = findFamilyLabel(node.children, target);
      if (childMatch) {
        return childMatch;
      }
    }
  }

  return null;
}

function extractSubmittedItemId(payload: unknown) {
  const record = asRecord(payload);
  if (!record) {
    return null;
  }

  return readString(record, ["pkey", "id"]) ?? readString(asRecord(record.data), ["pkey", "id"]);
}

function buildPreviewItemEntity({
  values,
  selectedBrandLabel,
  selectedFamilyLabel,
  previewImageUrls,
}: {
  values: ItemFormValues;
  selectedBrandLabel: string | null;
  selectedFamilyLabel: string | null;
  previewImageUrls: Array<{ url: string }>;
}): EntityRecord {
  const previewRating = values.pkey ? null : values.rating;
  const filteredResources = (values.resources ?? []).filter(
    (resource) => sanitizeString(resource?.title) || sanitizeString(resource?.link),
  );

  return {
    pkey: values.pkey ?? "preview-item",
    name: sanitizeString(values.name) || "Untitled item",
    year: values.year,
    model: sanitizeString(values.model),
    barcode_type: sanitizeString(values.barcode_type) || null,
    barcode: sanitizeString(values.barcode) || null,
    description: sanitizeString(values.description) || "No description provided.",
    resources: JSON.stringify(
      filteredResources.map((resource) => ({
        title: sanitizeString(resource.title),
        link: sanitizeString(resource.link),
      })),
    ),
    media: previewImageUrls.map((image) => image.url),
    Brand:
      selectedBrandLabel && values.brand
        ? { pkey: values.brand, name: selectedBrandLabel }
        : null,
    Item_family:
      selectedFamilyLabel && values.family
        ? { pkey: values.family, name: selectedFamilyLabel }
        : null,
    News: [],
    social: {
      views: { count: 0 },
      commentcount: 0,
      likecount: 0,
      watchings: 0,
      reviewcount: previewRating ? 1 : 0,
      ratings: previewRating
        ? {
            _avg: { rating: previewRating * 2 },
            _count: 1,
          }
        : {
            _avg: { rating: 0 },
            _count: 0,
          },
    },
  };
}

export function ItemSavePageClient({
  initialType,
  initialId = null,
  showIntro = true,
  footerAction,
  onViewItem,
  submissionMode = "manage",
  autoPublishOnCreate = false,
  autoPublishOnUpdate = false,
  submitActionLabel,
  initialDraft = null,
}: ItemSavePageClientProps) {
  const auth = useAuth();
  const { locale } = useLocale();
  const { message } = AntdApp.useApp();
  const messages = getAppMessages(locale).itemSave;
  const [form] = Form.useForm<ItemFormValues>();
  const [loading, setLoading] = React.useState(true);
  const [submitting, setSubmitting] = React.useState(false);
  const [currentStep, setCurrentStep] = React.useState(0);
  const [brandOptions, setBrandOptions] = React.useState<LookupOption[]>([]);
  const [brandSearchLoading, setBrandSearchLoading] = React.useState(false);
  const [familyOptions, setFamilyOptions] = React.useState<FamilyRecord[]>([]);
  const [mediaFiles, setMediaFiles] = React.useState<UploadFile[]>([]);
  const [previewValues, setPreviewValues] = React.useState<ItemFormValues | null>(null);
  const submitInFlightRef = React.useRef(false);
  const [submittedItemId, setSubmittedItemId] = React.useState<string | null>(null);
  const [initialDescriptionState, setInitialDescriptionState] = React.useState({
    html: "",
    text: "",
  });
  const brandSearchTimerRef = React.useRef<number | null>(null);
  const isEditing = initialType === "item" && Boolean(initialId);
  const canManageItems = canModerateEntities(auth.profile);
  const requestMode = submissionMode === "request" && !canManageItems;
  const currentRating = Form.useWatch("rating", form);
  const descriptionPreview = Form.useWatch("description", form);

  const familyTree = React.useMemo(() => buildFamilyTree(familyOptions), [familyOptions]);

  const previewImageUrls = React.useMemo(() => {
    return buildPreviewImageUrls(mediaFiles);
  }, [mediaFiles]);

  React.useEffect(() => {
    return () => {
      for (const image of previewImageUrls) {
        if (image.temporary) {
          URL.revokeObjectURL(image.url);
        }
      }
    };
  }, [previewImageUrls]);

  React.useEffect(() => {
    form.setFieldsValue({
      rating: 3,
      scraping: true,
      resources: [],
    });
  }, [form]);

  const loadFamilies = React.useCallback(async (brandId: string) => {
    const response = await fetchBackendWithAuth<{ data?: FamilyRecord[] }>(
      `/brand/families/${encodeURIComponent(brandId)}`,
    );
    return unwrapBackendData(response) ?? [];
  }, []);

  const seedBrandSelection = React.useCallback(
    async (brandId: string) => {
      const response = await fetchBackendWithAuth<{ data?: OptionRecord }>(
        "/search/type-pkey",
        {
          method: "POST",
          body: JSON.stringify({
            type: "brand",
            pkey: brandId,
          }),
        },
      );

      const option = resolveLookupOption(unwrapBackendData(response));
      if (option) {
        setBrandOptions((current) => mergeLookupOptions(current, [option]));
        form.setFieldValue("brand", option.value);
      }
    },
    [form],
  );

  React.useEffect(() => {
    if (isEditing || !initialDraft) {
      return;
    }

    let cancelled = false;

    const loadDraft = async () => {
      try {
        if (initialDraft.brand) {
          await seedBrandSelection(initialDraft.brand);
          const families = await loadFamilies(initialDraft.brand);
          if (!cancelled) {
            setFamilyOptions(families);
          }
        }

        if (cancelled) {
          return;
        }

        setInitialDescriptionState({
          html: "",
          text: initialDraft.description ?? "",
        });
        setMediaFiles(
          (initialDraft.images ?? []).map((url, index) => toRemoteUploadFile(url, index)),
        );
        form.setFieldsValue({
          name: initialDraft.name ?? "",
          rating: initialDraft.rating ?? 3,
          year: initialDraft.year ?? undefined,
          model: initialDraft.model ?? "",
          scraping: initialDraft.scraping ?? true,
          barcode_type: initialDraft.barcode_type ?? undefined,
          barcode: initialDraft.barcode ?? undefined,
          description: initialDraft.description ?? "",
          brand: initialDraft.brand ?? undefined,
          family: initialDraft.family ?? undefined,
          resources: initialDraft.resources ?? [],
        });
      } catch (error) {
        console.error(error);
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    void loadDraft();

    return () => {
      cancelled = true;
    };
  }, [form, initialDraft, isEditing, loadFamilies, seedBrandSelection]);

  React.useEffect(() => {
    let cancelled = false;

    const load = async () => {
      setLoading(true);

      try {
        if (isEditing && initialId) {
          const detailResponse = await fetchBackendWithAuth<{ data?: OptionRecord }>(
            `/item/detail/${encodeURIComponent(initialId)}`,
          );
          const detail = unwrapBackendData(detailResponse);
          if (!detail) {
            throw new Error(messages.loadError);
          }

          const brand = asRecord(detail.Brand);
          const family = asRecord(detail.Item_family);
          const brandId = brand ? resolveEntityId(brand, "") : "";
          const families = brandId ? await loadFamilies(brandId) : [];
          const rawDescription = readString(detail, ["description", "descriptionHtml"]) ?? "";
          const descriptionHtml = looksLikeHtml(rawDescription) ? rawDescription : "";
          const descriptionText = descriptionHtml ? htmlToPlainText(descriptionHtml) : rawDescription;
          const images = Array.isArray(detail.media)
            ? detail.media.filter((entry): entry is string => typeof entry === "string" && entry.trim().length > 0)
            : [];

          if (cancelled) {
            return;
          }

          setInitialDescriptionState({
            html: descriptionHtml,
            text: descriptionText,
          });
          setFamilyOptions(families);
          setMediaFiles(images.map((url, index) => toRemoteUploadFile(url, index)));

          const brandOption = resolveLookupOption(brand);
          if (brandOption) {
            setBrandOptions((current) => mergeLookupOptions(current, [brandOption]));
          }

          form.setFieldsValue({
            pkey: readString(detail, ["pkey"]) ?? undefined,
            name: readString(detail, ["name"]) ?? "",
            rating: Math.max((readNumberLike(detail, ["rating"]) ?? 6) / 2, 0.5),
            year: readNumberLike(detail, ["year"]) ?? undefined,
            model: readString(detail, ["model"]) ?? "",
            scraping: !readBooleanLike(detail, "disable_scraping"),
            barcode_type: readString(detail, ["barcode_type"]) ?? undefined,
            barcode: readString(detail, ["barcode"]) ?? undefined,
            description: descriptionText,
            brand: brandId || undefined,
            family: family ? resolveEntityId(family, "") : undefined,
            resources: parseResources(detail.resources),
          });

          setSubmittedItemId(readString(detail, ["pkey"]));
          return;
        }

        if (initialId && initialType === "brand") {
          await seedBrandSelection(initialId);
          const families = await loadFamilies(initialId);
          if (!cancelled) {
            setFamilyOptions(families);
          }
        }
      } catch (error) {
        console.error(error);
        if (!cancelled) {
          message.error(messages.loadError);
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
    form,
    initialId,
    initialType,
    isEditing,
    loadFamilies,
    message,
    messages.loadError,
    seedBrandSelection,
  ]);

  React.useEffect(() => {
    const timer = brandSearchTimerRef.current;
    return () => {
      if (timer) {
        window.clearTimeout(timer);
      }
    };
  }, []);

  const runBrandSearch = React.useCallback(async (keyword: string) => {
    const trimmed = keyword.trim();
    if (trimmed.length < 3) {
      setBrandSearchLoading(false);
      return;
    }

    setBrandSearchLoading(true);

    try {
      const response = await fetchBackendWithAuth<{ data?: OptionRecord[] }>(
        "/search/brand",
        {
          method: "POST",
          body: JSON.stringify({
            name: trimmed,
            offset: 0,
            num: 10,
            getTotalCount: false,
          }),
        },
      );

      const nextOptions = (unwrapBackendData(response) ?? [])
        .map((record) => resolveLookupOption(asRecord(record)))
        .filter((option): option is LookupOption => Boolean(option));

      setBrandOptions((current) => mergeLookupOptions(current, nextOptions));
    } catch (error) {
      console.error(error);
    } finally {
      setBrandSearchLoading(false);
    }
  }, []);

  const scheduleBrandSearch = React.useCallback((keyword: string) => {
    const timer = brandSearchTimerRef.current;
    if (timer) {
      window.clearTimeout(timer);
    }

    brandSearchTimerRef.current = window.setTimeout(() => {
      void runBrandSearch(keyword);
    }, 250);
  }, [runBrandSearch]);

  const handleBrandSelect = React.useCallback(async (brandId: string) => {
    form.setFieldValue("family", undefined);
    setFamilyOptions([]);

    try {
      const families = await loadFamilies(brandId);
      setFamilyOptions(families);
    } catch (error) {
      console.error(error);
    }
  }, [form, loadFamilies]);

  const uploadLocalImages = React.useCallback(async () => {
    return uploadManagedImages({
      endpoint: "/item/image-upload-url",
      files: mediaFiles,
      uploadUrlError: messages.uploadUrlError,
    });
  }, [mediaFiles, messages.uploadUrlError]);

  const buildDescriptionForSubmit = React.useCallback((value: string) => {
    const trimmed = value.trim();
    if (
      isEditing &&
      initialDescriptionState.html &&
      trimmed === initialDescriptionState.text.trim()
    ) {
      return initialDescriptionState.html;
    }

    return trimmed;
  }, [initialDescriptionState.html, initialDescriptionState.text, isEditing]);

  const handleNext = React.useCallback(async () => {
    try {
      await form.validateFields();
      setPreviewValues(form.getFieldsValue(true) as ItemFormValues);
      setCurrentStep(1);
    } catch {
      // antd renders per-field validation errors inline; nothing else to do.
    }
  }, [form]);

  const handleSubmit = React.useCallback(async () => {
    if (submitInFlightRef.current) {
      return;
    }
    submitInFlightRef.current = true;
    setSubmitting(true);

    try {
      const values = previewValues ?? ((await form.validateFields(), form.getFieldsValue(true)) as ItemFormValues);
      const normalizedName = sanitizeString(values.name);
      const normalizedModel = sanitizeString(values.model);
      const normalizedDescription = sanitizeString(values.description);
      const images = await uploadLocalImages();
      const payload: Record<string, unknown> = {
        name: normalizedName,
        brand: values.brand,
        model: normalizedModel,
        images,
        year: Number(values.year),
        family: values.family,
        resources: JSON.stringify((values.resources ?? []).filter((resource) => {
          return Boolean(resource?.title?.trim() || resource?.link?.trim());
        })),
        description: buildDescriptionForSubmit(normalizedDescription),
        barcode: sanitizeString(values.barcode),
        barcode_type: sanitizeString(values.barcode_type),
        disable_scraping: !values.scraping,
      };

      if (requestMode) {
        const effectivePkey = values.pkey?.trim() || initialId || null;
        const isChangeRequest = Boolean(effectivePkey);
        await fetchBackendWithAuth("/request/create", {
          method: "POST",
          body: JSON.stringify({
            type: getRequestTypeForEntityChange("item"),
            entity_id: effectivePkey,
            title: `${isChangeRequest ? "Request to change" : "Request to create"}: ${normalizedName}`,
            description: [
              `Request kind: ${isChangeRequest ? "change" : "create"} item`,
              "Entity type: item",
              effectivePkey ? `Item id: ${effectivePkey}` : null,
              `Page: ${buildCurrentPageLink(normalizedName)}`,
              `Name: ${normalizedName}`,
              `Brand id: ${values.brand}`,
              `Family id: ${values.family}`,
              `Model: ${normalizedModel}`,
              `Year: ${Number(values.year)}`,
              `Rating: ${values.rating}`,
              `Barcode type: ${sanitizeString(values.barcode_type) || "(none)"}`,
              `Barcode: ${sanitizeString(values.barcode) || "(none)"}`,
              `Scraping enabled: ${values.scraping ? "yes" : "no"}`,
              `Images: ${images.length ? images.join(", ") : "(none)"}`,
              `Resources: ${JSON.stringify((values.resources ?? []).filter((resource) => {
                return Boolean(resource?.title?.trim() || resource?.link?.trim());
              }))}`,
              "",
              buildDescriptionForSubmit(normalizedDescription),
            ].filter(Boolean).join("\n"),
          }),
        });

        setSubmittedItemId(effectivePkey ?? "request");
        message.success("Item request submitted.");
      } else {
        const effectivePkey = values.pkey?.trim() || initialId || null;

        if (effectivePkey) {
          payload.pkey = effectivePkey;
          if (autoPublishOnUpdate || (canManageItems && submissionMode === "manage")) {
            payload.published = true;
          }
        } else {
          payload.rating = Math.round((values.rating || 0) * 2);
          if (autoPublishOnCreate || (canManageItems && submissionMode === "manage")) {
            payload.published = true;
          }
        }

        const response = await fetchBackendWithAuth("/item", {
          method: effectivePkey ? "PUT" : "POST",
          body: JSON.stringify(payload),
        });

        setSubmittedItemId(effectivePkey ?? extractSubmittedItemId(response) ?? null);
        message.success(effectivePkey ? messages.updateSuccess : messages.submitSuccess);
      }
      setCurrentStep(2);
    } catch (error) {
      const isValidationError = Boolean(
        error && typeof error === "object" && "errorFields" in error,
      );

      if (!isValidationError) {
        if (isBackendHttpError(error) && error.status < 500) {
          message.error(getBackendErrorMessage(error, messages.submitError));
        } else {
          console.error(error);
          message.error(messages.submitError);
        }
      }
    } finally {
      submitInFlightRef.current = false;
      setSubmitting(false);
    }
  }, [
    buildDescriptionForSubmit,
    form,
    message,
    messages.submitError,
    messages.submitSuccess,
    messages.updateSuccess,
    previewValues,
    requestMode,
    autoPublishOnCreate,
    autoPublishOnUpdate,
    canManageItems,
    initialId,
    submissionMode,
    uploadLocalImages,
  ]);

  const handleAddAnother = React.useCallback(() => {
    setInitialDescriptionState({ html: "", text: "" });
    setCurrentStep(0);
    setPreviewValues(null);
    setSubmittedItemId(null);
    setMediaFiles([]);
    setFamilyOptions([]);
    setBrandOptions([]);
    form.resetFields();
    form.setFieldsValue({
      rating: 3,
      scraping: true,
      resources: [],
    });
  }, [form]);

  const currentValues = previewValues ?? form.getFieldsValue(true);
  const selectedBrandLabel =
    brandOptions.find((option) => option.value === currentValues.brand)?.label ?? null;
  const selectedFamilyLabel = findFamilyLabel(familyTree, currentValues.family);
  const formDisabled = !auth.profile || submitting || loading;
  const introTitle = isEditing ? messages.updateTitle : messages.title;
  const introDescription = requestMode
    ? "Standard and prime users can use the full item editor here and submit the result for moderator review."
    : isEditing
      ? messages.updateDescription
      : messages.createDescription;
  const completionTitle = requestMode ? "Item request submitted" : messages.completion.title;
  const completionDescription = requestMode
    ? "Your item request is now in the moderation queue. You can submit another request or browse the catalog."
    : messages.completion.description;
  const previewEntity = React.useMemo(
    () =>
      buildPreviewItemEntity({
        values: currentValues,
        selectedBrandLabel,
        selectedFamilyLabel,
        previewImageUrls,
      }),
    [currentValues, previewImageUrls, selectedBrandLabel, selectedFamilyLabel],
  );

  return (
    <section className="space-y-8">
      {showIntro ? (
        <PageIntro
          eyebrow={messages.eyebrow}
          title={introTitle}
          description={introDescription}
        />
      ) : null}

      <div className="rounded-[1.5rem] border border-[#d9eeee] bg-white p-6 shadow-[0_20px_50px_rgba(15,23,42,0.07)]">
        <SaveEditorNotices
          showSignInNotice={!auth.profile && !auth.loading}
          signInPrompt={messages.signInPrompt}
          showRequestNotice={Boolean(auth.profile && !auth.loading && requestMode)}
          requestPrompt="Your account can use this item editor, but the submission will be sent as a request for moderator review."
        />

        <SaveEditorSteps
          currentStep={currentStep}
          detailsLabel={messages.steps.details}
          previewLabel={messages.steps.preview}
          doneLabel={messages.steps.done}
          className="mb-10"
        />

        <div className="h-8" aria-hidden="true" />

        {currentStep !== 0 ? <Form form={form} component={false} /> : null}

        {loading ? (
          <div className="flex min-h-[420px] items-center justify-center">
            <Spin size="large" />
          </div>
        ) : currentStep === 2 ? (
          <Result
            status="success"
            title={completionTitle}
            subTitle={completionDescription}
            extra={[
              <Button key="again" type="primary" onClick={() => handleAddAnother()}>
                {requestMode ? "Submit another request" : messages.actions.addAnother}
              </Button>,
              submittedItemId && !requestMode ? (
                <Link key="view" href={`/item-detail/${encodeURIComponent(submittedItemId)}`}>
                  <Button onClick={onViewItem}>{messages.actions.viewItem}</Button>
                </Link>
              ) : null,
              <Link key="browse" href="/item-list">
                <Button>{messages.actions.browseItems}</Button>
              </Link>,
            ].filter(Boolean)}
          />
        ) : (
          <>
            {currentStep === 0 ? (
              <Form
                form={form}
                layout="vertical"
                disabled={formDisabled}
                className="grid gap-x-4 md:grid-cols-2"
              >
                <ItemBasicsSection
                  sectionTitle={messages.sections.basics}
                  nameLabel={messages.fields.nameLabel}
                  namePlaceholder={messages.fields.namePlaceholder}
                  nameRequired={messages.validation.nameRequired}
                  yearLabel={messages.fields.yearLabel}
                  yearPlaceholder={messages.fields.yearPlaceholder}
                  yearRequired={messages.validation.yearRequired}
                  yearInvalid={messages.validation.yearInvalid}
                  ratingLabel={messages.fields.ratingLabel}
                  ratingRequired={messages.validation.ratingRequired}
                  scrapingLabel={messages.fields.scrapingLabel}
                  scrapingTooltip={messages.fields.scrapingTooltip}
                  modelLabel={messages.fields.modelLabel}
                  modelPlaceholder={messages.fields.modelPlaceholder}
                  modelRequired={messages.validation.modelRequired}
                  barcodeTypeLabel={messages.fields.barcodeTypeLabel}
                  barcodeTypePlaceholder={messages.fields.barcodeTypePlaceholder}
                  barcodeLabel={messages.fields.barcodeLabel}
                  barcodePlaceholder={messages.fields.barcodePlaceholder}
                  descriptionLabel={messages.fields.descriptionLabel}
                  descriptionPlaceholder={messages.fields.descriptionPlaceholder}
                  descriptionRequired={messages.validation.descriptionRequired}
                  currentRating={currentRating}
                  descriptionPreview={descriptionPreview}
                  formDisabled={formDisabled}
                  isEditing={isEditing}
                  barcodeTypes={BARCODE_TYPES}
                  onRatingChange={(value) => form.setFieldValue("rating", value)}
                />

                <ItemAssociationsSection
                  sectionTitle={messages.sections.associations}
                  brandLabel={messages.fields.brandLabel}
                  brandPlaceholder={messages.fields.brandPlaceholder}
                  brandRequired={messages.validation.brandRequired}
                  requestBrandLabel={messages.actions.requestBrand}
                  familyLabel={messages.fields.familyLabel}
                  familyPlaceholder={messages.fields.familyPlaceholder}
                  familyRequired={messages.validation.familyRequired}
                  requestFamilyLabel={messages.actions.requestFamily}
                  searchingLabel={messages.searching}
                  typeMoreToSearchLabel={messages.typeMoreToSearch}
                  brandOptions={brandOptions}
                  brandSearchLoading={brandSearchLoading}
                  familyTree={familyTree}
                  onBrandSearch={scheduleBrandSearch}
                  onBrandSelect={(value) => {
                    void handleBrandSelect(value);
                  }}
                  onBrandClear={() => {
                    setFamilyOptions([]);
                    form.setFieldValue("family", undefined);
                  }}
                />

                <ItemMediaSection
                  sectionTitle={messages.sections.media}
                  mediaLabel={messages.fields.mediaLabel}
                  mediaHint={messages.fields.mediaHint}
                  uploadButtonLabel={messages.fields.uploadButton}
                  uploadTypeError={messages.uploadTypeError}
                  uploadSizeError={messages.uploadSizeError}
                  mediaFiles={mediaFiles}
                  onMediaChange={setMediaFiles}
                />

                <ItemResourcesSection
                  sectionTitle={messages.sections.resources}
                  labels={{
                    resourceTitleLabel: messages.fields.resourceTitleLabel,
                    resourceTitlePlaceholder: messages.fields.resourceTitlePlaceholder,
                    resourceLinkLabel: messages.fields.resourceLinkLabel,
                    resourceLinkPlaceholder: messages.fields.resourceLinkPlaceholder,
                  }}
                  validation={{
                    resourceTitleRequired: messages.validation.resourceTitleRequired,
                    resourceLinkRequired: messages.validation.resourceLinkRequired,
                    resourceLinkInvalid: messages.validation.resourceLinkInvalid,
                  }}
                  addResourceLabel={messages.actions.addResource}
                />
              </Form>
            ) : (
              <div className="space-y-6">
                <ItemDetailPage
                  entityId="preview-item"
                  entity={previewEntity}
                  analytics={{
                    itemStats: null,
                    pricingRecords: [],
                    recentBrandNews: [],
                    brandStats: null,
                  }}
                  recommendations={[]}
                  experiences={null}
                  newsList={null}
                  currentView="resources"
                  currentNewsPage={1}
                  isPreview
                />
              </div>
            )}

            <SaveEditorActionsRow
              footerAction={currentStep === 0 ? footerAction : null}
              previousLabel={messages.actions.previous}
              nextLabel={messages.actions.next}
              submitLabel={submitActionLabel ?? (requestMode ? "Submit item request" : isEditing ? messages.actions.update : messages.actions.submit)}
              showPrevious={currentStep === 1}
              showNext={currentStep === 0}
              previousDisabled={submitting}
              nextDisabled={formDisabled}
              submitDisabled={formDisabled}
              submitLoading={submitting}
              onPrevious={currentStep === 1 ? () => setCurrentStep(0) : undefined}
              onNext={currentStep === 0 ? () => void handleNext() : undefined}
              onSubmit={currentStep === 1 ? () => void handleSubmit() : undefined}
            />
          </>
        )}
      </div>
    </section>
  );
}
