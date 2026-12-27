"use client";

import Link from "next/link";
import { App as AntdApp, Button, Form, Input, Result, Select, Spin, Switch, Tag, type UploadFile } from "antd";
import React from "react";

import { buildCurrentPageLink } from "@/components/page/request/request-page-client.helpers";
import { AppButtonLink } from "@/components/page/shared/app-button-link";
import { EntityImageAssociationField } from "@/components/page/shared/entity-image-association-field";
import { MarkdownContent } from "@/components/page/shared/markdown-content";
import { PageIntro } from "@/components/page/shared/page-intro";
import {
  SaveEditorActionsRow,
  SaveEditorErrorAlert,
  SaveEditorPreviewBanner,
  SaveEditorSection,
  SaveEditorSteps,
  SaveEditorSurface,
  SaveEditorTitleWithType,
} from "@/components/page/shared/save-editor-chrome";
import { useAuth } from "@/components/providers/auth-provider";
import { useLocaleOrDefault } from "@/components/providers/locale-provider";
import { formatMessage } from "@/i18n/format";
import { getAdminMessages } from "@/i18n/get-admin-messages";
import { getAppMessages } from "@/i18n/get-app-messages";
import {
  fetchBackendWithAuth,
  unwrapBackendData,
} from "@/lib/auth-backend-client";
import {
  createEndAfterStartValidator,
  isFormFieldsValid,
  useEntityFormSubmit,
} from "@/lib/entity-form-submit";
import {
  toRemoteUploadFile,
  uploadManagedImages,
} from "@/lib/entity-image-files";
import {
  asRecord,
  canModerateEntities,
  getRequestTypeForEntityChange,
  readString,
} from "@/lib/entity-management";

const DEFAULT_TIMEZONE = "America/Los_Angeles";

const TIMEZONE_PRESETS = [
  { value: "America/Los_Angeles", city: "Los Angeles", region: "CA" },
  { value: "America/Denver", city: "Denver", region: "CO" },
  { value: "America/Phoenix", city: "Phoenix", region: "AZ" },
  { value: "America/Chicago", city: "Chicago", region: "IL" },
  { value: "America/New_York", city: "New York", region: "NY" },
  { value: "America/Anchorage", city: "Anchorage", region: "AK" },
  { value: "Pacific/Honolulu", city: "Honolulu", region: "HI" },
  { value: "UTC", city: "Coordinated Universal Time", region: "" },
] as const;

type TimezoneOption = {
  label: string;
  value: string;
  searchText: string;
};

function getSupportedTimezoneValues() {
  if (typeof Intl.supportedValuesOf === "function") {
    try {
      return Intl.supportedValuesOf("timeZone");
    } catch {
      return TIMEZONE_PRESETS.map((entry) => entry.value);
    }
  }

  return TIMEZONE_PRESETS.map((entry) => entry.value);
}

function readTimezoneNamePart(timezone: string, timeZoneName: "short" | "shortOffset") {
  try {
    const formatter = new Intl.DateTimeFormat("en-US", {
      timeZone: timezone,
      timeZoneName,
      hour: "numeric",
    });
    return formatter.formatToParts(new Date()).find((part) => part.type === "timeZoneName")?.value ?? null;
  } catch {
    return null;
  }
}

function normalizeOffsetLabel(offset: string | null) {
  if (!offset || offset === "GMT") {
    return "UTC";
  }

  return offset.replace(/^GMT/, "UTC");
}

function getTimezoneOffsetMinutes(timezone: string) {
  const offsetLabel = normalizeOffsetLabel(readTimezoneNamePart(timezone, "shortOffset"));
  if (offsetLabel === "UTC") {
    return 0;
  }

  const match = offsetLabel.match(/^UTC([+-])(\d{1,2})(?::?(\d{2}))?$/);
  if (!match) {
    return 0;
  }

  const [, sign, hoursText, minutesText] = match;
  const absoluteMinutes = (Number(hoursText) * 60) + Number(minutesText ?? "0");
  return sign === "-" ? -absoluteMinutes : absoluteMinutes;
}

function buildTimezoneAbbreviation(timezone: string) {
  return readTimezoneNamePart(timezone, "short") ?? timezone.split("/").at(-1)?.replace(/_/g, " ") ?? timezone;
}

function deriveTimezoneLocation(timezone: string) {
  const preset = TIMEZONE_PRESETS.find((entry) => entry.value === timezone);
  if (preset) {
    return preset.region ? `${preset.city}, ${preset.region}` : preset.city;
  }

  if (timezone === "UTC") {
    return "Coordinated Universal Time";
  }

  const segments = timezone.split("/");
  const city = segments.at(-1)?.replace(/_/g, " ") ?? timezone;
  const region = segments.length > 1 ? segments[0].replace(/_/g, " ") : "";
  return region ? `${city} (${region})` : city;
}

