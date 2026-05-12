"use client";

import Link from "next/link";
import {
  App as AntdApp,
  Button,
  Form,
  Input,
  InputNumber,
  Result,
  Select,
  Spin,
  Steps,
  Switch,
  Tooltip,
  TreeSelect,
  type UploadFile,
} from "antd";
import { MinusCircleOutlined, PlusOutlined, QuestionCircleOutlined } from "@ant-design/icons";
import React from "react";

import { ItemDetailPage } from "@/components/page/item/item-detail-page";
import { EntityImageAssociationField } from "@/components/page/shared/entity-image-association-field";
import {
  MarkdownEditorPreview,
} from "@/components/page/shared/markdown-content";
import { PageIntro } from "@/components/page/shared/page-intro";
import { MouseRatingInput } from "@/components/page/shared/mouse-rating-input";
import { useAuth } from "@/components/providers/auth-provider";
import { useLocale } from "@/components/providers/locale-provider";
import { getAppMessages } from "@/i18n/get-app-messages";
import { fetchBackendWithAuth, unwrapBackendData } from "@/lib/auth-backend-client";
import {
  buildPreviewImageUrls,
  isHttpUrl,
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

function htmlToPlainText(value: string) {
  const withBreaks = value
    .replaceAll(/<br\s*\/?>/gi, "\n")
    .replaceAll(/<\/p>\s*<p[^>]*>/gi, "\n\n")
    .replaceAll(/<\/div>\s*<div[^>]*>/gi, "\n");
  const withoutTags = withBreaks.replaceAll(/<[^>]+>/g, "");

  return withoutTags
    .replaceAll("&nbsp;", " ")
    .replaceAll("&amp;", "&")
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&quot;", "\"")
    .replaceAll("&#39;", "'")
    .trim();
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
        setMediaFiles((initialDraft.images ?? []).map(toRemoteUploadFile));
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
          setMediaFiles(images.map(toRemoteUploadFile));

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
    await form.validateFields();
    setPreviewValues(form.getFieldsValue(true) as ItemFormValues);
    setCurrentStep(1);
  }, [form]);

  const handleSubmit = React.useCallback(async () => {
    const values = previewValues ?? ((await form.validateFields(), form.getFieldsValue(true)) as ItemFormValues);
    const normalizedName = sanitizeString(values.name);
    const normalizedModel = sanitizeString(values.model);
    const normalizedDescription = sanitizeString(values.description);
    setSubmitting(true);

    try {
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
      console.error(error);
      message.error(messages.submitError);
    } finally {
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
        {!auth.profile && !auth.loading ? (
          <div className="mb-6 rounded-[1.25rem] border border-dashed border-[#b8dddd] bg-[#f6fbfb] p-5 text-sm leading-7 text-slate-600">
            {messages.signInPrompt}
            {" "}
            <Link href="/login" className="font-medium text-[#007c83] underline">
              {messages.openLogin}
            </Link>
          </div>
        ) : null}

        {auth.profile && !auth.loading && requestMode ? (
          <div className="mb-6 rounded-[1.25rem] border border-dashed border-[#b8dddd] bg-[#f6fbfb] p-5 text-sm leading-7 text-slate-600">
            Your account can use this item editor, but the submission will be sent as a request for moderator review.
          </div>
        ) : null}

        <Steps
          current={currentStep}
          items={[
            { title: messages.steps.details },
            { title: messages.steps.preview },
            { title: messages.steps.done },
          ]}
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
                <div className="md:col-span-2">
                  <h2 className="mb-4 text-lg font-semibold text-slate-900">
                    {messages.sections.basics}
                  </h2>
                </div>

                <Form.Item
                  name="name"
                  label={messages.fields.nameLabel}
                  className="md:col-span-2"
                  rules={[{ required: true, message: messages.validation.nameRequired }]}
                >
                  <Input size="large" placeholder={messages.fields.namePlaceholder} />
                </Form.Item>

                <div className="grid gap-3 md:col-span-2 md:grid-cols-3 md:items-start">
                  <Form.Item
                    name="year"
                    label={messages.fields.yearLabel}
                    rules={[
                      { required: true, message: messages.validation.yearRequired },
                      { type: "number", message: messages.validation.yearInvalid },
                    ]}
                  >
                    <InputNumber
                      size="large"
                      className="w-full"
                      placeholder={messages.fields.yearPlaceholder}
                    />
                  </Form.Item>

                  <Form.Item
                    name="rating"
                    label={messages.fields.ratingLabel}
                    rules={[{ required: true, message: messages.validation.ratingRequired }]}
                  >
                    <MouseRatingInput
                      value={currentRating ?? 3}
                      onChange={(value) => form.setFieldValue("rating", value)}
                      disabled={isEditing || formDisabled}
                    />
                  </Form.Item>

                  <Form.Item
                    label={(
                      <span className="inline-flex items-center gap-2">
                        <span>{messages.fields.scrapingLabel}</span>
                        <Tooltip title={messages.fields.scrapingTooltip}>
                          <QuestionCircleOutlined className="text-slate-400" />
                        </Tooltip>
                      </span>
                    )}
                    className="mb-0"
                  >
                    <Form.Item
                      name="scraping"
                      valuePropName="checked"
                      className="mb-0"
                      noStyle
                    >
                      <Switch />
                    </Form.Item>
                  </Form.Item>
                </div>

                <div className="grid gap-3 md:col-span-2 md:grid-cols-3">
                  <Form.Item
                    name="model"
                    label={messages.fields.modelLabel}
                    rules={[{ required: true, message: messages.validation.modelRequired }]}
                  >
                    <Input size="large" placeholder={messages.fields.modelPlaceholder} />
                  </Form.Item>

                  <Form.Item
                    name="barcode_type"
                    label={messages.fields.barcodeTypeLabel}
                  >
                    <Select
                      size="large"
                      allowClear
                      placeholder={messages.fields.barcodeTypePlaceholder}
                      options={BARCODE_TYPES.map((type) => ({ value: type, label: type }))}
                    />
                  </Form.Item>

                  <Form.Item
                    name="barcode"
                    label={messages.fields.barcodeLabel}
                  >
                    <Input size="large" placeholder={messages.fields.barcodePlaceholder} />
                  </Form.Item>
                </div>

                <div className="md:col-span-2">
                  <MarkdownEditorPreview
                    preview={descriptionPreview}
                    editor={(
                      <Form.Item
                        name="description"
                        label={messages.fields.descriptionLabel}
                        rules={[{ required: true, message: messages.validation.descriptionRequired }]}
                        className="mb-0"
                      >
                        <Input.TextArea
                          rows={10}
                          placeholder={messages.fields.descriptionPlaceholder}
                        />
                      </Form.Item>
                    )}
                  />
                </div>

                <div className="mt-2 md:col-span-2">
                  <h2 className="mb-4 text-lg font-semibold text-slate-900">
                    {messages.sections.associations}
                  </h2>
                </div>

                <Form.Item
                  name="brand"
                  label={(
                    <div className="flex w-full flex-wrap items-center justify-between gap-3">
                      <span>{messages.fields.brandLabel}</span>
                      <Link
                        href="/request/brand"
                        className="text-sm font-medium text-[#007c83] underline"
                      >
                        {messages.actions.requestBrand}
                      </Link>
                    </div>
                  )}
                  rules={[{ required: true, message: messages.validation.brandRequired }]}
                  className="mb-0"
                >
                  <Select
                    showSearch
                    allowClear
                    size="large"
                    filterOption={false}
                    options={brandOptions}
                    placeholder={messages.fields.brandPlaceholder}
                    notFoundContent={
                      brandSearchLoading ? messages.searching : messages.typeMoreToSearch
                    }
                    onSearch={scheduleBrandSearch}
                    onSelect={(value) => {
                      void handleBrandSelect(String(value));
                    }}
                    onClear={() => {
                      setFamilyOptions([]);
                      form.setFieldValue("family", undefined);
                    }}
                  />
                </Form.Item>

                <Form.Item
                  name="family"
                  label={(
                    <div className="flex w-full flex-wrap items-center justify-between gap-3">
                      <span>{messages.fields.familyLabel}</span>
                      <Link
                        href="/request/family"
                        className="text-sm font-medium text-[#007c83] underline"
                      >
                        {messages.actions.requestFamily}
                      </Link>
                    </div>
                  )}
                  rules={[{ required: true, message: messages.validation.familyRequired }]}
                  className="mb-0"
                >
                  <TreeSelect
                    allowClear
                    showSearch
                    size="large"
                    treeDefaultExpandAll
                    treeNodeFilterProp="title"
                    placeholder={messages.fields.familyPlaceholder}
                    treeData={familyTree}
                  />
                </Form.Item>

                <div className="mt-2 md:col-span-2">
                  <h2 className="mb-4 text-lg font-semibold text-slate-900">
                    {messages.sections.media}
                  </h2>
                </div>

                <div className="md:col-span-2 rounded-[1.25rem] border border-dashed border-[#b8dddd] bg-[#f6fbfb] p-5">
                  <EntityImageAssociationField
                    label={messages.fields.mediaLabel}
                    hint={messages.fields.mediaHint}
                    fileList={mediaFiles}
                    onChange={setMediaFiles}
                    uploadButtonLabel={messages.fields.uploadButton}
                    invalidUrlMessage="Enter a valid item image URL."
                    uploadTypeError={messages.uploadTypeError}
                    uploadSizeError={messages.uploadSizeError}
                    externalUrlPlaceholder="https://cdn.example.com/item-photo.jpg"
                  />
                </div>

                <div className="mt-2 md:col-span-2">
                  <h2 className="mb-4 text-lg font-semibold text-slate-900">
                    {messages.sections.resources}
                  </h2>
                </div>

                <Form.List name="resources">
                  {(fields, { add, remove }) => (
                    <div className="md:col-span-2 space-y-3">
                      {fields.map(({ key, name, ...restField }) => (
                        <div
                          key={key}
                          className="grid gap-3 rounded-[1.25rem] border border-[#d9eeee] bg-[#fbffff] p-4 md:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)_auto]"
                        >
                          <Form.Item
                            {...restField}
                            name={[name, "title"]}
                            label={messages.fields.resourceTitleLabel}
                            rules={[{ required: true, message: messages.validation.resourceTitleRequired }]}
                            className="mb-0"
                          >
                            <Input placeholder={messages.fields.resourceTitlePlaceholder} />
                          </Form.Item>
                          <Form.Item
                            {...restField}
                            name={[name, "link"]}
                            label={messages.fields.resourceLinkLabel}
                            rules={[
                              { required: true, message: messages.validation.resourceLinkRequired },
                              {
                                validator: (_, value: string | undefined) =>
                                  !value || isHttpUrl(value)
                                    ? Promise.resolve()
                                    : Promise.reject(new Error(messages.validation.resourceLinkInvalid)),
                              },
                            ]}
                            className="mb-0"
                          >
                            <Input placeholder={messages.fields.resourceLinkPlaceholder} />
                          </Form.Item>
                          <Button
                            danger
                            type="text"
                            icon={<MinusCircleOutlined />}
                            className="mt-0 self-center md:mt-7"
                            onClick={() => remove(name)}
                          />
                        </div>
                      ))}

                      <Button
                        type="dashed"
                        icon={<PlusOutlined />}
                        onClick={() => add({ title: "", link: "" })}
                      >
                        {messages.actions.addResource}
                      </Button>
                    </div>
                  )}
                </Form.List>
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

            <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
              <div>
                {currentStep === 0 ? footerAction : null}
              </div>
              <div className="flex flex-wrap justify-end gap-3">
                {currentStep === 1 ? (
                  <Button onClick={() => setCurrentStep(0)} disabled={submitting}>
                    {messages.actions.previous}
                  </Button>
                ) : null}
                {currentStep === 0 ? (
                  <Button
                    type="primary"
                    onClick={() => void handleNext()}
                    disabled={formDisabled}
                  >
                    {messages.actions.next}
                  </Button>
                ) : (
                  <Button
                    type="primary"
                    loading={submitting}
                    disabled={formDisabled}
                    onClick={() => void handleSubmit()}
                  >
                    {submitActionLabel ?? (requestMode ? "Submit item request" : isEditing ? messages.actions.update : messages.actions.submit)}
                  </Button>
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
