/* eslint-disable @next/next/no-img-element */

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
  TreeSelect,
  Upload,
  type UploadFile,
  type UploadProps,
} from "antd";
import { MinusCircleOutlined, PlusOutlined } from "@ant-design/icons";
import React from "react";

import { MarkdownContent } from "@/components/page/shared/markdown-content";
import { PageIntro } from "@/components/page/shared/page-intro";
import { MouseRatingInput } from "@/components/page/shared/mouse-rating-input";
import { useAuth } from "@/components/providers/auth-provider";
import { useLocale } from "@/components/providers/locale-provider";
import { getAppMessages } from "@/i18n/get-app-messages";
import { fetchBackendWithAuth, unwrapBackendData } from "@/lib/auth-backend-client";
import { resolveEntityId } from "@/lib/stingy-mouse-api";

type ItemSavePageClientProps = {
  initialType: string;
  initialId?: string | null;
  showIntro?: boolean;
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

type UploadUrlResponse = {
  data?: string[];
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

function toRemoteUploadFile(url: string, index: number): UploadFile {
  let fileName = url;

  try {
    const parsed = new URL(url);
    fileName = parsed.pathname.split("/").filter(Boolean).pop() ?? url;
  } catch {
    fileName = url.split("/").filter(Boolean).pop() ?? url;
  }

  return {
    uid: `remote-${index}-${fileName}`,
    name: fileName,
    status: "done",
    url,
  };
}

function buildPublicUploadUrl(uploadUrl: string) {
  const parsed = new URL(uploadUrl);
  return `${parsed.protocol}//${parsed.host}${parsed.pathname}`;
}

function isHttpUrl(value: string) {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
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

export function ItemSavePageClient({
  initialType,
  initialId = null,
  showIntro = true,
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
  const currentRating = Form.useWatch("rating", form);
  const descriptionPreview = Form.useWatch("description", form);

  const familyTree = React.useMemo(() => buildFamilyTree(familyOptions), [familyOptions]);

  const previewImageUrls = React.useMemo(() => {
    return mediaFiles.map((file, index) => {
      if (typeof file.url === "string" && file.url.trim()) {
        return {
          key: file.uid || `remote-${index}`,
          url: file.url,
        };
      }

      if (typeof file.thumbUrl === "string" && file.thumbUrl.trim()) {
        return {
          key: file.uid || `thumb-${index}`,
          url: file.thumbUrl,
        };
      }

      if (file.originFileObj) {
        return {
          key: file.uid || `local-${index}`,
          url: URL.createObjectURL(file.originFileObj),
          temporary: true,
        };
      }

      return null;
    }).filter((entry): entry is { key: string; url: string; temporary?: boolean } => Boolean(entry));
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

  const uploadProps = React.useMemo<UploadProps>(
    () => ({
      accept: "image/*",
      multiple: true,
      fileList: mediaFiles,
      beforeUpload: (file) => {
        if (!file.type.startsWith("image/")) {
          message.error(messages.uploadTypeError);
          return Upload.LIST_IGNORE;
        }

        if (file.size / 1024 / 1024 > 5) {
          message.error(messages.uploadSizeError);
          return Upload.LIST_IGNORE;
        }

        return false;
      },
      onChange: ({ fileList }) => {
        setMediaFiles(fileList);
      },
      onRemove: (file) => {
        setMediaFiles((current) => current.filter((entry) => entry.uid !== file.uid));
      },
    }),
    [mediaFiles, message, messages.uploadSizeError, messages.uploadTypeError],
  );

  const uploadLocalImages = React.useCallback(async () => {
    const remoteUrls = mediaFiles
      .map((file) => file.url)
      .filter((url): url is string => typeof url === "string" && url.trim().length > 0);

    const localFiles = mediaFiles.filter((file) => Boolean(file.originFileObj));
    if (!localFiles.length) {
      return remoteUrls;
    }

    const signedUrlResponse = await fetchBackendWithAuth<UploadUrlResponse>(
      "/item/image-upload-url",
      {
        method: "POST",
        body: JSON.stringify({
          images: localFiles.map((file) => {
            const originFile = file.originFileObj;
            const extension = file.name.split(".").pop()?.toLowerCase() ?? "";

            return {
              filetype: originFile?.type ?? file.type ?? "image/jpeg",
              extension,
            };
          }),
        }),
      },
    );

    const signedUrls = unwrapBackendData(signedUrlResponse) ?? [];
    if (signedUrls.length !== localFiles.length) {
      throw new Error(messages.uploadUrlError);
    }

    const uploadedUrls: string[] = [];

    for (const [index, signedUrl] of signedUrls.entries()) {
      const originFile = localFiles[index].originFileObj;
      if (!originFile) {
        continue;
      }

      const uploadResponse = await fetch(signedUrl, {
        method: "PUT",
        mode: "cors",
        body: originFile,
        headers: {
          "Content-Type": originFile.type,
        },
      });

      if (!uploadResponse.ok) {
        throw new Error(`${uploadResponse.status} ${uploadResponse.statusText}`);
      }

      uploadedUrls.push(buildPublicUploadUrl(signedUrl));
    }

    return [...remoteUrls, ...uploadedUrls];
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
    const values = await form.validateFields();
    setPreviewValues(values);
    setCurrentStep(1);
  }, [form]);

  const handleSubmit = React.useCallback(async () => {
    const values = await form.validateFields();
    setSubmitting(true);

    try {
      const images = await uploadLocalImages();
      const payload: Record<string, unknown> = {
        name: values.name.trim(),
        brand: values.brand,
        model: values.model.trim(),
        images,
        year: Number(values.year),
        family: values.family,
        resources: JSON.stringify((values.resources ?? []).filter((resource) => {
          return Boolean(resource?.title?.trim() || resource?.link?.trim());
        })),
        description: buildDescriptionForSubmit(values.description),
        barcode: values.barcode?.trim() || "",
        barcode_type: values.barcode_type?.trim() || "",
        disable_scraping: !values.scraping,
      };

      if (values.pkey) {
        payload.pkey = values.pkey;
      } else {
        payload.rating = Math.round((values.rating || 0) * 2);
      }

      const response = await fetchBackendWithAuth("/item", {
        method: values.pkey ? "PUT" : "POST",
        body: JSON.stringify(payload),
      });

      setSubmittedItemId(values.pkey ?? extractSubmittedItemId(response) ?? null);
      message.success(values.pkey ? messages.updateSuccess : messages.submitSuccess);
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
  const previewDescription = currentValues.description ?? "";
  const formDisabled = !auth.profile || submitting || loading;
  const introTitle = isEditing ? messages.updateTitle : messages.title;
  const introDescription = isEditing ? messages.updateDescription : messages.createDescription;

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

        {loading ? (
          <div className="flex min-h-[420px] items-center justify-center">
            <Spin size="large" />
          </div>
        ) : currentStep === 2 ? (
          <Result
            status="success"
            title={messages.completion.title}
            subTitle={messages.completion.description}
            extra={[
              <Button key="again" type="primary" onClick={() => handleAddAnother()}>
                {messages.actions.addAnother}
              </Button>,
              submittedItemId ? (
                <Link key="view" href={`/item-detail/${encodeURIComponent(submittedItemId)}`}>
                  <Button>{messages.actions.viewItem}</Button>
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
                  name="model"
                  label={messages.fields.modelLabel}
                  rules={[{ required: true, message: messages.validation.modelRequired }]}
                >
                  <Input size="large" placeholder={messages.fields.modelPlaceholder} />
                </Form.Item>

                <Form.Item
                  name="scraping"
                  label={messages.fields.scrapingLabel}
                  valuePropName="checked"
                >
                  <Switch />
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

                <Form.Item
                  name="description"
                  label={messages.fields.descriptionLabel}
                  className="md:col-span-2"
                  rules={[{ required: true, message: messages.validation.descriptionRequired }]}
                >
                  <Input.TextArea rows={10} placeholder={messages.fields.descriptionPlaceholder} />
                </Form.Item>

                {descriptionPreview?.trim() ? (
                  <div className="md:col-span-2 rounded-[1.25rem] border border-[#d9eeee] bg-[#fbffff] p-5">
                    <MarkdownContent content={descriptionPreview} />
                  </div>
                ) : null}

                <div className="mt-2 md:col-span-2">
                  <h2 className="mb-4 text-lg font-semibold text-slate-900">
                    {messages.sections.associations}
                  </h2>
                </div>

                <div className="md:col-span-2 grid gap-4 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-start">
                  <Form.Item
                    name="brand"
                    label={messages.fields.brandLabel}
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
                  <Link
                    href="/request/brand"
                    className="mt-0 text-sm font-medium text-[#007c83] underline lg:mt-9"
                  >
                    {messages.actions.requestBrand}
                  </Link>
                </div>

                <div className="md:col-span-2 grid gap-4 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-start">
                  <Form.Item
                    name="family"
                    label={messages.fields.familyLabel}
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
                  <Link
                    href="/request/family"
                    className="mt-0 text-sm font-medium text-[#007c83] underline lg:mt-9"
                  >
                    {messages.actions.requestFamily}
                  </Link>
                </div>

                <div className="mt-2 md:col-span-2">
                  <h2 className="mb-4 text-lg font-semibold text-slate-900">
                    {messages.sections.media}
                  </h2>
                </div>

                <div className="md:col-span-2 rounded-[1.25rem] border border-dashed border-[#b8dddd] bg-[#f6fbfb] p-5">
                  <p className="mb-3 text-sm font-medium text-slate-900">
                    {messages.fields.mediaLabel}
                  </p>
                  <Upload {...uploadProps}>
                    <Button icon={<PlusOutlined />}>{messages.fields.uploadButton}</Button>
                  </Upload>
                  <p className="mt-3 text-sm leading-6 text-slate-500">
                    {messages.fields.mediaHint}
                  </p>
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
                <div className="rounded-[1.25rem] border border-[#d9eeee] bg-[#fbffff] p-5">
                  <h2 className="text-xl font-semibold text-slate-900">
                    {currentValues.name || messages.preview.untitled}
                  </h2>
                  <div className="mt-4 grid gap-3 text-sm text-slate-600 md:grid-cols-2 xl:grid-cols-4">
                    <div>
                      <p className="m-0 text-xs font-semibold uppercase tracking-[0.16em] text-[#0b7178]">
                        {messages.fields.brandLabel}
                      </p>
                      <p className="m-0 mt-1">{selectedBrandLabel ?? "—"}</p>
                    </div>
                    <div>
                      <p className="m-0 text-xs font-semibold uppercase tracking-[0.16em] text-[#0b7178]">
                        {messages.fields.familyLabel}
                      </p>
                      <p className="m-0 mt-1">{selectedFamilyLabel ?? "—"}</p>
                    </div>
                    <div>
                      <p className="m-0 text-xs font-semibold uppercase tracking-[0.16em] text-[#0b7178]">
                        {messages.fields.yearLabel}
                      </p>
                      <p className="m-0 mt-1">{currentValues.year ?? "—"}</p>
                    </div>
                    <div>
                      <p className="m-0 text-xs font-semibold uppercase tracking-[0.16em] text-[#0b7178]">
                        {messages.fields.modelLabel}
                      </p>
                      <p className="m-0 mt-1">{currentValues.model || "—"}</p>
                    </div>
                  </div>

                  <div className="mt-5">
                    <p className="m-0 text-xs font-semibold uppercase tracking-[0.16em] text-[#0b7178]">
                      {messages.fields.descriptionLabel}
                    </p>
                    {previewDescription.trim() ? (
                      <MarkdownContent
                        content={previewDescription}
                        className="mt-2 text-sm leading-7 text-slate-700"
                      />
                    ) : (
                      <p className="m-0 mt-2 text-sm text-slate-500">
                        {messages.preview.noDescription}
                      </p>
                    )}
                  </div>
                </div>

                <div className="rounded-[1.25rem] border border-[#d9eeee] bg-[#fbffff] p-5">
                  <h3 className="text-lg font-semibold text-slate-900">
                    {messages.sections.media}
                  </h3>
                  {previewImageUrls.length ? (
                    <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                      {previewImageUrls.map((image) => (
                        <img
                          key={image.key}
                          src={image.url}
                          alt=""
                          className="aspect-square w-full border border-[#d9eeee] object-cover"
                        />
                      ))}
                    </div>
                  ) : (
                    <p className="m-0 mt-3 text-sm text-slate-500">
                      {messages.preview.noImages}
                    </p>
                  )}
                </div>

                <div className="rounded-[1.25rem] border border-[#d9eeee] bg-[#fbffff] p-5">
                  <h3 className="text-lg font-semibold text-slate-900">
                    {messages.sections.resources}
                  </h3>
                  {currentValues.resources?.filter((resource: { title?: string; link?: string }) => resource?.title || resource?.link).length ? (
                    <div className="mt-4 space-y-3">
                      {currentValues.resources
                         ?.filter((resource: { title?: string; link?: string }) => resource?.title || resource?.link)
                         .map((resource: { title?: string; link?: string }, index: number) => (
                          <div key={`${resource?.link ?? "resource"}-${index}`} className="border border-[#d9eeee] p-4">
                            <p className="m-0 font-medium text-slate-900">
                              {resource?.title || messages.preview.untitledResource}
                            </p>
                            {resource?.link ? (
                              <a
                                href={resource.link}
                                target="_blank"
                                rel="noreferrer"
                                className="mt-1 inline-block text-sm text-[#007c83] underline"
                              >
                                {resource.link}
                              </a>
                            ) : null}
                          </div>
                        ))}
                    </div>
                  ) : (
                    <p className="m-0 mt-3 text-sm text-slate-500">
                      {messages.preview.noResources}
                    </p>
                  )}
                </div>
              </div>
            )}

            <div className="mt-8 flex flex-wrap justify-end gap-3">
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
                  {isEditing ? messages.actions.update : messages.actions.submit}
                </Button>
              )}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