function buildTimezoneLabel(timezone: string) {
  const abbreviation = buildTimezoneAbbreviation(timezone);
  const offset = normalizeOffsetLabel(readTimezoneNamePart(timezone, "shortOffset"));
  return `${abbreviation} (${offset})`;
}

function buildTimezoneOption(timezone: string): TimezoneOption {
  const location = deriveTimezoneLocation(timezone);
  return {
    label: `${buildTimezoneLabel(timezone)}${location ? ` - ${location}` : ""}`,
    value: timezone,
    searchText: `${timezone} ${location} ${buildTimezoneLabel(timezone)}`.toLowerCase(),
  };
}

function buildBrowserTimezoneLabel(timezone: string) {
  return buildTimezoneOption(timezone).label;
}

function formatDatePartsInTimezone(value: string, timezone: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return null;
  }

  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  const parts = formatter.formatToParts(date);
  const byType = Object.fromEntries(parts.map((part) => [part.type, part.value]));

  return {
    year: byType.year,
    month: byType.month,
    day: byType.day,
    hour: byType.hour,
    minute: byType.minute,
  };
}

function toDateTimeLocalValue(value: string | null, timezone: string, ignoreTimezone: boolean) {
  if (!value) {
    return undefined;
  }

  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?$/.test(value)) {
    return value.slice(0, 16);
  }

  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return `${value}T00:00`;
  }

  if (ignoreTimezone) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
      return value;
    }

    const offsetMs = date.getTimezoneOffset() * 60 * 1000;
    return new Date(date.getTime() - offsetMs).toISOString().slice(0, 16);
  }

  const parts = formatDatePartsInTimezone(value, timezone);
  if (!parts) {
    return value;
  }

  return `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}`;
}

function toDateOnlyValue(value: string | null, timezone: string, ignoreTimezone: boolean) {
  if (!value) {
    return undefined;
  }

  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return value;
  }

  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?$/.test(value)) {
    return value.slice(0, 10);
  }

  if (ignoreTimezone) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
      return value.slice(0, 10);
    }

    const offsetMs = date.getTimezoneOffset() * 60 * 1000;
    return new Date(date.getTime() - offsetMs).toISOString().slice(0, 10);
  }

  const parts = formatDatePartsInTimezone(value, timezone);
  if (!parts) {
    return value.slice(0, 10);
  }

  return `${parts.year}-${parts.month}-${parts.day}`;
}

function addDaysToLocalValue(value: string, days: number, allDay: boolean) {
  if (!value) {
    return "";
  }

  if (allDay) {
    const [yearText, monthText, dayText] = value.split("-");
    const year = Number(yearText);
    const month = Number(monthText);
    const day = Number(dayText);
    if (!Number.isFinite(year) || !Number.isFinite(month) || !Number.isFinite(day)) {
      return value;
    }

    const nextDate = new Date(year, month - 1, day + days);
    const nextYear = nextDate.getFullYear();
    const nextMonth = String(nextDate.getMonth() + 1).padStart(2, "0");
    const nextDay = String(nextDate.getDate()).padStart(2, "0");
    return `${nextYear}-${nextMonth}-${nextDay}`;
  }

  const nextDate = new Date(value);
  if (Number.isNaN(nextDate.getTime())) {
    return value;
  }

  nextDate.setDate(nextDate.getDate() + days);
  const year = nextDate.getFullYear();
  const month = String(nextDate.getMonth() + 1).padStart(2, "0");
  const day = String(nextDate.getDate()).padStart(2, "0");
  const hours = String(nextDate.getHours()).padStart(2, "0");
  const minutes = String(nextDate.getMinutes()).padStart(2, "0");
  return `${year}-${month}-${day}T${hours}:${minutes}`;
}

type EventCreateValues = {
  pkey?: string;
  name: string;
  description: string;
  event_type: string;
  start_time: string;
  end_time: string;
  allday: boolean;
  ignore_timezone: boolean;
  tz: string;
  related_news?: string[];
};

type DealOption = {
  label: string;
  value: string;
};

type EventCreatePanelProps = {
  embedded?: boolean;
  initialId?: string | null;
  showIntro?: boolean;
  onSubmitted?: (eventId: string) => void;
  footerAction?: React.ReactNode;
  submissionMode?: "manage" | "request";
  submitActionLabel?: string;
  onSelectTypeStep?: () => void;
};

function extractSubmittedId(payload: unknown) {
  const record = asRecord(payload);
  if (!record) {
    return null;
  }

  return readString(record, ["pkey", "id"]) ?? readString(asRecord(record.data), ["pkey", "id"]);
}

