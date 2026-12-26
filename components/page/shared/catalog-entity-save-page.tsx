"use client";

import {
  App as AntdApp,
  Button,
  Form,
  Input,
  Result,
  Select,
  Spin,
  type UploadFile,
} from "antd";
import React from "react";

import { buildCurrentPageLink } from "@/components/page/request/request-page-client.helpers";
import { AppButtonLink } from "@/components/page/shared/app-button-link";
import { EntityImageAssociationField } from "@/components/page/shared/entity-image-association-field";
import { PageIntro } from "@/components/page/shared/page-intro";
import {
  SaveEditorActionsRow,
  SaveEditorErrorAlert,
  SaveEditorNotices,
  SaveEditorPreviewBanner,
  SaveEditorSection,
  SaveEditorSteps,
  SaveEditorSurface,
  SaveEditorTitleWithType,
} from "@/components/page/shared/save-editor-chrome";
import { useAuth } from "@/components/providers/auth-provider";
import { useLocaleOrDefault } from "@/components/providers/locale-provider";
import { getProgramMessages } from "@/i18n/get-program-messages";
import {
  fetchBackendWithAuth,
  unwrapBackendData,
} from "@/lib/auth-backend-client";
import {
  isFormFieldsValid,
  useEntityFormSubmit,
  validateOptionalHttpUrl,
} from "@/lib/entity-form-submit";
import {
  buildPreviewImageUrls,
  toRemoteUploadFile,
  uploadManagedImages,
} from "@/lib/entity-image-files";
import {
  asRecord,
  canModerateEntities,
  getRequestTypeForEntityChange,
  readString,
} from "@/lib/entity-management";
import {
  CARD_NETWORKS,
  formatCardNetworkLabel,
  normalizeCardNetworks,
  type CardNetwork,
} from "@/lib/program-pricing";
import type { EntityRecord } from "@/lib/stingy-mouse-api";

export type CatalogSaveFormValues = {
  pkey?: string;
  name: string;
  url?: string;
  wiki_query_title?: string;
  crunchbase_query_title?: string;
  accepted_card_networks?: CardNetwork[];
};

export type CatalogSaveDraft = {
  name?: string;
  url?: string;
  wiki_query_title?: string;
  image?: string | null;
};

export type CatalogEntitySaveConfig = {
  kind: "brand" | "site";
  label: string;
  labelCapitalized: string;
  detailRoutePrefix: string;
  apiBasePath: string;
  detailUrlKeys: string | string[];
  detailImageKeys: string | string[];
  eyebrow: string;
  manageDescription: string;
  requestNotice: string;
  identityTitle: string;
  identityDescription: string;
  nameLabel: string;
  namePlaceholder: string;
  urlLabel: string;
  wikiPlaceholder: string;
  includeCrunchbase?: boolean;
  includeAcceptedCardNetworks?: boolean;
  externalUrlPlaceholder: string;
};

type CatalogEntitySavePageProps = {
  config: CatalogEntitySaveConfig;
  initialId?: string | null;
  showIntro?: boolean;
  onSubmitted?: (entityId: string) => void;
  onViewEntity?: () => void;
  onSelectTypeStep?: () => void;
  footerAction?: React.ReactNode;
  submissionMode?: "manage" | "request";
  autoPublishOnCreate?: boolean;
  autoPublishOnUpdate?: boolean;
  submitActionLabel?: string;
  initialDraft?: CatalogSaveDraft | null;
  extraContent?: React.ReactNode;
  renderPreview: (entity: EntityRecord) => React.ReactNode;
  augmentPayload?: (payload: Record<string, unknown>, effectivePkey: string | null) => void;
  extraRequestLines?: (effectivePkey: string | null) => string[];
  onResetExtra?: () => void;
};

function extractSubmittedId(payload: unknown) {
  const record = asRecord(payload);
  if (!record) {
    return null;
  }

  return (
    readString(record, ["pkey", "id"]) ??
    readString(asRecord(record.data), ["pkey", "id"])
  );
}

