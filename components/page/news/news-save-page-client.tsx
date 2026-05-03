"use client";

import Link from "next/link";
import {
  App as AntdApp,
  Button,
  Checkbox,
  Form,
  Input,
  Result,
  Select,
  Spin,
  Steps,
  Upload,
  type UploadFile,
  type UploadProps,
} from "antd";
import React from "react";

import { MarkdownContent } from "@/components/page/shared/markdown-content";
import { useAuth } from "@/components/providers/auth-provider";
import { useLocale } from "@/components/providers/locale-provider";
import { PageIntro } from "@/components/page/shared/page-intro";
import { MouseRatingInput } from "@/components/page/shared/mouse-rating-input";
import { getAppMessages } from "@/i18n/get-app-messages";
import { fetchBackendWithAuth, unwrapBackendData } from "@/lib/auth-backend-client";
import { resolveEntityId } from "@/lib/stingy-mouse-api";

type NewsSavePageClientProps = {
  initialType: string;
  initialId?: string | null;
  showIntro?: boolean;
};

type OptionRecord = Record<string, unknown>;

type LookupOption = {
  value: string;
  label: string;
};

type ConditionRecord = {
  pkey: string;
  name: string | null;
};

type UserTypeRecord = {
  pkey: string;
  name: string | null;
};

type NewsFormValues = {
  pkey?: string;
  title: string;
  link: string;
  price: string;
  shipping: string;
  formal_price?: string;
  formal_shipping?: string;
  rating: number;
  condition: string;
  buying_condition?: string[];
  YMMV?: boolean;
  timed?: boolean;
  start_time?: string;
  end_time?: string;
  site: string;
  item: string;
  event?: string;
  incentive_amount?: string;
  incentive_info?: string;
  description: string;
};

type UploadUrlResponse = {
  data?: string[];
};

function formatOptionalMoney(value: string | undefined) {
  if (!value?.trim()) {
    return "—";
  }

  return `$${value.trim()}`;
}