export function EventCreatePanel({
  embedded = false,
  initialId = null,
  showIntro = false,
  onSubmitted,
  footerAction,
  submissionMode = "manage",
  submitActionLabel,
  onSelectTypeStep,
}: EventCreatePanelProps) {
  const auth = useAuth();
  const locale = useLocaleOrDefault();
  const copy = getAdminMessages(locale).eventEditor;
  const imageFieldCopy = getAdminMessages(locale).saveEditor.imageField;
  const eventTypesCopy = getAppMessages(locale).eventsPage.types;
  const localizedEventTypeOptions = React.useMemo(
    () => [
      { label: eventTypesCopy.sale, value: "sale" },
      { label: eventTypesCopy.launch, value: "launch" },
      { label: eventTypesCopy.holiday, value: "holiday" },
      { label: eventTypesCopy.promotion, value: "promotion" },
      { label: eventTypesCopy.other, value: "other" },
    ],
    [eventTypesCopy],
  );
  const { message } = AntdApp.useApp();
  const [form] = Form.useForm<EventCreateValues>();
  const [loading, setLoading] = React.useState(Boolean(initialId));
  const { submitting, submitError, clearSubmitError, runSubmit } = useEntityFormSubmit(
    copy.saveError,
  );
  const [currentStep, setCurrentStep] = React.useState(0);
  const [previewValues, setPreviewValues] = React.useState<EventCreateValues | null>(null);
  const [submittedId, setSubmittedId] = React.useState<string | null>(null);
  const [mediaFiles, setMediaFiles] = React.useState<UploadFile[]>([]);
  const [browserTimezone, setBrowserTimezone] = React.useState(DEFAULT_TIMEZONE);
  const [recentDealOptions, setRecentDealOptions] = React.useState<DealOption[]>([]);
  const [linkedDealOptions, setLinkedDealOptions] = React.useState<DealOption[]>([]);
  const [dealsLoading, setDealsLoading] = React.useState(false);
  const allDay = Form.useWatch("allday", form);
  const startTime = Form.useWatch("start_time", form);
  const endTime = Form.useWatch("end_time", form);
  const ignoreTimezone = Form.useWatch("ignore_timezone", form);
  const selectedTimezone = Form.useWatch("tz", form);
  const lastAutoStartRef = React.useRef("");
  const lastAutoEndRef = React.useRef("");
  const isEditing = Boolean(initialId);
  const canManage = canModerateEntities(auth.profile);
  const requestMode = submissionMode === "request" && !canManage;
  const timezoneOptions = React.useMemo(() => {
    const timezoneValues = new Set<string>(getSupportedTimezoneValues());
    if (browserTimezone) {
      timezoneValues.add(browserTimezone);
    }
    if (selectedTimezone) {
      timezoneValues.add(selectedTimezone);
    }

    return Array.from(timezoneValues)
      .map(buildTimezoneOption)
      .sort((left, right) => {
        const offsetDifference =
          getTimezoneOffsetMinutes(left.value) - getTimezoneOffsetMinutes(right.value);
        if (offsetDifference !== 0) {
          return offsetDifference;
        }

        return left.label.localeCompare(right.label);
      });
  }, [browserTimezone, selectedTimezone]);
  const browserTimezoneLabel = React.useMemo(
    () => buildBrowserTimezoneLabel(browserTimezone),
    [browserTimezone],
  );

  React.useEffect(() => {
    form.setFieldsValue({
      event_type: "sale",
      allday: true,
      ignore_timezone: false,
      tz: DEFAULT_TIMEZONE,
    });
  }, [form]);

  const dealOptions = React.useMemo(() => {
    const merged = new Map<string, DealOption>();
    for (const option of [...linkedDealOptions, ...recentDealOptions]) {
      merged.set(option.value, option);
    }
    return Array.from(merged.values()).sort((left, right) => left.label.localeCompare(right.label));
  }, [linkedDealOptions, recentDealOptions]);

  const loadRecentDeals = React.useCallback(async () => {
    setDealsLoading(true);

    try {
      const response = await fetchBackendWithAuth<{ data?: unknown }>("/news/list", {
        method: "POST",
        body: JSON.stringify({ offset: 0, num: 30 }),
      });
      const data = unwrapBackendData(response);
      if (!Array.isArray(data)) {
        return;
      }

      setRecentDealOptions(
        data
          .map((entry) => {
            const record = typeof entry === "object" && entry ? (entry as Record<string, unknown>) : null;
            const pkey = typeof record?.pkey === "string" ? record.pkey.trim() : "";
            const title = typeof record?.title === "string" ? record.title.trim() : "";
            return pkey && title ? { label: title, value: pkey } : null;
          })
          .filter((option): option is DealOption => Boolean(option)),
      );
    } catch (error) {
      console.error(error);
    } finally {
      setDealsLoading(false);
    }
  }, []);

  React.useEffect(() => {
    if (requestMode || initialId) {
      return;
    }

    const timer = window.setTimeout(() => {
      void loadRecentDeals();
    });

    return () => window.clearTimeout(timer);
  }, [initialId, loadRecentDeals, requestMode]);

  React.useEffect(() => {
    const detectedTimezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (!detectedTimezone) {
      return;
    }

    const frameId = window.requestAnimationFrame(() => {
      setBrowserTimezone(detectedTimezone);
    });

    if (initialId) {
      return () => window.cancelAnimationFrame(frameId);
    }

    const currentValue = form.getFieldValue("tz");
    if (!currentValue || currentValue === DEFAULT_TIMEZONE) {
      form.setFieldValue("tz", detectedTimezone);
    }

    return () => window.cancelAnimationFrame(frameId);
  }, [form, initialId]);

  React.useEffect(() => {
    if (!initialId) {
      return;
    }

    let cancelled = false;

    const load = async () => {
      setLoading(true);

      try {
        const response = await fetchBackendWithAuth<{ data?: Record<string, unknown> }>(
          `/event/detail/${encodeURIComponent(initialId)}?trackView=false`,
        );
        const detail = unwrapBackendData(response);

        if (!detail || cancelled) {
          return;
        }

        const detailTimezone = readString(detail, "tz") ?? DEFAULT_TIMEZONE;
        const detailIgnoresTimezone = Boolean(detail.ignore_timezone);
        form.setFieldsValue({
          pkey: readString(detail, "pkey") ?? undefined,
          name: readString(detail, "name") ?? "",
          description: readString(detail, ["description", "summary"]) ?? "",
          event_type: readString(detail, ["event_type", "type"]) ?? "sale",
          allday: Boolean(detail.allday),
          ignore_timezone: detailIgnoresTimezone,
          tz: detailTimezone,
          start_time: Boolean(detail.allday)
            ? toDateOnlyValue(readString(detail, "start_time"), detailTimezone, detailIgnoresTimezone) ?? ""
            : toDateTimeLocalValue(readString(detail, "start_time"), detailTimezone, detailIgnoresTimezone) ?? "",
          end_time: Boolean(detail.allday)
            ? toDateOnlyValue(readString(detail, "end_time"), detailTimezone, detailIgnoresTimezone) ?? ""
            : toDateTimeLocalValue(readString(detail, "end_time"), detailTimezone, detailIgnoresTimezone) ?? "",
        });
        const images = Array.isArray(detail.media)
          ? detail.media.filter((entry): entry is string => typeof entry === "string" && entry.trim().length > 0)
          : [];
        setMediaFiles(images.map((url, index) => toRemoteUploadFile(url, index)));
        const linkedNewsEntries = Array.isArray(detail.News)
          ? detail.News
              .map((entry) => {
                const record = typeof entry === "object" && entry ? (entry as Record<string, unknown>) : null;
                const pkey = typeof record?.pkey === "string" ? record.pkey.trim() : "";
                const title = typeof record?.title === "string" ? record.title.trim() : "";
                return pkey && title ? { label: title, value: pkey } : null;
              })
              .filter((option): option is DealOption => Boolean(option))
          : [];
        setLinkedDealOptions(linkedNewsEntries);
        form.setFieldsValue({
          related_news: linkedNewsEntries.map((option) => option.value),
        });
        if (!requestMode) {
          void loadRecentDeals();
        }
      } catch (error) {
        console.error(error);
        if (!cancelled) {
          message.error("We couldn't load that event.");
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
  }, [form, initialId, loadRecentDeals, message, requestMode]);

  React.useEffect(() => {
    const startTime = form.getFieldValue("start_time");
    const endTime = form.getFieldValue("end_time");
    const effectiveTimezone = selectedTimezone?.trim() || browserTimezone || DEFAULT_TIMEZONE;
    const shouldIgnoreTimezone = Boolean(ignoreTimezone);

    form.setFieldsValue({
      start_time: allDay
        ? toDateOnlyValue(startTime, effectiveTimezone, shouldIgnoreTimezone) ?? ""
        : toDateTimeLocalValue(startTime, effectiveTimezone, shouldIgnoreTimezone) ?? "",
      end_time: allDay
        ? toDateOnlyValue(endTime, effectiveTimezone, shouldIgnoreTimezone) ?? ""
        : toDateTimeLocalValue(endTime, effectiveTimezone, shouldIgnoreTimezone) ?? "",
    });
  }, [allDay, browserTimezone, form, ignoreTimezone, selectedTimezone]);

  React.useEffect(() => {
    if (!startTime) {
      return;
    }

    const nextEndTime = addDaysToLocalValue(startTime, 1, Boolean(allDay));
    const currentEndTime = endTime ?? "";

    if (!currentEndTime || currentEndTime === lastAutoEndRef.current) {
      lastAutoEndRef.current = nextEndTime;
      form.setFieldValue("end_time", nextEndTime);
    }
  }, [allDay, endTime, form, startTime]);

  React.useEffect(() => {
    if (!endTime) {
      return;
    }

    const previousStartTime = addDaysToLocalValue(endTime, -1, Boolean(allDay));
    const currentStartTime = startTime ?? "";

    if (!currentStartTime || currentStartTime === lastAutoStartRef.current) {
      lastAutoStartRef.current = previousStartTime;
      form.setFieldValue("start_time", previousStartTime);
    }
  }, [allDay, endTime, form, startTime]);

  async function onSubmit() {
    if (!(await isFormFieldsValid(form))) {
      return;
    }

    await runSubmit(async () => {
      const values = form.getFieldsValue(true) as EventCreateValues;
      const images = await uploadManagedImages({
        endpoint: "/event/image-upload-url",
        files: mediaFiles,
        uploadUrlError: copy.uploadUrlError,
      });

      const payload: Record<string, unknown> = {
        name: values.name.trim(),
        description: values.description.trim(),
        event_type: values.event_type,
        start_time: values.start_time,
        end_time: values.end_time?.trim() || "",
        allday: values.allday,
        ignore_timezone: values.ignore_timezone,
        tz: values.tz.trim(),
        images,
      };

      const effectivePkey =
        values.pkey?.trim() || (isEditing ? initialId?.trim() : "") || null;

      if (requestMode) {
        const isChangeRequest = Boolean(effectivePkey);
        const requestEntityId = effectivePkey;

        await fetchBackendWithAuth("/request/create", {
          method: "POST",
          body: JSON.stringify({
            type: getRequestTypeForEntityChange("event"),
            entity_id: requestEntityId,
            title: `${isChangeRequest ? "Request to change" : "Request to create"}: ${values.name.trim()}`,
            description: [
              `Request kind: ${isChangeRequest ? "change" : "create"} event`,
              "Entity type: event",
              requestEntityId ? `Event id: ${requestEntityId}` : null,
              `Page: ${buildCurrentPageLink(values.name.trim())}`,
              `Name: ${values.name.trim()}`,
              `Type: ${values.event_type}`,
              `Start: ${values.start_time}`,
              `End: ${values.end_time?.trim() || "(none)"}`,
              `All day: ${values.allday ? "yes" : "no"}`,
              `Ignore timezone: ${values.ignore_timezone ? "yes" : "no"}`,
              `Timezone: ${values.tz.trim()}`,
              `Images: ${images.length ? images.join(", ") : "(none)"}`,
              "",
              values.description.trim(),
            ].filter(Boolean).join("\n"),
          }),
        });

        setSubmittedId(requestEntityId ?? "request");
        message.success(copy.requestSubmittedToast);
      } else {
        if (effectivePkey) {
          payload.pkey = effectivePkey;
          payload.published = true;
        } else {
          payload.published = true;
        }

        const response = await fetchBackendWithAuth("/event", {
          method: effectivePkey ? "PUT" : "POST",
          body: JSON.stringify(payload),
        });

        const nextId = effectivePkey ?? extractSubmittedId(response);
        setSubmittedId(nextId ?? null);
        if (nextId && onSubmitted) {
          onSubmitted(nextId);
        }

        const relatedNewsPkeys = Array.isArray(values.related_news)
          ? values.related_news.filter(
              (pkey): pkey is string => typeof pkey === "string" && Boolean(pkey.trim()),
            )
          : null;
        if (nextId && relatedNewsPkeys) {
          try {
            await fetchBackendWithAuth(`/event/${encodeURIComponent(nextId)}/links`, {
              method: "PUT",
              body: JSON.stringify({ news_pkeys: relatedNewsPkeys }),
            });
          } catch (linkError) {
            console.error(linkError);
            message.error(copy.linkDealsError);
          }
        }

        message.success(effectivePkey ? copy.updatedToast : copy.createdToast);
      }
      if (!effectivePkey) {
        form.resetFields();
        setMediaFiles([]);
        form.setFieldsValue({
          event_type: "sale",
          allday: true,
          ignore_timezone: false,
          tz: browserTimezone,
        });
      }
      setCurrentStep(2);
    });
  }

  const handleNext = React.useCallback(async () => {
    const valid = await isFormFieldsValid(form);
    if (!valid) {
      return;
    }
    setPreviewValues(form.getFieldsValue(true) as EventCreateValues);
    setCurrentStep(1);
  }, [form]);

  const resetForAnother = React.useCallback(() => {
    setSubmittedId(null);
    setPreviewValues(null);
    setCurrentStep(0);
    if (!isEditing) {
      form.resetFields();
      setMediaFiles([]);
      form.setFieldsValue({
        event_type: "sale",
        allday: true,
        ignore_timezone: false,
        tz: browserTimezone,
      });
    }
  }, [browserTimezone, form, isEditing]);

  const formDisabled = !auth.profile || auth.loading || submitting;
  const currentValues = previewValues ?? (form.getFieldsValue(true) as EventCreateValues);
  const selectedEventTypeLabel =
    localizedEventTypeOptions.find((option) => option.value === currentValues.event_type)?.label ??
    currentValues.event_type ??
    eventTypesCopy.sale;
  const title = requestMode ? copy.titleRequest : isEditing ? copy.titleUpdate : copy.titleCreate;
  const description = embedded
    ? requestMode
      ? copy.descEmbeddedRequest
      : copy.descEmbeddedManage
    : requestMode
      ? copy.descStandaloneRequest
      : copy.descStandaloneManage;

  return (
    <section className="space-y-6">
      {showIntro ? (
        <PageIntro
          eyebrow={copy.eyebrow}
          title={<SaveEditorTitleWithType title={title} entityType="event" />}
          description={description}
        />
      ) : null}

      <SaveEditorSurface>
        {!embedded ? (
          <div className="mb-5 flex flex-wrap items-start justify-between gap-4 border-b border-[var(--sm-border-subtle)] pb-4">
            <div>
              <h2 className="m-0 text-lg font-bold tracking-tight text-[var(--sm-text)] sm:text-xl">
                <SaveEditorTitleWithType title={title} entityType="event" />
              </h2>
              <p className="mt-1.5 text-sm leading-6 text-[var(--sm-text-secondary)]">
                {description}
              </p>
            </div>
            {!auth.profile && !auth.loading ? (
              <Link
                href="/login"
                className="inline-flex shrink-0 items-center rounded-[var(--sm-radius-md)] border border-[var(--sm-border-strong)] bg-[var(--sm-surface-subtle)] px-3.5 py-1.5 text-xs font-bold text-[var(--sm-link)] transition hover:bg-[var(--sm-surface-tint)]"
              >
                {copy.signInButton}
              </Link>
            ) : null}
          </div>
        ) : !auth.profile && !auth.loading ? (
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-[var(--sm-radius-lg)] border border-dashed border-[var(--sm-border-strong)] bg-[var(--sm-surface-subtle)] px-5 py-4 text-sm text-[var(--sm-text-secondary)]">
            <span>{copy.signInPrompt}</span>
            <Link
              href="/login"
              className="inline-flex shrink-0 items-center rounded-[var(--sm-radius-md)] border border-[var(--sm-border-strong)] bg-[var(--sm-surface)] px-3.5 py-1.5 text-xs font-bold text-[var(--sm-link)] transition hover:bg-[var(--sm-surface-tint)]"
            >
              {copy.signInButton}
            </Link>
          </div>
        ) : null}

        {auth.profile && !auth.loading && requestMode ? (
          <div className="mb-5 rounded-[var(--sm-radius-lg)] border border-[var(--sm-border)] bg-[var(--sm-surface-tint)]/60 px-5 py-3.5 text-sm leading-6 text-[var(--sm-text-secondary)]">
            <span className="mr-2 inline-flex items-center rounded-[var(--sm-radius-pill)] bg-[var(--sm-surface)] px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-[var(--sm-link)] ring-1 ring-inset ring-[var(--sm-border)]">
              {copy.reviewQueueBadge}
            </span>
            {copy.reviewQueueNotice}
          </div>
        ) : null}

        <SaveEditorSteps
          currentStep={currentStep}
          entityType="event"
          onSelectTypeStep={isEditing ? undefined : onSelectTypeStep}
        />

        <SaveEditorErrorAlert
          error={submitError}
          onDismiss={clearSubmitError}
          className="mb-5"
        />

        {currentStep !== 0 ? <Form form={form} component={false} /> : null}

        {loading ? (
          <div className="flex min-h-[220px] items-center justify-center">
            <Spin size="large" />
          </div>
        ) : currentStep === 2 ? (
          <Result
            status="success"
            title={
              requestMode
                ? copy.resultRequestTitle
                : isEditing
                  ? copy.resultUpdateTitle
                  : copy.resultCreateTitle
            }
            subTitle={
              requestMode
                ? copy.resultRequestSubtitle
                : isEditing
                  ? copy.resultUpdateSubtitle
                  : copy.resultCreateSubtitle
            }
            extra={[
              <Button key="again" type="primary" onClick={resetForAnother}>
                {isEditing
                  ? copy.editAgain
                  : requestMode
                    ? copy.submitAnotherRequest
                    : copy.createAnother}
              </Button>,
              !requestMode && submittedId ? (
                <AppButtonLink
                  key="view"
                  href={`/event-list/view/${encodeURIComponent(submittedId)}`}
                >
                  {copy.viewEvent}
                </AppButtonLink>
              ) : null,
            ].filter(Boolean)}
          />
        ) : currentStep === 1 ? (
          <div className="space-y-5">
            <SaveEditorPreviewBanner />

            <div className="rounded-[var(--sm-radius-lg)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] p-5 sm:p-6">
              <div className="flex flex-wrap items-center gap-2.5">
                <h3 className="m-0 text-xl font-bold text-[var(--sm-text)]">
                  {currentValues.name?.trim() || copy.untitledEvent}
                </h3>
                <Tag color="cyan" className="!m-0">
                  {selectedEventTypeLabel}
                </Tag>
                {currentValues.allday ? (
                  <Tag className="!m-0">{copy.allDay}</Tag>
                ) : null}
              </div>

              <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-3">
                <div className="rounded-[var(--sm-radius-md)] border border-[var(--sm-border-subtle)] bg-[var(--sm-surface)] px-3.5 py-2.5">
                  <dt className="text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--sm-text-muted)]">
                    {copy.startLabel}
                  </dt>
                  <dd className="sm-numeral m-0 mt-1 font-semibold text-[var(--sm-text)]">
                    {currentValues.start_time || "—"}
                  </dd>
                </div>
                <div className="rounded-[var(--sm-radius-md)] border border-[var(--sm-border-subtle)] bg-[var(--sm-surface)] px-3.5 py-2.5">
                  <dt className="text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--sm-text-muted)]">
                    {copy.endLabel}
                  </dt>
                  <dd className="sm-numeral m-0 mt-1 font-semibold text-[var(--sm-text)]">
                    {currentValues.end_time?.trim() || "—"}
                  </dd>
                </div>
                <div className="rounded-[var(--sm-radius-md)] border border-[var(--sm-border-subtle)] bg-[var(--sm-surface)] px-3.5 py-2.5">
                  <dt className="text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--sm-text-muted)]">
                    {copy.timezoneLabel}
                  </dt>
                  <dd className="m-0 mt-1 font-semibold text-[var(--sm-text)]">
                    {currentValues.ignore_timezone
                      ? copy.timezoneIgnored
                      : currentValues.tz || browserTimezone}
                  </dd>
                </div>
              </dl>

              <div className="mt-4 rounded-[var(--sm-radius-md)] border border-[var(--sm-border-subtle)] bg-[var(--sm-surface)] p-4">
                <p className="m-0 text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--sm-text-muted)]">
                  {copy.descriptionLabel}
                </p>
                <MarkdownContent
                  content={currentValues.description?.trim() || copy.noDescription}
                  className="mt-2 max-w-none text-sm text-[var(--sm-text-secondary)]"
                />
              </div>

              {mediaFiles.length > 0 ? (
                <p className="m-0 mt-3 text-xs font-medium text-[var(--sm-text-muted)]">
                  {formatMessage(
                    mediaFiles.length === 1
                      ? copy.imagesAttachedSingular
                      : copy.imagesAttachedPlural,
                    { count: mediaFiles.length },
                  )}
                </p>
              ) : null}
            </div>

            <SaveEditorActionsRow
              footerAction={footerAction}
              showPrevious
              previousDisabled={submitting}
              onPrevious={() => setCurrentStep(0)}
              submitLoading={submitting}
              submitDisabled={formDisabled}
              onSubmit={() => void onSubmit()}
              submitLabel={
                submitActionLabel ??
                (requestMode
                  ? copy.titleRequest
                  : isEditing
                    ? copy.titleUpdate
                    : copy.titleCreate)
              }
            />
          </div>
        ) : (
          <>
            <Form
              form={form}
              layout="vertical"
              disabled={formDisabled}
              className="grid gap-5 md:grid-cols-2"
            >
              <Form.Item name="pkey" hidden>
                <Input />
              </Form.Item>

              <SaveEditorSection step="01" title={copy.sectionDetails}>
                <Form.Item
                  name="name"
                  label={copy.eventNameLabel}
                  className="md:col-span-2"
                  rules={[{ required: true, message: copy.eventNameRequired }]}
                >
                  <Input size="large" />
                </Form.Item>

                <Form.Item name="event_type" label={copy.eventTypeLabel}>
                  <Select size="large" options={localizedEventTypeOptions} />
                </Form.Item>

                <Form.Item
                  name="tz"
                  label={
                    <div className="flex items-center justify-between gap-3">
                      <span>{copy.timezoneLabel}</span>
                      <Form.Item name="ignore_timezone" valuePropName="checked" noStyle>
                        <Switch
                          aria-label={copy.ignoreTimezoneAria}
                          checkedChildren={copy.ignoreToggle}
                          unCheckedChildren={copy.useToggle}
                        />
                      </Form.Item>
                    </div>
                  }
                  extra={formatMessage(copy.timezoneExtra, {
                    defaultTz: browserTimezoneLabel,
                  })}
                >
                  <Select
                    size="large"
                    options={timezoneOptions}
                    disabled={Boolean(ignoreTimezone)}
                    showSearch={{
                      optionFilterProp: "label",
                      filterOption: (input, option) =>
                        typeof option?.searchText === "string" &&
                        option.searchText.includes(input.trim().toLowerCase()),
                    }}
                  />
                </Form.Item>
              </SaveEditorSection>

              <SaveEditorSection step="02" title={copy.sectionSchedule}>
                <div className="grid gap-4 md:col-span-2 md:grid-cols-3 md:items-end">
                  <Form.Item
                    name="start_time"
                    label={copy.startLabel}
                    rules={[{ required: true, message: copy.startTimeRequired }]}
                  >
                    <Input size="large" type={allDay ? "date" : "datetime-local"} />
                  </Form.Item>

                  <Form.Item
                    name="end_time"
                    label={copy.endLabel}
                    dependencies={["start_time"]}
                    rules={[
                      {
                        validator: createEndAfterStartValidator(() =>
                          form.getFieldValue("start_time"),
                        ),
                      },
                    ]}
                  >
                    <Input size="large" type={allDay ? "date" : "datetime-local"} />
                  </Form.Item>

                  <Form.Item className="!mb-0">
                    <div className="flex min-h-[40px] items-center justify-between gap-3 rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface)] px-3.5">
                      <span className="text-sm font-medium text-[var(--sm-text-secondary)]">
                        {copy.allDay}
                      </span>
                      <Form.Item name="allday" valuePropName="checked" noStyle>
                        <Switch aria-label={copy.allDay} />
                      </Form.Item>
                    </div>
                  </Form.Item>
                </div>
              </SaveEditorSection>

              <SaveEditorSection step="03" title={copy.sectionMedia} gridClassName="grid gap-5">
                <Form.Item
                  name="description"
                  label={copy.descriptionLabel}
                  rules={[{ required: true, message: copy.descriptionRequired }]}
                  className="!mb-0"
                >
                  <Input.TextArea
                    rows={6}
                    placeholder={copy.descriptionPlaceholder}
                  />
                </Form.Item>

                <EntityImageAssociationField
                  label={copy.eventImagesLabel}
                  hint={copy.eventImagesHint}
                  fileList={mediaFiles}
                  onChange={setMediaFiles}
                  uploadButtonLabel={copy.uploadEventImage}
                  invalidUrlMessage={copy.invalidEventImageUrl}
                  uploadTypeError={imageFieldCopy.uploadTypeError}
                  uploadSizeError={imageFieldCopy.uploadSizeError}
                  externalUrlPlaceholder="https://cdn.example.com/event-banner.jpg"
                />
              </SaveEditorSection>

              {!requestMode ? (
                <SaveEditorSection step="04" title={copy.sectionLinkedDeals} gridClassName="grid gap-4">
                  <Form.Item
                    name="related_news"
                    label={copy.relatedDealsLabel}
                    className="!mb-0"
                    extra={copy.relatedDealsExtra}
                  >
                    <Select
                      mode="multiple"
                      size="large"
                      options={dealOptions}
                      loading={dealsLoading}
                      placeholder={copy.relatedDealsPlaceholder}
                      showSearch={{
                        optionFilterProp: "label",
                        filterOption: (input, option) =>
                          String(option?.label ?? "")
                            .toLowerCase()
                            .includes(input.trim().toLowerCase()),
                      }}
                    />
                  </Form.Item>
                </SaveEditorSection>
              ) : null}
            </Form>

            <SaveEditorActionsRow
              footerAction={footerAction}
              showNext
              nextDisabled={formDisabled}
              onNext={() => void handleNext()}
            />
          </>
        )}
      </SaveEditorSurface>
    </section>
  );
}