function sanitizeString(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

function buildPreviewCatalogEntity({
  kind,
  labelCapitalized,
  includeCrunchbase,
  includeAcceptedCardNetworks,
  values,
  previewImageUrls,
}: {
  kind: "brand" | "site";
  labelCapitalized: string;
  includeCrunchbase?: boolean;
  includeAcceptedCardNetworks?: boolean;
  values: CatalogSaveFormValues;
  previewImageUrls: Array<{ url: string }>;
}): EntityRecord {
  return {
    pkey: values.pkey ?? `preview-${kind}`,
    name: sanitizeString(values.name) || `${labelCapitalized} detail`,
    url: sanitizeString(values.url) || "",
    wiki_query_title: sanitizeString(values.wiki_query_title) || "",
    ...(includeCrunchbase
      ? { crunchbase_query_title: sanitizeString(values.crunchbase_query_title) || "" }
      : {}),
    ...(includeAcceptedCardNetworks
      ? {
          accepted_card_networks: normalizeCardNetworks(
            values.accepted_card_networks,
          ),
        }
      : {}),
    image: previewImageUrls[0]?.url ?? "",
    social: {
      views: { count: 0 },
      commentcount: 0,
      likecount: 0,
      watchings: 0,
      reviewcount: 0,
      ratings: { _avg: { rating: 0 }, _count: 0 },
    },
  };
}

export function CatalogEntitySavePage({
  config,
  initialId = null,
  showIntro = true,
  onSubmitted,
  onViewEntity,
  onSelectTypeStep,
  footerAction,
  submissionMode = "manage",
  autoPublishOnCreate = false,
  autoPublishOnUpdate = false,
  submitActionLabel,
  initialDraft = null,
  extraContent,
  renderPreview,
  augmentPayload,
  extraRequestLines,
  onResetExtra,
}: CatalogEntitySavePageProps) {
  const { kind, label, labelCapitalized } = config;
  const auth = useAuth();
  const locale = useLocaleOrDefault();
  const programCopy = getProgramMessages(locale);
  const { message } = AntdApp.useApp();
  const [form] = Form.useForm<CatalogSaveFormValues>();
  const [loading, setLoading] = React.useState(Boolean(initialId));
  const { submitting, submitError, clearSubmitError, runSubmit } = useEntityFormSubmit(
    `We couldn't save that ${label}.`,
  );
  const [currentStep, setCurrentStep] = React.useState(0);
  const [submittedId, setSubmittedId] = React.useState<string | null>(null);
  const [previewValues, setPreviewValues] = React.useState<CatalogSaveFormValues | null>(null);
  const [mediaFiles, setMediaFiles] = React.useState<UploadFile[]>(() =>
    !initialId && initialDraft?.image ? [toRemoteUploadFile(initialDraft.image)] : [],
  );
  const isEditing = Boolean(initialId);
  const canManage = canModerateEntities(auth.profile);
  const requestMode = submissionMode === "request" && !canManage;
  const previewImageUrls = React.useMemo(() => buildPreviewImageUrls(mediaFiles), [mediaFiles]);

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
    if (initialId || !initialDraft) {
      return;
    }

    form.setFieldsValue({
      name: initialDraft.name ?? "",
      url: initialDraft.url ?? "",
      wiki_query_title: initialDraft.wiki_query_title ?? "",
    });
  }, [form, initialDraft, initialId]);

  React.useEffect(() => {
    if (!initialId) {
      return;
    }

    let cancelled = false;

    const load = async () => {
      setLoading(true);

      try {
        const response = await fetchBackendWithAuth<{ data?: Record<string, unknown> }>(
          `${config.apiBasePath}/detail/${encodeURIComponent(initialId)}?trackView=false`,
        );
        const detail = unwrapBackendData(response);

        if (!detail || cancelled) {
          return;
        }

        form.setFieldsValue({
          pkey: readString(detail, "pkey") ?? undefined,
          name: readString(detail, "name") ?? "",
          url: readString(detail, config.detailUrlKeys) ?? "",
          wiki_query_title: readString(detail, "wiki_query_title") ?? "",
          ...(config.includeCrunchbase
            ? { crunchbase_query_title: readString(detail, "crunchbase_query_title") ?? "" }
            : {}),
          ...(config.includeAcceptedCardNetworks
            ? {
                accepted_card_networks: normalizeCardNetworks(
                  detail.accepted_card_networks,
                ),
              }
            : {}),
        });
        const existingImage = readString(detail, config.detailImageKeys);
        setMediaFiles(existingImage ? [toRemoteUploadFile(existingImage)] : []);
      } catch (error) {
        console.error(error);
        if (!cancelled) {
          message.error(`We couldn't load that ${label}.`);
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
    config.apiBasePath,
    config.detailImageKeys,
    config.detailUrlKeys,
    config.includeAcceptedCardNetworks,
    config.includeCrunchbase,
    form,
    initialId,
    label,
    message,
  ]);

  const handleNext = React.useCallback(async () => {
    if (!(await isFormFieldsValid(form))) {
      return;
    }
    clearSubmitError();
    setPreviewValues(form.getFieldsValue(true) as CatalogSaveFormValues);
    setCurrentStep(1);
  }, [clearSubmitError, form]);

  const handleSubmit = React.useCallback(async () => {
    await runSubmit(async () => {
      const values =
        previewValues ??
        ((await form.validateFields(), form.getFieldsValue(true)) as CatalogSaveFormValues);
      const effectivePkey = values.pkey?.trim() || initialId || null;
      const images = await uploadManagedImages({
        endpoint: `${config.apiBasePath}/image-upload-url`,
        files: mediaFiles,
        uploadUrlError: `We couldn't prepare the ${label} image upload.`,
      });

      const payload: Record<string, unknown> = {
        name: values.name.trim(),
        url: values.url?.trim() || "",
        image: images[0] ?? "",
        wiki_query_title: values.wiki_query_title?.trim() || "",
        ...(config.includeCrunchbase
          ? { crunchbase_query_title: values.crunchbase_query_title?.trim() || "" }
          : {}),
        ...(config.includeAcceptedCardNetworks
          ? {
              accepted_card_networks: normalizeCardNetworks(
                values.accepted_card_networks,
              ),
            }
          : {}),
      };

      augmentPayload?.(payload, effectivePkey);

      if (requestMode) {
        const isChangeRequest = Boolean(effectivePkey);
        const descriptionLines = [
          `Request kind: ${isChangeRequest ? "change" : "create"} ${label}`,
          `Entity type: ${label}`,
          effectivePkey ? `${labelCapitalized} id: ${effectivePkey}` : null,
          `Page: ${buildCurrentPageLink(values.name.trim())}`,
          `Name: ${values.name.trim()}`,
          `URL: ${values.url?.trim() || "(none)"}`,
          `Image: ${images[0] ?? "(none)"}`,
          `Wiki query title: ${values.wiki_query_title?.trim() || "(none)"}`,
          config.includeCrunchbase
            ? `Crunchbase query title: ${values.crunchbase_query_title?.trim() || "(none)"}`
            : null,
          config.includeAcceptedCardNetworks
            ? `Accepted card networks: ${
                normalizeCardNetworks(values.accepted_card_networks)
                  .map((code) => formatCardNetworkLabel(code) ?? code)
                  .join(", ") || "All standard cards"
              }`
            : null,
          ...(extraRequestLines ? extraRequestLines(effectivePkey) : []),
        ].filter((line): line is string => line !== null);

        await fetchBackendWithAuth("/request/create", {
          method: "POST",
          body: JSON.stringify({
            type: getRequestTypeForEntityChange(kind),
            entity_id: effectivePkey,
            title: `${isChangeRequest ? "Request to change" : "Request to create"}: ${values.name.trim()}`,
            description: descriptionLines.join("\n"),
          }),
        });

        setSubmittedId(effectivePkey ?? "request");
        message.success(`${labelCapitalized} request submitted.`);
      } else {
        if (effectivePkey) {
          payload.pkey = effectivePkey;
          if (autoPublishOnUpdate || (canManage && submissionMode === "manage")) {
            payload.published = true;
          }
        } else if (autoPublishOnCreate || (canManage && submissionMode === "manage")) {
          payload.published = true;
        }

        const response = await fetchBackendWithAuth(config.apiBasePath, {
          method: effectivePkey ? "PUT" : "POST",
          body: JSON.stringify(payload),
        });

        const nextId = effectivePkey ?? extractSubmittedId(response);
        setSubmittedId(nextId ?? null);
        if (nextId && onSubmitted) {
          onSubmitted(nextId);
        }
        message.success(
          effectivePkey ? `${labelCapitalized} updated.` : `${labelCapitalized} created.`,
        );
      }
      setCurrentStep(2);
    });
  }, [
    augmentPayload,
    autoPublishOnCreate,
    autoPublishOnUpdate,
    canManage,
    config.apiBasePath,
    config.includeAcceptedCardNetworks,
    config.includeCrunchbase,
    extraRequestLines,
    form,
    initialId,
    kind,
    label,
    labelCapitalized,
    mediaFiles,
    message,
    onSubmitted,
    previewValues,
    requestMode,
    runSubmit,
    submissionMode,
  ]);

  const resetForAnother = React.useCallback(() => {
    setCurrentStep(0);
    setPreviewValues(null);
    if (!isEditing) {
      setSubmittedId(null);
      setMediaFiles([]);
      onResetExtra?.();
      form.resetFields();
    }
  }, [form, isEditing, onResetExtra]);

  const formDisabled = !auth.profile || auth.loading || submitting;
  const currentValues = previewValues ?? form.getFieldsValue(true);
  const previewEntity = React.useMemo(
    () =>
      buildPreviewCatalogEntity({
        kind,
        labelCapitalized,
        includeCrunchbase: config.includeCrunchbase,
        includeAcceptedCardNetworks: config.includeAcceptedCardNetworks,
        values: currentValues,
        previewImageUrls,
      }),
    [
      config.includeAcceptedCardNetworks,
      config.includeCrunchbase,
      currentValues,
      kind,
      labelCapitalized,
      previewImageUrls,
    ],
  );

  return (
    <section className="space-y-6">
      {showIntro ? (
        <PageIntro
          eyebrow={config.eyebrow}
          title={
            <SaveEditorTitleWithType
              title={isEditing ? `Update ${label}` : `Create ${label}`}
              entityType={kind}
            />
          }
          description={
            requestMode
              ? `Standard and prime users can submit ${label} requests here for moderator review.`
              : config.manageDescription
          }
        />
      ) : null}

      <SaveEditorSurface>
        <SaveEditorNotices
          showSignInNotice={!auth.profile && !auth.loading}
          signInPrompt={`Sign in with a moderator or admin account to manage ${label}s.`}
          showRequestNotice={Boolean(auth.profile && !auth.loading && requestMode)}
          requestPrompt={config.requestNotice}
        />

        <SaveEditorSteps
          currentStep={currentStep}
          entityType={kind}
          onSelectTypeStep={isEditing ? undefined : onSelectTypeStep}
        />

        <SaveEditorErrorAlert error={submitError} onDismiss={clearSubmitError} />

        <Form
          form={form}
          layout="vertical"
          disabled={formDisabled}
          className="grid gap-5 md:grid-cols-2"
        >
          {loading ? (
            <div className="md:col-span-2 flex min-h-[220px] items-center justify-center">
              <Spin size="large" />
            </div>
          ) : currentStep === 2 ? (
            <div className="md:col-span-2">
              <Result
                status="success"
                title={
                  requestMode
                    ? `${labelCapitalized} request submitted`
                    : isEditing
                      ? `${labelCapitalized} updated`
                      : `${labelCapitalized} saved`
                }
                subTitle={
                  requestMode
                    ? `Your ${label} request has been sent for moderator review.`
                    : isEditing
                      ? `The ${label} record has been updated.`
                      : `The ${label} record has been submitted.`
                }
                extra={[
                  <Button key="again" type="primary" onClick={() => resetForAnother()}>
                    {isEditing
                      ? "Edit again"
                      : requestMode
                        ? "Submit another request"
                        : "Create another"}
                  </Button>,
                  !requestMode && submittedId ? (
                    <AppButtonLink
                      key="view"
                      href={`${config.detailRoutePrefix}/${encodeURIComponent(submittedId)}`}
                      onClick={onViewEntity}
                    >
                      View {label}
                    </AppButtonLink>
                  ) : null,
                ]}
              />
            </div>
          ) : currentStep === 1 ? (
            <>
              <SaveEditorPreviewBanner />
              <div className="md:col-span-2">{renderPreview(previewEntity)}</div>

              <SaveEditorActionsRow
                footerAction={footerAction}
                showPrevious
                previousDisabled={submitting}
                onPrevious={() => setCurrentStep(0)}
                submitLoading={submitting}
                onSubmit={() => void handleSubmit()}
                submitLabel={
                  submitActionLabel ??
                  (requestMode
                    ? `Submit ${label} request`
                    : isEditing
                      ? `Update ${label}`
                      : `Create ${label}`)
                }
              />
            </>
          ) : (
            <>
              <SaveEditorSection
                step="01"
                title={config.identityTitle}
                description={config.identityDescription}
              >
                <Form.Item
                  name="name"
                  label={config.nameLabel}
                  rules={[{ required: true, message: `${config.nameLabel} is required.` }]}
                >
                  <Input size="large" placeholder={config.namePlaceholder} />
                </Form.Item>

                <Form.Item
                  name="url"
                  label={config.urlLabel}
                  rules={[{ validator: validateOptionalHttpUrl }]}
                >
                  <Input size="large" placeholder="https://www.example.com" />
                </Form.Item>

                <Form.Item
                  name="wiki_query_title"
                  label="Wiki query title"
                  className={config.includeCrunchbase ? undefined : "md:col-span-2"}
                >
                  <Input size="large" placeholder={config.wikiPlaceholder} />
                </Form.Item>

                {config.includeCrunchbase ? (
                  <Form.Item name="crunchbase_query_title" label="Crunchbase query title">
                    <Input size="large" placeholder="Razer Inc." />
                  </Form.Item>
                ) : null}

                {config.includeAcceptedCardNetworks ? (
                  <Form.Item
                    name="accepted_card_networks"
                    label={programCopy.acceptedCards.fieldLabel}
                    extra={programCopy.acceptedCards.fieldExtra}
                    className="md:col-span-2"
                  >
                    <Select
                      mode="multiple"
                      size="large"
                      allowClear
                      placeholder={programCopy.acceptedCards.fieldPlaceholder}
                      options={CARD_NETWORKS.map((code) => ({
                        value: code,
                        label:
                          formatCardNetworkLabel(code, programCopy.cardNetworks) ??
                          code,
                      }))}
                    />
                  </Form.Item>
                ) : null}
              </SaveEditorSection>

              <SaveEditorSection
                step="02"
                title={`${labelCapitalized} media`}
                gridClassName="grid gap-4"
              >
                <EntityImageAssociationField
                  label={`${labelCapitalized} image`}
                  hint={`Use either a direct image upload or an external image URL. The first image becomes the ${label} image.`}
                  fileList={mediaFiles}
                  onChange={setMediaFiles}
                  multiple={false}
                  maxCount={1}
                  uploadButtonLabel={`Upload ${label} image`}
                  externalUrlPlaceholder={config.externalUrlPlaceholder}
                  invalidUrlMessage={`Enter a valid ${label} image URL.`}
                />
              </SaveEditorSection>

              {extraContent ? (
                <div className="md:col-span-2">{extraContent}</div>
              ) : null}

              <SaveEditorActionsRow
                footerAction={footerAction}
                showNext
                nextDisabled={formDisabled}
                onNext={() => void handleNext()}
              />
            </>
          )}
        </Form>
      </SaveEditorSurface>
    </section>
  );
}