function formatDateTimeLabel(value: string | undefined) {
  if (!value?.trim()) {
    return "—";
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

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

function readStringArray(record: Record<string, unknown> | null, key: string) {
  const value = record?.[key];
  if (!Array.isArray(value)) {
    return [];
  }

  return value.filter((entry): entry is string => typeof entry === "string" && entry.trim().length > 0);
}

function toLookupOption(
  record: OptionRecord,
  kind: "site" | "item" | "event" = "item",
): LookupOption {
  const value = resolveEntityId(record, "");
  const primaryLabel =
    kind === "site"
      ? readString(record, ["name", "title", "label", "url", "website", "domain"])
      : readString(record, ["name", "title", "label"]);
  const siteUrl =
    kind === "site"
      ? readString(record, ["url", "website", "domain"])
      : null;
  const label =
    kind === "site" && primaryLabel && siteUrl && primaryLabel !== siteUrl
      ? `${primaryLabel} (${siteUrl})`
      : (primaryLabel ?? value);

  const published = record.published;
  if (published === false) {
    return { value, label: `${label} (Unpublished)` };
  }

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

function mergeSelectedLookupOption(
  selectedValue: string | undefined,
  current: LookupOption[],
  incoming: LookupOption[],
) {
  if (!selectedValue) {
    return incoming;
  }

  const selectedOption =
    incoming.find((option) => option.value === selectedValue) ??
    current.find((option) => option.value === selectedValue);

  return selectedOption ? mergeLookupOptions([selectedOption], incoming) : incoming;
}

function filterLookupOptions(options: LookupOption[], keyword: string) {
  const normalizedKeyword = keyword.trim().toLowerCase();
  if (!normalizedKeyword) {
    return options;
  }

  return options.filter((option) => option.label.toLowerCase().includes(normalizedKeyword));
}

function toDateTimeLocalValue(value: string | null) {
  if (!value) {
    return undefined;
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return undefined;
  }

  const offsetMs = date.getTimezoneOffset() * 60 * 1000;
  return new Date(date.getTime() - offsetMs).toISOString().slice(0, 16);
}

function toIsoDateTime(value: string | undefined) {
  if (!value?.trim()) {
    return null;
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return null;
  }

  return date.toISOString();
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

function parseOptionalNumber(value: string | undefined) {
  if (!value?.trim()) {
    return null;
  }

  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function extractSubmittedNewsId(payload: unknown) {
  const record = asRecord(payload);
  if (!record) {
    return null;
  }

  return readString(record, ["pkey", "id"]) ?? readString(asRecord(record.data), ["pkey", "id"]);
}

export function NewsSavePageClient({
  initialType,
  initialId = null,
  showIntro = true,
}: NewsSavePageClientProps) {
  const auth = useAuth();
  const { locale } = useLocale();
  const { message } = AntdApp.useApp();
  const messages = getAppMessages(locale).newsSave;
  const [form] = Form.useForm<NewsFormValues>();
  const [loading, setLoading] = React.useState(true);
  const [submitting, setSubmitting] = React.useState(false);
  const [currentStep, setCurrentStep] = React.useState(0);
  const [conditionOptions, setConditionOptions] = React.useState<LookupOption[]>([]);
  const [userTypeOptions, setUserTypeOptions] = React.useState<LookupOption[]>([]);
  const [siteOptions, setSiteOptions] = React.useState<LookupOption[]>([]);
  const [itemOptions, setItemOptions] = React.useState<LookupOption[]>([]);
  const [eventOptions, setEventOptions] = React.useState<LookupOption[]>([]);
  const [siteSearchLoading, setSiteSearchLoading] = React.useState(false);
  const [itemSearchLoading, setItemSearchLoading] = React.useState(false);
  const [eventSearchLoading, setEventSearchLoading] = React.useState(false);
  const [mediaFiles, setMediaFiles] = React.useState<UploadFile[]>([]);
  const [previewValues, setPreviewValues] = React.useState<NewsFormValues | null>(null);
  const [submittedNewsId, setSubmittedNewsId] = React.useState<string | null>(null);
  const isEditing = initialType === "news" && Boolean(initialId);
  const timed = Form.useWatch("timed", form);
  const incentiveAmount = Form.useWatch("incentive_amount", form);
  const currentRating = Form.useWatch("rating", form);
  const descriptionPreview = Form.useWatch("description", form);

  const searchTimersRef = React.useRef<Record<"site" | "item" | "event", number | null>>({
    site: null,
    item: null,
    event: null,
  });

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

  const seedEntitySelection = React.useCallback(
    async (kind: "site" | "item" | "event", entityId: string) => {
      const response = await fetchBackendWithAuth<{ data?: OptionRecord }>(
        "/search/type-pkey",
        {
          method: "POST",
          body: JSON.stringify({
            type: kind,
            pkey: entityId,
          }),
        },
      );

      const record = unwrapBackendData(response);
      if (!record) {
        return;
      }

      const option = toLookupOption(record, kind);
      if (kind === "site") {
        setSiteOptions((current) => mergeLookupOptions(current, [option]));
        form.setFieldValue("site", option.value);
        return;
      }

      if (kind === "item") {
        setItemOptions((current) => mergeLookupOptions(current, [option]));
        form.setFieldValue("item", option.value);
        return;
      }

      setEventOptions((current) => mergeLookupOptions(current, [option]));
      form.setFieldValue("event", option.value);
    },
    [form],
  );

  React.useEffect(() => {
    form.setFieldsValue({
      rating: 4,
      incentive_amount: "0",
      YMMV: false,
      timed: false,
      buying_condition: [],
    });
  }, [form]);

  React.useEffect(() => {
    let cancelled = false;
    const searchTimers = searchTimersRef.current;

    const load = async () => {
      setLoading(true);

      try {
        const [conditionsResponse, userTypesResponse] = await Promise.all([
          fetchBackendWithAuth<{ data?: ConditionRecord[] }>("/condition"),
          fetchBackendWithAuth<{ data?: UserTypeRecord[] }>("/user-type/"),
        ]);

        if (cancelled) {
          return;
        }

        const conditions = unwrapBackendData(conditionsResponse) ?? [];
        const userTypes = unwrapBackendData(userTypesResponse) ?? [];

        setConditionOptions(
          conditions
            .filter((record) => record.pkey)
            .map((record) => ({
              value: record.pkey,
              label: record.name?.trim() || record.pkey,
            })),
        );
        setUserTypeOptions(
          userTypes
            .filter((record) => record.pkey)
            .map((record) => ({
              value: record.pkey,
              label: record.name?.trim() || record.pkey,
            })),
        );

        if (isEditing && initialId) {
          const detailResponse = await fetchBackendWithAuth<{ data?: OptionRecord }>(
            `/news/detail/${encodeURIComponent(initialId)}?trackView=false`,
          );
          const detail = unwrapBackendData(detailResponse);

          if (!detail) {
            throw new Error(messages.loadError);
          }

          const site = asRecord(detail.Site);
          const item = asRecord(detail.Item);
          const event = asRecord(detail.Event);
          const condition = asRecord(detail.Condition);
          const images = Array.isArray(detail.media)
            ? detail.media.filter((entry): entry is string => typeof entry === "string" && entry.trim().length > 0)
            : [];

          if (site) {
            setSiteOptions((current) => mergeLookupOptions(current, [toLookupOption(site, "site")]));
          }

          if (item) {
            setItemOptions((current) => mergeLookupOptions(current, [toLookupOption(item, "item")]));
          }

          if (event) {
            setEventOptions((current) => mergeLookupOptions(current, [toLookupOption(event, "event")]));
          }

          setMediaFiles(images.map(toRemoteUploadFile));
          form.setFieldsValue({
            pkey: readString(detail, ["pkey"]) ?? undefined,
            title: readString(detail, ["title"]) ?? "",
            link: readString(detail, ["link"]) ?? "",
            price: String(readNumberLike(detail, ["price"]) ?? ""),
            shipping: String(readNumberLike(detail, ["shipping"]) ?? ""),
            formal_price: (() => {
              const value = readNumberLike(detail, ["formal_price"]);
              return value === null ? undefined : String(value);
            })(),
            formal_shipping: (() => {
              const value = readNumberLike(detail, ["formal_shipping"]);
              return value === null ? undefined : String(value);
            })(),
            rating: Math.max((readNumberLike(detail, ["rating"]) ?? 8) / 2, 0.5),
            condition: readString(condition, ["pkey"]) ?? undefined,
            buying_condition: readStringArray(detail, "buying_condition"),
            YMMV: readBooleanLike(detail, "YMMV"),
            timed: Boolean(readString(detail, ["start_time"]) || readString(detail, ["end_time"])),
            start_time: toDateTimeLocalValue(readString(detail, ["start_time"])),
            end_time: toDateTimeLocalValue(readString(detail, ["end_time"])),
            site: site ? resolveEntityId(site, "") : undefined,
            item: item ? resolveEntityId(item, "") : undefined,
            event: event ? resolveEntityId(event, "") : undefined,
            incentive_amount: String(readNumberLike(detail, ["incentive_amount", "incentiveAmount"]) ?? 0),
            incentive_info:
              readString(detail, ["incentive_info", "incentiveInfo"]) ?? "",
            description: readString(detail, ["description"]) ?? "",
          });
        } else if (initialId && (initialType === "site" || initialType === "item" || initialType === "event")) {
          await seedEntitySelection(initialType, initialId);
        }

        const defaultCondition = conditions.find(
          (record) => record.name?.trim().toLowerCase() === "new",
        );
        if (!isEditing && defaultCondition?.pkey) {
          form.setFieldValue("condition", defaultCondition.pkey);
        }
      } catch (error) {
        console.error(error);
        message.error(messages.loadError);
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    void load();

    return () => {
      cancelled = true;
      for (const timer of Object.values(searchTimers)) {
        if (timer) {
          window.clearTimeout(timer);
        }
      }
    };
  }, [
    form,
    initialId,
    initialType,
    isEditing,
    message,
    messages.loadError,
    seedEntitySelection,
  ]);

  React.useEffect(() => {
    if (timed) {
      return;
    }

    form.setFieldsValue({
      start_time: undefined,
      end_time: undefined,
    });
  }, [form, timed]);

  const runEntitySearch = React.useCallback(
    async (kind: "site" | "item" | "event", keyword: string) => {
      const trimmed = keyword.trim();
      const minimumLength = kind === "site" ? 2 : 3;

      if (trimmed.length < minimumLength) {
        if (kind === "site") {
          setSiteOptions((current) =>
            mergeSelectedLookupOption(form.getFieldValue("site"), current, []),
          );
          setSiteSearchLoading(false);
        } else if (kind === "item") {
          setItemOptions((current) =>
            mergeSelectedLookupOption(form.getFieldValue("item"), current, []),
          );
          setItemSearchLoading(false);
        } else {
          setEventOptions((current) =>
            mergeSelectedLookupOption(form.getFieldValue("event"), current, []),
          );
          setEventSearchLoading(false);
        }
        return;
      }

      if (kind === "site") {
        setSiteSearchLoading(true);
      } else if (kind === "item") {
        setItemSearchLoading(true);
      } else {
        setEventSearchLoading(true);
      }

      try {
        if (kind === "site") {
          const siteQueryVariants = [
            { name: trimmed },
            { url: trimmed },
            { website: trimmed },
            { domain: trimmed },
          ];

          const responses = await Promise.allSettled(
            siteQueryVariants.map((query) =>
              fetchBackendWithAuth<{ data?: OptionRecord[] }>(`/search/${kind}`, {
                method: "POST",
                body: JSON.stringify({
                  ...query,
                  offset: 0,
                  num: 10,
                  getTotalCount: false,
                }),
              }),
            ),
          );

          const nextOptions = responses
            .flatMap((result) =>
              result.status === "fulfilled"
                ? (unwrapBackendData(result.value) ?? []).map((record) =>
                    toLookupOption(record, kind),
                  )
                : [],
            );

          setSiteOptions((current) => {
            if (nextOptions.length > 0) {
              return mergeSelectedLookupOption(form.getFieldValue("site"), current, nextOptions);
            }

            const fallbackOptions = filterLookupOptions(current, trimmed);
            return fallbackOptions.length > 0
              ? mergeSelectedLookupOption(form.getFieldValue("site"), current, fallbackOptions)
              : [];
          });
          return;
        }

        const response = await fetchBackendWithAuth<{ data?: OptionRecord[] }>(
          `/search/${kind}`,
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

        const records = unwrapBackendData(response) ?? [];
        const nextOptions = records.map((record) => toLookupOption(record, kind));

        if (kind === "item") {
          setItemOptions((current) =>
            mergeSelectedLookupOption(form.getFieldValue("item"), current, nextOptions),
          );
        } else {
          setEventOptions((current) =>
            mergeSelectedLookupOption(form.getFieldValue("event"), current, nextOptions),
          );
        }
      } catch (error) {
        console.error(error);
      } finally {
        if (kind === "site") {
          setSiteSearchLoading(false);
        } else if (kind === "item") {
          setItemSearchLoading(false);
        } else {
          setEventSearchLoading(false);
        }
      }
    },
    [form],
  );

  const scheduleSearch = React.useCallback(
    (kind: "site" | "item" | "event", keyword: string) => {
      const existingTimer = searchTimersRef.current[kind];
      if (existingTimer) {
        window.clearTimeout(existingTimer);
      }

      searchTimersRef.current[kind] = window.setTimeout(() => {
        void runEntitySearch(kind, keyword);
      }, 250);
    },
    [runEntitySearch],
  );

  const uploadProps = React.useMemo<UploadProps>(
    () => ({
      multiple: true,
      listType: "picture-card",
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
      "/news/image-upload-url",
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
        title: values.title.trim(),
        site: values.site,
        item: values.item,
        event: values.event || null,
        price: Number(values.price),
        shipping: Number(values.shipping),
        formal_price: parseOptionalNumber(values.formal_price),
        formal_shipping: parseOptionalNumber(values.formal_shipping),
        condition: values.condition,
        incentiveAmount: parseOptionalNumber(values.incentive_amount) ?? 0,
        incentiveInfo: values.incentive_info?.trim() ?? "",
        YMMV: Boolean(values.YMMV),
        description: values.description.trim(),
        buying_condition: values.buying_condition ?? [],
        link: values.link.trim(),
        images,
        start_time: values.timed ? toIsoDateTime(values.start_time) : null,
        end_time: values.timed ? toIsoDateTime(values.end_time) : null,
      };

      if (values.pkey) {
        payload.pkey = values.pkey;
      } else {
        payload.rating = Math.round((values.rating || 0) * 2);
      }

      const response = await fetchBackendWithAuth("/news", {
        method: values.pkey ? "PUT" : "POST",
        body: JSON.stringify(payload),
      });

      setSubmittedNewsId(values.pkey ?? extractSubmittedNewsId(response) ?? null);
      message.success(values.pkey ? messages.updateSuccess : messages.submitSuccess);
      setCurrentStep(2);
    } catch (error) {
      console.error(error);
      message.error(messages.submitError);
    } finally {
      setSubmitting(false);
    }
  }, [
    form,
    message,
    messages.submitError,
    messages.submitSuccess,
    messages.updateSuccess,
    uploadLocalImages,
  ]);

  const handleAddAnother = React.useCallback(() => {
    const defaultCondition = conditionOptions.find(
      (record) => record.label.trim().toLowerCase() === "new",
    );

    setCurrentStep(0);
    setPreviewValues(null);
    setSubmittedNewsId(null);
    setMediaFiles([]);
    setSiteOptions([]);
    setItemOptions([]);
    setEventOptions([]);
    form.resetFields();
    form.setFieldsValue({
      rating: 4,
      condition: defaultCondition?.value,
      incentive_amount: "0",
      YMMV: false,
      timed: false,
      buying_condition: [],
    });
  }, [conditionOptions, form]);

  const currentValues = previewValues ?? form.getFieldsValue(true);
  const selectedConditionLabel =
    conditionOptions.find((option) => option.value === currentValues.condition)?.label ?? "—";
  const selectedSiteLabel =
    siteOptions.find((option) => option.value === currentValues.site)?.label ?? "—";
  const selectedItemLabel =
    itemOptions.find((option) => option.value === currentValues.item)?.label ?? "—";
  const selectedEventLabel =
    eventOptions.find((option) => option.value === currentValues.event)?.label ?? "—";
  const selectedBuyingConditions = (currentValues.buying_condition ?? [])
    .map((value: string) => userTypeOptions.find((option) => option.value === value)?.label ?? value)
    .filter(Boolean);
  const previewDescription = currentValues.description ?? "";
  const formDisabled = !auth.profile || submitting || loading;
  const introTitle = isEditing ? messages.updateTitle : messages.createTitle;
  const introDescription = isEditing
    ? messages.updateDescription
    : messages.createDescription;

  return (
    <section className="space-y-8">
      {showIntro ? (
        <PageIntro
          eyebrow={messages.eyebrow}
          title={introTitle}
          description={introDescription}
        />
      ) : null}

      <div className="rounded-[1.5rem] border border-[#d9eeee] bg-white p-5 shadow-[0_20px_50px_rgba(15,23,42,0.07)] sm:p-6">
        {!auth.profile && !auth.loading ? (
          <div className="mb-4 rounded-[1.25rem] border border-dashed border-[#b8dddd] bg-[#f6fbfb] p-4 text-sm leading-7 text-slate-600">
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
          className="mb-6"
        />

        <div className="h-3" aria-hidden="true" />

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
              submittedNewsId ? (
                <Link key="view" href={`/news-detail/${encodeURIComponent(submittedNewsId)}`}>
                  <Button>{messages.actions.viewNews}</Button>
                </Link>
              ) : null,
              <Link key="browse" href="/news-list">
                <Button>{messages.actions.browseNews}</Button>
              </Link>,
            ].filter(Boolean)}
          />
        ) : currentStep === 0 ? (
          <Form
            form={form}
            layout="vertical"
            disabled={formDisabled}
            className="grid gap-x-3 md:grid-cols-2 [&_.ant-form-item]:mb-4"
          >
              <div className="md:col-span-2">
                <h2 className="mb-3 text-base font-semibold text-slate-900">
                  {messages.sections.basics}
                </h2>
              </div>

              <Form.Item
                name="title"
                label={messages.fields.titleLabel}
                className="md:col-span-2"
                rules={[{ required: true, message: messages.validation.titleRequired }]}
              >
                <Input size="large" placeholder={messages.fields.titlePlaceholder} />
              </Form.Item>

              <Form.Item
                name="link"
                label={messages.fields.linkLabel}
                className="md:col-span-2"
                rules={[
                  { required: true, message: messages.validation.linkRequired },
                  {
                    validator: (_, value: string | undefined) =>
                      !value || isHttpUrl(value)
                        ? Promise.resolve()
                        : Promise.reject(new Error(messages.validation.linkInvalid)),
                  },
                ]}
              >
                <Input size="large" placeholder={messages.fields.linkPlaceholder} />
              </Form.Item>

              <Form.Item
                name="price"
                label={messages.fields.priceLabel}
                rules={[{ required: true, message: messages.validation.priceRequired }]}
              >
                <Input size="large" prefix="$" inputMode="decimal" />
              </Form.Item>

              <Form.Item
                name="shipping"
                label={messages.fields.shippingLabel}
                rules={[{ required: true, message: messages.validation.shippingRequired }]}
              >
                <Input size="large" prefix="$" inputMode="decimal" />
              </Form.Item>

              <Form.Item name="formal_price" label={messages.fields.formalPriceLabel}>
                <Input size="large" prefix="$" inputMode="decimal" />
              </Form.Item>

              <Form.Item name="formal_shipping" label={messages.fields.formalShippingLabel}>
                <Input size="large" prefix="$" inputMode="decimal" />
              </Form.Item>

              {!isEditing ? (
                <Form.Item
                  name="rating"
                  label={messages.fields.ratingLabel}
                  className="md:col-span-2"
                  rules={[{ required: true, message: messages.validation.ratingRequired }]}
                >
                  <MouseRatingInput
                    value={currentRating ?? 4}
                    onChange={(value) => form.setFieldValue("rating", value)}
                  />
                </Form.Item>
              ) : null}

              <div className="md:col-span-2">
                <h2 className="mb-3 mt-1 text-base font-semibold text-slate-900">
                  {messages.sections.associations}
                </h2>
              </div>

              <Form.Item
                name="condition"
                label={messages.fields.conditionLabel}
                rules={[{ required: true, message: messages.validation.conditionRequired }]}
              >
                <Select
                  size="large"
                  options={conditionOptions}
                  optionFilterProp="label"
                  showSearch
                />
              </Form.Item>

              <Form.Item
                name="buying_condition"
                label={messages.fields.buyingConditionLabel}
              >
                <Select
                  mode="multiple"
                  allowClear
                  size="large"
                  options={userTypeOptions}
                  placeholder={messages.fields.buyingConditionPlaceholder}
                  optionFilterProp="label"
                />
              </Form.Item>

              <Form.Item
                name="site"
                label={messages.fields.siteLabel}
                rules={[{ required: true, message: messages.validation.siteRequired }]}
              >
                <Select
                  allowClear
                  showSearch
                  filterOption={false}
                  size="large"
                  options={siteOptions}
                  placeholder={messages.fields.sitePlaceholder}
                  notFoundContent={
                    siteSearchLoading ? messages.searching : messages.typeMoreToSearch
                  }
                  onSearch={(value) => scheduleSearch("site", value)}
                  loading={siteSearchLoading}
                />
              </Form.Item>

              <Form.Item
                name="item"
                label={messages.fields.itemLabel}
                rules={[{ required: true, message: messages.validation.itemRequired }]}
              >
                <Select
                  allowClear
                  showSearch
                  filterOption={false}
                  size="large"
                  options={itemOptions}
                  placeholder={messages.fields.itemPlaceholder}
                  notFoundContent={
                    itemSearchLoading ? messages.searching : messages.typeMoreToSearch
                  }
                  onSearch={(value) => scheduleSearch("item", value)}
                  loading={itemSearchLoading}
                />
              </Form.Item>

              <Form.Item name="event" label={messages.fields.eventLabel} className="md:col-span-2">
                <Select
                  allowClear
                  showSearch
                  filterOption={false}
                  size="large"
                  options={eventOptions}
                  placeholder={messages.fields.eventPlaceholder}
                  notFoundContent={
                    eventSearchLoading ? messages.searching : messages.typeMoreToSearch
                  }
                  onSearch={(value) => scheduleSearch("event", value)}
                  loading={eventSearchLoading}
                />
              </Form.Item>

              <div className="md:col-span-2">
                <h2 className="mb-3 mt-1 text-base font-semibold text-slate-900">
                  {messages.sections.timing}
                </h2>
              </div>

              <Form.Item
                name="timed"
                valuePropName="checked"
                className="md:col-span-2 mb-0"
              >
                <Checkbox>{messages.fields.timedLabel}</Checkbox>
              </Form.Item>

              <Form.Item
                name="start_time"
                label={messages.fields.startLabel}
                rules={[
                  {
                    validator: (_, value: string | undefined) =>
                      !timed || value
                        ? Promise.resolve()
                        : Promise.reject(new Error(messages.validation.startRequired)),
                  },
                ]}
              >
                <Input size="large" type="datetime-local" disabled={!timed} />
              </Form.Item>

              <Form.Item
                name="end_time"
                label={messages.fields.endLabel}
                dependencies={["start_time", "timed"]}
                rules={[
                  {
                    validator: (_, value: string | undefined) => {
                      if (!timed) {
                        return Promise.resolve();
                      }

                      if (!value) {
                        return Promise.reject(new Error(messages.validation.endRequired));
                      }

                      const startValue = form.getFieldValue("start_time");
                      if (startValue && new Date(value) < new Date(startValue)) {
                        return Promise.reject(new Error(messages.validation.endAfterStart));
                      }

                      return Promise.resolve();
                    },
                  },
                ]}
              >
                <Input size="large" type="datetime-local" disabled={!timed} />
              </Form.Item>

              <div className="md:col-span-2">
                <h2 className="mb-3 mt-1 text-base font-semibold text-slate-900">
                  {messages.sections.extras}
                </h2>
              </div>

              <Form.Item name="YMMV" valuePropName="checked" className="md:col-span-2 mb-0">
                <Checkbox>{messages.fields.ymmvLabel}</Checkbox>
              </Form.Item>

              <Form.Item name="incentive_amount" label={messages.fields.incentiveAmountLabel}>
                <Input size="large" prefix="$" inputMode="decimal" />
              </Form.Item>

              <Form.Item name="incentive_info" label={messages.fields.incentiveInfoLabel}>
                <Input
                  size="large"
                  disabled={(parseOptionalNumber(incentiveAmount) ?? 0) <= 0}
                  placeholder={messages.fields.incentiveInfoPlaceholder}
                />
              </Form.Item>

              <Form.Item
                name="description"
                label={messages.fields.descriptionLabel}
                className="md:col-span-2"
                rules={[{ required: true, message: messages.validation.descriptionRequired }]}
              >
                <Input.TextArea
                  rows={6}
                  placeholder={messages.fields.descriptionPlaceholder}
                />
              </Form.Item>

              {descriptionPreview?.trim() ? (
                <div className="md:col-span-2 rounded-[1.25rem] border border-[#d9eeee] bg-[#fbffff] p-4">
                  <MarkdownContent content={descriptionPreview} />
                </div>
              ) : null}

              <div className="md:col-span-2">
                <Form.Item label={messages.fields.imagesLabel} className="mb-2">
                  <Upload {...uploadProps}>
                    <div className="px-2 text-center text-sm text-slate-600">
                      {messages.uploadButton}
                    </div>
                  </Upload>
                </Form.Item>
                <p className="mb-0 text-sm leading-6 text-slate-500">
                  {messages.uploadHint}
                </p>
              </div>

              <div className="mt-2 flex md:col-span-2">
                <Button
                  type="primary"
                  size="large"
                  onClick={() => void handleNext()}
                  disabled={!auth.profile}
                >
                  {messages.actions.next}
                </Button>
              </div>
          </Form>
        ) : (
          <div className="space-y-4">
            <div className="rounded-[1.25rem] border border-[#d9eeee] bg-[#fbffff] p-4">
              <h2 className="text-xl font-semibold text-slate-900">
                {currentValues.title || messages.preview.untitled}
              </h2>
              <div className="mt-4 grid gap-3 text-sm text-slate-600 md:grid-cols-2 xl:grid-cols-4">
                <div>
                  <p className="m-0 text-xs font-semibold uppercase tracking-[0.16em] text-[#0b7178]">
                    {messages.fields.priceLabel}
                  </p>
                  <p className="m-0 mt-1">{formatOptionalMoney(currentValues.price)}</p>
                </div>
                <div>
                  <p className="m-0 text-xs font-semibold uppercase tracking-[0.16em] text-[#0b7178]">
                    {messages.fields.shippingLabel}
                  </p>
                  <p className="m-0 mt-1">{formatOptionalMoney(currentValues.shipping)}</p>
                </div>
                <div>
                  <p className="m-0 text-xs font-semibold uppercase tracking-[0.16em] text-[#0b7178]">
                    {messages.fields.formalPriceLabel}
                  </p>
                  <p className="m-0 mt-1">{formatOptionalMoney(currentValues.formal_price)}</p>
                </div>
                <div>
                  <p className="m-0 text-xs font-semibold uppercase tracking-[0.16em] text-[#0b7178]">
                    {messages.fields.formalShippingLabel}
                  </p>
                  <p className="m-0 mt-1">{formatOptionalMoney(currentValues.formal_shipping)}</p>
                </div>
              </div>
            </div>

            <div className="grid gap-4 lg:grid-cols-[minmax(0,1.3fr)_minmax(280px,0.7fr)]">
              <div className="space-y-4">
                <div className="rounded-[1.25rem] border border-[#d9eeee] bg-white p-4">
                  <h3 className="text-sm font-semibold uppercase tracking-[0.16em] text-[#0b7178]">
                    {messages.sections.associations}
                  </h3>
                  <dl className="mt-3 grid gap-3 text-sm text-slate-600 md:grid-cols-2">
                    <div>
                      <dt className="font-medium text-slate-900">{messages.fields.siteLabel}</dt>
                      <dd className="m-0 mt-1">{selectedSiteLabel}</dd>
                    </div>
                    <div>
                      <dt className="font-medium text-slate-900">{messages.fields.itemLabel}</dt>
                      <dd className="m-0 mt-1">{selectedItemLabel}</dd>
                    </div>
                    <div>
                      <dt className="font-medium text-slate-900">{messages.fields.conditionLabel}</dt>
                      <dd className="m-0 mt-1">{selectedConditionLabel}</dd>
                    </div>
                    <div>
                      <dt className="font-medium text-slate-900">{messages.fields.eventLabel}</dt>
                      <dd className="m-0 mt-1">{selectedEventLabel}</dd>
                    </div>
                    <div className="md:col-span-2">
                      <dt className="font-medium text-slate-900">{messages.fields.buyingConditionLabel}</dt>
                      <dd className="m-0 mt-1">
                        {selectedBuyingConditions.length
                          ? selectedBuyingConditions.join(", ")
                          : messages.preview.none}
                      </dd>
                    </div>
                  </dl>
                </div>

                <div className="rounded-[1.25rem] border border-[#d9eeee] bg-white p-4">
                  <h3 className="text-sm font-semibold uppercase tracking-[0.16em] text-[#0b7178]">
                    {messages.sections.timing}
                  </h3>
                  <dl className="mt-3 grid gap-3 text-sm text-slate-600 md:grid-cols-2">
                    <div>
                      <dt className="font-medium text-slate-900">{messages.fields.timedLabel}</dt>
                      <dd className="m-0 mt-1">
                        {currentValues.timed ? messages.preview.enabled : messages.preview.disabled}
                      </dd>
                    </div>
                    <div>
                      <dt className="font-medium text-slate-900">{messages.fields.ymmvLabel}</dt>
                      <dd className="m-0 mt-1">
                        {currentValues.YMMV ? messages.preview.enabled : messages.preview.disabled}
                      </dd>
                    </div>
                    <div>
                      <dt className="font-medium text-slate-900">{messages.fields.startLabel}</dt>
                      <dd className="m-0 mt-1">{formatDateTimeLabel(currentValues.start_time)}</dd>
                    </div>
                    <div>
                      <dt className="font-medium text-slate-900">{messages.fields.endLabel}</dt>
                      <dd className="m-0 mt-1">{formatDateTimeLabel(currentValues.end_time)}</dd>
                    </div>
                  </dl>
                </div>

                <div className="rounded-[1.25rem] border border-[#d9eeee] bg-white p-4">
                  <h3 className="text-sm font-semibold uppercase tracking-[0.16em] text-[#0b7178]">
                    {messages.fields.descriptionLabel}
                  </h3>
                  <div className="mt-3 rounded-[1rem] border border-[#d9eeee] bg-[#fbffff] p-3">
                    {previewDescription.trim() ? (
                      <MarkdownContent content={previewDescription} />
                    ) : (
                      <p className="m-0 text-sm text-slate-500">{messages.preview.noDescription}</p>
                    )}
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <div className="rounded-[1.25rem] border border-[#d9eeee] bg-white p-4">
                  <h3 className="text-sm font-semibold uppercase tracking-[0.16em] text-[#0b7178]">
                    {messages.sections.extras}
                  </h3>
                  <dl className="mt-3 grid gap-3 text-sm text-slate-600">
                    <div>
                      <dt className="font-medium text-slate-900">{messages.fields.linkLabel}</dt>
                      <dd className="m-0 mt-1 break-all">
                        <a href={currentValues.link} target="_blank" rel="noreferrer">
                          {currentValues.link}
                        </a>
                      </dd>
                    </div>
                    {!isEditing ? (
                      <div>
                        <dt className="font-medium text-slate-900">{messages.fields.ratingLabel}</dt>
                        <dd className="m-0 mt-2">
                          <MouseRatingInput
                            value={currentValues.rating ?? 4}
                            onChange={() => undefined}
                            disabled
                          />
                        </dd>
                      </div>
                    ) : null}
                    <div>
                      <dt className="font-medium text-slate-900">{messages.fields.incentiveAmountLabel}</dt>
                      <dd className="m-0 mt-1">{formatOptionalMoney(currentValues.incentive_amount)}</dd>
                    </div>
                    <div>
                      <dt className="font-medium text-slate-900">{messages.fields.incentiveInfoLabel}</dt>
                      <dd className="m-0 mt-1">
                        {currentValues.incentive_info?.trim() || messages.preview.none}
                      </dd>
                    </div>
                  </dl>
                </div>

                <div className="rounded-[1.25rem] border border-[#d9eeee] bg-white p-4">
                  <h3 className="text-sm font-semibold uppercase tracking-[0.16em] text-[#0b7178]">
                    {messages.fields.imagesLabel}
                  </h3>
                  {previewImageUrls.length ? (
                    <div className="mt-3 grid grid-cols-2 gap-2.5">
                      {previewImageUrls.map((image) => (
                        <div
                          key={image.key}
                          className="overflow-hidden rounded-[1rem] border border-[#d9eeee] bg-[#f4fbfb]"
                        >
                          <img
                            src={image.url}
                            alt=""
                            className="h-32 w-full object-cover"
                          />
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="mt-4 mb-0 text-sm text-slate-500">{messages.preview.noImages}</p>
                  )}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-2.5">
              <Button size="large" onClick={() => setCurrentStep(0)}>
                {messages.actions.previous}
              </Button>
              <Button
                type="primary"
                size="large"
                loading={submitting}
                onClick={() => void handleSubmit()}
                disabled={!auth.profile}
              >
                {isEditing ? messages.actions.update : messages.actions.submit}
              </Button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
