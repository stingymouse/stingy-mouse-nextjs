"use client";

import {
  App as AntdApp,
  Button,
  Form,
  Result,
  Spin,
  type UploadFile,
} from "antd";
import React from "react";

import { NewsDetailPage } from "@/components/page/news/news-detail-page";
import { AppButtonLink } from "@/components/page/shared/app-button-link";
import {
  NewsAssociationsSection,
  NewsBasicsSection,
  NewsExtrasSection,
  NewsTimingSection,
} from "@/components/page/news/news-save-sections";
import { useAuth } from "@/components/providers/auth-provider";
import { useLocale } from "@/components/providers/locale-provider";
import { PageIntro } from "@/components/page/shared/page-intro";
import {
  SaveEditorActionsRow,
  SaveEditorErrorAlert,
  SaveEditorNotices,
  SaveEditorPreviewBanner,
  SaveEditorSteps,
  SaveEditorSurface,
  SaveEditorTitleWithType,
} from "@/components/page/shared/save-editor-chrome";
import { getAppMessages } from "@/i18n/get-app-messages";
import {
  fetchBackendWithAuth,
  unwrapBackendData,
} from "@/lib/auth-backend-client";
import {
  isFormFieldsValid,
  useEntityFormSubmit,
} from "@/lib/entity-form-submit";
import {
  buildPreviewImageUrls,
  isHttpUrl,
  toRemoteUploadFile,
  uploadManagedImages,
} from "@/lib/entity-image-files";
import { asRecord, canEditEntity } from "@/lib/entity-management";
import {
  DEFAULT_SUPPORTED_SCRAPE_SITES,
  matchSupportedScrapeSite,
  type SupportedScrapeSite,
} from "@/lib/scrape-targets";
import { EntityRecord, resolveEntityId } from "@/lib/stingy-mouse-api";

type NewsSavePageClientProps = {
  initialType: string;
  initialId?: string | null;
  showIntro?: boolean;
  footerAction?: React.ReactNode;
  onViewNews?: () => void;
  onSelectTypeStep?: () => void;
  submitActionLabel?: string;
  initialDraft?: Partial<NewsFormValues> & { images?: string[] } | null;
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
  is_discussion?: boolean;
  title: string;
  link?: string;
  price?: string;
  shipping?: string;
  formal_price?: string;
  formal_shipping?: string;
  rating?: number;
  condition?: string;
  buying_condition?: string[];
  YMMV?: boolean;
  bulk_deal?: boolean;
  bulk_quantity?: string;
  enable_scraping?: boolean;
  timed?: boolean;
  start_time?: string;
  end_time?: string;
  site?: string;
  item?: string;
  event?: string;
  incentive_amount?: string;
  incentive_info?: string;
  description: string;
};

function sanitizeString(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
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
  unpublishedSuffix = "Unpublished",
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
    return { value, label: `${label} (${unpublishedSuffix})` };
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

function parseOptionalNumber(value: string | undefined) {
  if (!value?.trim()) {
    return null;
  }

  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function buildPreviewNewsEntity({
  values,
  selectedSiteLabel,
  selectedItemLabel,
  selectedConditionLabel,
  selectedEventLabel,
  selectedBuyingConditions,
  previewImageUrls,
  authorName,
}: {
  values: NewsFormValues;
  selectedSiteLabel: string;
  selectedItemLabel: string;
  selectedConditionLabel: string;
  selectedEventLabel: string;
  selectedBuyingConditions: string[];
  previewImageUrls: Array<{ url: string }>;
  authorName: string | null;
}): EntityRecord {
  const now = new Date().toISOString();
  const previewRating =
    values.pkey || values.is_discussion ? null : (values.rating ?? null);

  return {
    pkey: values.pkey ?? "preview-news",
    is_discussion: Boolean(values.is_discussion),
    title: sanitizeString(values.title) || "Untitled news post",
    description: sanitizeString(values.description) || "No description provided.",
    price: parseOptionalNumber(values.price),
    shipping: parseOptionalNumber(values.shipping),
    formal_price: parseOptionalNumber(values.formal_price),
    formal_shipping: parseOptionalNumber(values.formal_shipping),
    link: sanitizeString(values.link) || null,
    YMMV: Boolean(values.YMMV),
    bulk_deal: Boolean(values.bulk_deal),
    bulk_quantity: values.bulk_deal
      ? parseOptionalNumber(values.bulk_quantity)
      : null,
    expired: false,
    buying_condition: selectedBuyingConditions,
    created_at: toIsoDateTime(values.start_time) ?? now,
    updated_at: now,
    media: previewImageUrls.map((image) => image.url),
    Condition:
      selectedConditionLabel !== "—"
        ? { pkey: values.condition, name: selectedConditionLabel }
        : null,
    Site:
      selectedSiteLabel !== "—"
        ? { pkey: values.site, name: selectedSiteLabel }
        : null,
    Item:
      selectedItemLabel !== "—"
        ? {
            pkey: values.item,
            name: selectedItemLabel,
          }
        : null,
    Event:
      selectedEventLabel !== "—"
        ? { pkey: values.event, name: selectedEventLabel }
        : null,
    User: authorName ? { name: authorName } : null,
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
  footerAction,
  onViewNews,
  onSelectTypeStep,
  submitActionLabel,
  initialDraft = null,
}: NewsSavePageClientProps) {
  const auth = useAuth();
  const { locale } = useLocale();
  const { message } = AntdApp.useApp();
  const messages = getAppMessages(locale).newsSave;
  const [form] = Form.useForm<NewsFormValues>();
  const [loading, setLoading] = React.useState(true);
  const { submitting, submitError, clearSubmitError, runSubmit } = useEntityFormSubmit(
    messages.submitError,
  );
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
  const [loadedEntity, setLoadedEntity] = React.useState<OptionRecord | null>(null);
  const isEditing = initialType === "news" && Boolean(initialId);
  const isDiscussion = Boolean(Form.useWatch("is_discussion", form));
  const timed = Form.useWatch("timed", form);
  const incentiveAmount = Form.useWatch("incentive_amount", form);
  const currentRating = Form.useWatch("rating", form);

  const searchTimersRef = React.useRef<Record<"site" | "item" | "event", number | null>>({
    site: null,
    item: null,
    event: null,
  });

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

      const option = toLookupOption(record, kind, messages.fields.unpublishedSuffix);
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
    [form, messages.fields.unpublishedSuffix],
  );

  React.useEffect(() => {
    form.setFieldsValue({
      is_discussion: false,
      rating: 4,
      incentive_amount: "0",
      YMMV: false,
      bulk_deal: false,
      bulk_quantity: "",
      enable_scraping: false,
      timed: false,
      buying_condition: [],
    });
  }, [form]);

  const [supportedScrapeSites, setSupportedScrapeSites] = React.useState<
    SupportedScrapeSite[]
  >(DEFAULT_SUPPORTED_SCRAPE_SITES);
  const watchedLink = Form.useWatch("link", form);

  React.useEffect(() => {
    if (isEditing) {
      return;
    }
    let cancelled = false;
    fetchBackendWithAuth<{ data?: SupportedScrapeSite[] }>(
      "/scrape-target/supported-sites",
    )
      .then((response) => {
        const sites = unwrapBackendData(response);
        if (!cancelled && Array.isArray(sites) && sites.length > 0) {
          setSupportedScrapeSites(sites);
        }
      })
      .catch(() => undefined);

    return () => {
      cancelled = true;
    };
  }, [isEditing]);

  React.useEffect(() => {
    if (
      !isEditing &&
      !matchSupportedScrapeSite(watchedLink, supportedScrapeSites) &&
      form.getFieldValue("enable_scraping")
    ) {
      form.setFieldValue("enable_scraping", false);
    }
  }, [form, isEditing, supportedScrapeSites, watchedLink]);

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

        const defaultCondition = conditions.find(
          (record) => record.name?.trim().toLowerCase() === "new",
        );

        if (isEditing && initialId) {
          const detailResponse = await fetchBackendWithAuth<{ data?: OptionRecord }>(
            `/news/detail/${encodeURIComponent(initialId)}?trackView=false`,
          );
          const detail = unwrapBackendData(detailResponse);

          if (!detail) {
            throw new Error(messages.loadError);
          }

          if (cancelled) {
            return;
          }

          setLoadedEntity(detail);

          const site = asRecord(detail.Site);
          const item = asRecord(detail.Item);
          const event = asRecord(detail.Event);
          const condition = asRecord(detail.Condition);
          const images = Array.isArray(detail.media)
            ? detail.media.filter((entry): entry is string => typeof entry === "string" && entry.trim().length > 0)
            : [];

          if (site) {
            setSiteOptions((current) => mergeLookupOptions(current, [toLookupOption(site, "site", messages.fields.unpublishedSuffix)]));
          }

          if (item) {
            setItemOptions((current) => mergeLookupOptions(current, [toLookupOption(item, "item", messages.fields.unpublishedSuffix)]));
          }

          if (event) {
            setEventOptions((current) => mergeLookupOptions(current, [toLookupOption(event, "event", messages.fields.unpublishedSuffix)]));
          }

          setMediaFiles(images.map((url, index) => toRemoteUploadFile(url, index)));
          form.setFieldsValue({
            pkey: readString(detail, ["pkey"]) ?? undefined,
            is_discussion: readBooleanLike(detail, "is_discussion"),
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
            bulk_deal: readBooleanLike(detail, "bulk_deal"),
            bulk_quantity: String(readNumberLike(detail, ["bulk_quantity"]) ?? ""),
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
        } else if (initialDraft) {
          if (initialDraft.site) {
            await seedEntitySelection("site", initialDraft.site);
          }
          if (initialDraft.item) {
            await seedEntitySelection("item", initialDraft.item);
          }
          if (initialDraft.event) {
            await seedEntitySelection("event", initialDraft.event);
          }

          if (cancelled) {
            return;
          }

          setMediaFiles(
            (initialDraft.images ?? []).map((url, index) => toRemoteUploadFile(url, index)),
          );
          form.setFieldsValue({
            is_discussion: initialDraft.is_discussion ?? false,
            title: initialDraft.title ?? "",
            link: initialDraft.link ?? "",
            price: initialDraft.price ?? "",
            shipping: initialDraft.shipping ?? "",
            formal_price: initialDraft.formal_price,
            formal_shipping: initialDraft.formal_shipping,
            rating: initialDraft.rating ?? 4,
            condition: initialDraft.condition ?? defaultCondition?.pkey,
            buying_condition: initialDraft.buying_condition ?? [],
            YMMV: initialDraft.YMMV ?? false,
            bulk_deal: initialDraft.bulk_deal ?? false,
            bulk_quantity: initialDraft.bulk_quantity ?? "",
            timed: initialDraft.timed ?? false,
            start_time: initialDraft.start_time,
            end_time: initialDraft.end_time,
            site: initialDraft.site,
            item: initialDraft.item,
            event: initialDraft.event,
            incentive_amount: initialDraft.incentive_amount ?? "0",
            incentive_info: initialDraft.incentive_info ?? "",
            description: initialDraft.description ?? "",
          });
        } else {
          if (initialId && (initialType === "site" || initialType === "item" || initialType === "event")) {
            await seedEntitySelection(initialType, initialId);
          }

          if (!cancelled && defaultCondition?.pkey) {
            form.setFieldValue("condition", defaultCondition.pkey);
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
      for (const timer of Object.values(searchTimers)) {
        if (timer) {
          window.clearTimeout(timer);
        }
      }
    };
  }, [
    form,
    initialDraft,
    initialId,
    initialType,
    isEditing,
    message,
    messages.fields.unpublishedSuffix,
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
                    toLookupOption(record, kind, messages.fields.unpublishedSuffix),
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
        const nextOptions = records.map((record) => toLookupOption(record, kind, messages.fields.unpublishedSuffix));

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
    [form, messages.fields.unpublishedSuffix],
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

  const uploadLocalImages = React.useCallback(async () => {
    return uploadManagedImages({
      endpoint: "/news/image-upload-url",
      files: mediaFiles,
      uploadUrlError: messages.uploadUrlError,
    });
  }, [mediaFiles, messages.uploadUrlError]);

  const handleDiscussionChange = React.useCallback(
    (checked: boolean) => {
      form.setFields([
        { name: "link", errors: [] },
        { name: "price", errors: [] },
        { name: "shipping", errors: [] },
        { name: "condition", errors: [] },
        { name: "site", errors: [] },
        { name: "item", errors: [] },
        { name: "rating", errors: [] },
      ]);

      const defaultCondition = conditionOptions.find(
        (record) => record.label.trim().toLowerCase() === "new",
      );

      if (checked) {
        form.setFieldValue("enable_scraping", false);
        if (
          !isEditing &&
          defaultCondition &&
          form.getFieldValue("condition") === defaultCondition.value
        ) {
          form.setFieldValue("condition", undefined);
        }
      } else if (!isEditing && defaultCondition && !form.getFieldValue("condition")) {
        form.setFieldValue("condition", defaultCondition.value);
      }
    },
    [conditionOptions, form, isEditing],
  );

  const handleNext = React.useCallback(async () => {
    if (!(await isFormFieldsValid(form))) {
      return;
    }
    clearSubmitError();
    setPreviewValues(form.getFieldsValue(true) as NewsFormValues);
    setCurrentStep(1);
  }, [clearSubmitError, form]);

  const handleSubmit = React.useCallback(async () => {
    // handleNext validates before advancing, so preview values are the
    // source of truth by the time submit is reachable.
    const values = previewValues ?? (form.getFieldsValue(true) as NewsFormValues);

    const discussionMode = Boolean(values.is_discussion);
    const normalizedLink = sanitizeString(values.link);
    const normalizedTitle = sanitizeString(values.title);
    const normalizedDescription = sanitizeString(values.description);

    if (!normalizedTitle) {
      message.error(messages.validation.titleRequired);
      return;
    }

    if (!discussionMode && !normalizedLink) {
      message.error(messages.validation.linkRequired);
      return;
    }

    if (normalizedLink && !isHttpUrl(normalizedLink)) {
      message.error(messages.validation.linkInvalid);
      return;
    }

    if (!normalizedDescription) {
      message.error(messages.validation.descriptionRequired);
      return;
    }

    await runSubmit(async () => {
      const images = await uploadLocalImages();
      const payload: Record<string, unknown> = {
        title: normalizedTitle,
        is_discussion: discussionMode,
        site: values.site || null,
        item: values.item || null,
        event: values.event || null,
        price: discussionMode
          ? parseOptionalNumber(values.price)
          : Number(values.price),
        shipping: discussionMode
          ? parseOptionalNumber(values.shipping)
          : Number(values.shipping),
        formal_price: parseOptionalNumber(values.formal_price),
        formal_shipping: parseOptionalNumber(values.formal_shipping),
        condition: values.condition || null,
        incentiveAmount: parseOptionalNumber(values.incentive_amount) ?? 0,
        incentiveInfo: sanitizeString(values.incentive_info),
        YMMV: Boolean(values.YMMV),
        bulk_deal: Boolean(values.bulk_deal),
        bulk_quantity: values.bulk_deal
          ? parseOptionalNumber(values.bulk_quantity)
          : null,
        description: normalizedDescription,
        buying_condition: values.buying_condition ?? [],
        link: normalizedLink || null,
        images,
        start_time: values.timed ? toIsoDateTime(values.start_time) : null,
        end_time: values.timed ? toIsoDateTime(values.end_time) : null,
      };

      if (values.pkey) {
        payload.pkey = values.pkey;
      } else if (!discussionMode) {
        payload.rating = Math.round((values.rating || 0) * 2);
        payload.enable_scraping = Boolean(
          values.enable_scraping &&
            matchSupportedScrapeSite(normalizedLink, supportedScrapeSites),
        );
      }

      const response = await fetchBackendWithAuth("/news", {
        method: values.pkey ? "PUT" : "POST",
        body: JSON.stringify(payload),
      });

      setSubmittedNewsId(values.pkey ?? extractSubmittedNewsId(response) ?? null);
      message.success(values.pkey ? messages.updateSuccess : messages.submitSuccess);
      setCurrentStep(2);
    });
  }, [
    form,
    message,
    messages.validation.descriptionRequired,
    messages.validation.linkInvalid,
    messages.validation.linkRequired,
    messages.submitSuccess,
    messages.updateSuccess,
    messages.validation.titleRequired,
    previewValues,
    runSubmit,
    supportedScrapeSites,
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
      is_discussion: false,
      rating: 4,
      condition: defaultCondition?.value,
      incentive_amount: "0",
      YMMV: false,
      enable_scraping: false,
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
  const canManageCurrentNews = !isEditing || canEditEntity("news", auth.profile, loadedEntity);
  const formDisabled = !auth.profile || !canManageCurrentNews || submitting || loading;
  const introTitle = isEditing ? messages.updateTitle : messages.createTitle;
  const introDescription = isEditing
    ? messages.updateDescription
    : messages.createDescription;
  const previewEntity = React.useMemo(
    () =>
      buildPreviewNewsEntity({
        values: currentValues,
        selectedSiteLabel,
        selectedItemLabel,
        selectedConditionLabel,
        selectedEventLabel,
        selectedBuyingConditions,
        previewImageUrls,
        authorName: readString(asRecord(auth.profile), ["name", "username", "display_name"]),
      }),
    [
      auth.profile,
      currentValues,
      previewImageUrls,
      selectedBuyingConditions,
      selectedConditionLabel,
      selectedEventLabel,
      selectedItemLabel,
      selectedSiteLabel,
    ],
  );

  return (
    <section className="space-y-8">
      {showIntro ? (
        <PageIntro
          eyebrow={messages.eyebrow}
          title={
            <SaveEditorTitleWithType title={introTitle} entityType="news" />
          }
          description={introDescription}
        />
      ) : null}

      <SaveEditorSurface>
        <SaveEditorNotices
          showSignInNotice={!auth.profile && !auth.loading}
          signInPrompt={messages.signInPrompt}
          showRequestNotice={Boolean(auth.profile && !auth.loading && !canManageCurrentNews)}
          requestPrompt={messages.ownerEditNotice}
        />

        <SaveEditorSteps
          currentStep={currentStep}
          entityType="news"
          detailsLabel={messages.steps.details}
          previewLabel={messages.steps.preview}
          doneLabel={messages.steps.done}
          onSelectTypeStep={isEditing ? undefined : onSelectTypeStep}
        />

        <SaveEditorErrorAlert error={submitError} onDismiss={clearSubmitError} />

        {currentStep !== 0 ? <Form form={form} component={false} /> : null}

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
                <AppButtonLink
                  key="view"
                  href={`/news-detail/${encodeURIComponent(submittedNewsId)}`}
                  onClick={onViewNews}
                >
                  {messages.actions.viewNews}
                </AppButtonLink>
              ) : null,
              <AppButtonLink key="browse" href="/news-list">
                {messages.actions.browseNews}
              </AppButtonLink>,
            ].filter(Boolean)}
          />
        ) : currentStep === 0 ? (
          <Form
            form={form}
            layout="vertical"
            disabled={formDisabled}
            className="grid gap-5 md:grid-cols-2 [&_.ant-form-item]:mb-3"
          >
            <NewsBasicsSection
              isEditing={isEditing}
              isDiscussion={isDiscussion}
              discussionLabel={messages.fields.discussionLabel}
              discussionHint={messages.fields.discussionHint}
              onDiscussionChange={handleDiscussionChange}
              sectionTitle={messages.sections.basics}
              titleLabel={messages.fields.titleLabel}
              titlePlaceholder={messages.fields.titlePlaceholder}
              titleRequired={messages.validation.titleRequired}
              ratingLabel={messages.fields.ratingLabel}
              ratingRequired={messages.validation.ratingRequired}
              linkLabel={messages.fields.linkLabel}
              linkPlaceholder={messages.fields.linkPlaceholder}
              linkRequired={messages.validation.linkRequired}
              linkInvalid={messages.validation.linkInvalid}
              priceLabel={messages.fields.priceLabel}
              priceRequired={messages.validation.priceRequired}
              bulkDealLabel={messages.fields.bulkDealLabel}
              bulkQuantityLabel={messages.fields.bulkQuantityLabel}
              bulkQuantityRequired={messages.validation.bulkQuantityRequired}
              shippingLabel={messages.fields.shippingLabel}
              shippingRequired={messages.validation.shippingRequired}
              formalPriceLabel={messages.fields.formalPriceLabel}
              formalShippingLabel={messages.fields.formalShippingLabel}
              currentRating={currentRating}
              onRatingChange={(value) => form.setFieldValue("rating", value)}
              supportedScrapeSites={supportedScrapeSites}
            />

            <NewsAssociationsSection
              sectionTitle={messages.sections.associations}
              isDiscussion={isDiscussion}
              conditionLabel={messages.fields.conditionLabel}
              conditionRequired={messages.validation.conditionRequired}
              conditionOptions={conditionOptions}
              buyingConditionLabel={messages.fields.buyingConditionLabel}
              buyingConditionPlaceholder={messages.fields.buyingConditionPlaceholder}
              userTypeOptions={userTypeOptions}
              siteLabel={messages.fields.siteLabel}
              siteCreateLinkLabel={messages.fields.siteCreateLinkLabel}
              siteRequired={messages.validation.siteRequired}
              sitePlaceholder={messages.fields.sitePlaceholder}
              itemLabel={messages.fields.itemLabel}
              itemCreateLinkLabel={messages.fields.itemCreateLinkLabel}
              itemRequired={messages.validation.itemRequired}
              itemPlaceholder={messages.fields.itemPlaceholder}
              eventLabel={messages.fields.eventLabel}
              eventCreateLinkLabel={messages.fields.eventCreateLinkLabel}
              eventPlaceholder={messages.fields.eventPlaceholder}
              siteOptions={siteOptions}
              itemOptions={itemOptions}
              eventOptions={eventOptions}
              siteSearchLoading={siteSearchLoading}
              itemSearchLoading={itemSearchLoading}
              eventSearchLoading={eventSearchLoading}
              searchingLabel={messages.searching}
              typeMoreToSearchLabel={messages.typeMoreToSearch}
              onSiteSearch={(value) => scheduleSearch("site", value)}
              onItemSearch={(value) => scheduleSearch("item", value)}
              onEventSearch={(value) => scheduleSearch("event", value)}
            />

            <NewsTimingSection
              sectionTitle={messages.sections.timing}
              startLabel={messages.fields.startLabel}
              timedLabel={messages.fields.timedLabel}
              endLabel={messages.fields.endLabel}
              timed={timed}
              startRequired={messages.validation.startRequired}
              endRequired={messages.validation.endRequired}
              endAfterStart={messages.validation.endAfterStart}
              getStartValue={() => form.getFieldValue("start_time")}
            />

            <NewsExtrasSection
              sectionTitle={messages.sections.extras}
              incentiveAmountLabel={messages.fields.incentiveAmountLabel}
              ymmvLabel={messages.fields.ymmvLabel}
              incentiveInfoLabel={messages.fields.incentiveInfoLabel}
              incentiveInfoPlaceholder={messages.fields.incentiveInfoPlaceholder}
              incentiveAmount={incentiveAmount}
              descriptionLabel={messages.fields.descriptionLabel}
              descriptionRequired={messages.validation.descriptionRequired}
              descriptionPlaceholder={messages.fields.descriptionPlaceholder}
              imagesLabel={messages.fields.imagesLabel}
              uploadHint={messages.uploadHint}
              uploadButton={messages.uploadButton}
              uploadTypeError={messages.uploadTypeError}
              uploadSizeError={messages.uploadSizeError}
              mediaFiles={mediaFiles}
              onMediaChange={setMediaFiles}
            />

            <SaveEditorActionsRow
              footerAction={footerAction}
              showNext
              nextLabel={messages.actions.next}
              nextDisabled={formDisabled}
              onNext={() => void handleNext()}
            />
          </Form>
        ) : (
          <div className="space-y-5">
            <SaveEditorPreviewBanner />
            <NewsDetailPage
              entityId="preview-news"
              entity={previewEntity}
              experiences={null}
              currentView="overview"
              isPreview
            />

            <SaveEditorActionsRow
              showPrevious
              previousLabel={messages.actions.previous}
              onPrevious={() => setCurrentStep(0)}
              submitLabel={submitActionLabel ?? (isEditing ? messages.actions.update : messages.actions.submit)}
              submitLoading={submitting}
              submitDisabled={formDisabled}
              onSubmit={() => void handleSubmit()}
            />
          </div>
        )}
      </SaveEditorSurface>
    </section>
  );
}
