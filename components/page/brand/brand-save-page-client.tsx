"use client";

import { App as AntdApp, Button, Form, Input, Result, Spin, type UploadFile } from "antd";
import React from "react";

import { BrandDetailPage } from "@/components/page/brand/brand-detail-page";
import { buildCurrentPageLink } from "@/components/page/request/request-page-client.helpers";
import { AppButtonLink } from "@/components/page/shared/app-button-link";
import { EntityImageAssociationField } from "@/components/page/shared/entity-image-association-field";
import {
  DraftItemFamily,
  ItemFamilyManagementPanel,
} from "@/components/page/shared/item-family-management-panel";
import { useAuth } from "@/components/providers/auth-provider";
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
import { EntityRecord } from "@/lib/stingy-mouse-api";

type BrandSavePageClientProps = {
  initialId?: string | null;
  showIntro?: boolean;
  onSubmitted?: (brandId: string) => void;
  onViewBrand?: () => void;
  onSelectTypeStep?: () => void;
  footerAction?: React.ReactNode;
  submissionMode?: "manage" | "request";
  autoPublishOnCreate?: boolean;
  submitActionLabel?: string;
  extraContent?: React.ReactNode;
};

type BrandFormValues = {
  pkey?: string;
  name: string;
  url?: string;
  wiki_query_title?: string;
  crunchbase_query_title?: string;
};

function extractSubmittedId(payload: unknown) {
  const record = asRecord(payload);
  if (!record) {
    return null;
  }

  return readString(record, ["pkey", "id"]) ?? readString(asRecord(record.data), ["pkey", "id"]);
}

function sanitizeString(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

function buildPreviewBrandEntity({
  values,
  previewImageUrls,
}: {
  values: BrandFormValues;
  previewImageUrls: Array<{ url: string }>;
}): EntityRecord {
  return {
    pkey: values.pkey ?? "preview-brand",
    name: sanitizeString(values.name) || "Brand detail",
    url: sanitizeString(values.url) || "",
    wiki_query_title: sanitizeString(values.wiki_query_title) || "",
    crunchbase_query_title: sanitizeString(values.crunchbase_query_title) || "",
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

function buildPreviewFamilies(families: DraftItemFamily[]) {
  return families.map((family) => ({
    pkey: family.client_id,
    name: family.name,
    description: family.description ?? "",
    parent_pkey: family.parent_client_id ?? null,
  })) satisfies EntityRecord[];
}

export function BrandSavePageClient({
  initialId = null,
  showIntro = true,
  onSubmitted,
  onViewBrand,
  onSelectTypeStep,
  footerAction,
  submissionMode = "manage",
  autoPublishOnCreate = false,
  submitActionLabel,
  extraContent,
}: BrandSavePageClientProps) {
  const auth = useAuth();
  const { message } = AntdApp.useApp();
  const [form] = Form.useForm<BrandFormValues>();
  const [loading, setLoading] = React.useState(Boolean(initialId));
  const { submitting, submitError, clearSubmitError, runSubmit } = useEntityFormSubmit(
    "We couldn't save that brand.",
  );
  const [currentStep, setCurrentStep] = React.useState(0);
  const [submittedId, setSubmittedId] = React.useState<string | null>(null);
  const [mediaFiles, setMediaFiles] = React.useState<UploadFile[]>([]);
  const [draftFamilies, setDraftFamilies] = React.useState<DraftItemFamily[]>([]);
  const [previewValues, setPreviewValues] = React.useState<BrandFormValues | null>(null);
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
    if (!initialId) {
      return;
    }

    let cancelled = false;

    const load = async () => {
      setLoading(true);

      try {
        const response = await fetchBackendWithAuth<{ data?: Record<string, unknown> }>(
          `/brand/detail/${encodeURIComponent(initialId)}?trackView=false`,
        );
        const detail = unwrapBackendData(response);

        if (!detail || cancelled) {
          return;
        }

        form.setFieldsValue({
          pkey: readString(detail, "pkey") ?? undefined,
          name: readString(detail, "name") ?? "",
          url: readString(detail, "url") ?? "",
          wiki_query_title: readString(detail, "wiki_query_title") ?? "",
          crunchbase_query_title: readString(detail, "crunchbase_query_title") ?? "",
        });
        const existingImage = readString(detail, "image");
        setMediaFiles(existingImage ? [toRemoteUploadFile(existingImage)] : []);
      } catch (error) {
        console.error(error);
        if (!cancelled) {
          message.error("We couldn't load that brand.");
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
  }, [form, initialId, message]);

  const handleNext = React.useCallback(async () => {
    if (!(await isFormFieldsValid(form))) {
      return;
    }
    clearSubmitError();
    setPreviewValues(form.getFieldsValue(true) as BrandFormValues);
    setCurrentStep(1);
  }, [clearSubmitError, form]);

  const handleSubmit = React.useCallback(async () => {
    await runSubmit(async () => {
      const values = previewValues ?? ((await form.validateFields(), form.getFieldsValue(true)) as BrandFormValues);
      const effectivePkey = values.pkey?.trim() || initialId || null;
      const images = await uploadManagedImages({
        endpoint: "/brand/image-upload-url",
        files: mediaFiles,
        uploadUrlError: "We couldn't prepare the brand image upload.",
      });

      const payload: Record<string, unknown> = {
        name: values.name.trim(),
        url: values.url?.trim() || "",
        image: images[0] ?? "",
        wiki_query_title: values.wiki_query_title?.trim() || "",
        crunchbase_query_title: values.crunchbase_query_title?.trim() || "",
      };

      if (!effectivePkey && draftFamilies.length > 0) {
        payload.families = draftFamilies.map((family) => ({
          client_id: family.client_id,
          name: family.name,
          description: family.description ?? "",
          parent_client_id: family.parent_client_id ?? "",
        }));
      }

      const familyDescriptionLines = !effectivePkey && draftFamilies.length > 0
        ? [
            "Product families:",
            ...draftFamilies.map((family) => {
              const parentName = family.parent_client_id
                ? draftFamilies.find((candidate) => candidate.client_id === family.parent_client_id)?.name ?? family.parent_client_id
                : "(top level)";
              return `- ${family.name} | parent: ${parentName} | description: ${family.description?.trim() || "(none)"}`;
            }),
          ]
        : ["Product families: (none)"];

      if (requestMode) {
        const isChangeRequest = Boolean(effectivePkey);
        await fetchBackendWithAuth("/request/create", {
          method: "POST",
          body: JSON.stringify({
            type: getRequestTypeForEntityChange("brand"),
            entity_id: effectivePkey,
            title: `${isChangeRequest ? "Request to change" : "Request to create"}: ${values.name.trim()}`,
            description: [
              `Request kind: ${isChangeRequest ? "change" : "create"} brand`,
              "Entity type: brand",
              effectivePkey ? `Brand id: ${effectivePkey}` : null,
              `Page: ${buildCurrentPageLink(values.name.trim())}`,
              `Name: ${values.name.trim()}`,
              `URL: ${values.url?.trim() || "(none)"}`,
              `Image: ${images[0] ?? "(none)"}`,
              `Wiki query title: ${values.wiki_query_title?.trim() || "(none)"}`,
              `Crunchbase query title: ${values.crunchbase_query_title?.trim() || "(none)"}`,
              "",
              ...familyDescriptionLines,
            ].filter(Boolean).join("\n"),
          }),
        });

        message.success("Brand request submitted.");
        setSubmittedId(effectivePkey ?? "request");
      } else {
        if (effectivePkey) {
          payload.pkey = effectivePkey;
          if (canManage && submissionMode === "manage") {
            payload.published = true;
          }
        } else if (autoPublishOnCreate || (canManage && submissionMode === "manage")) {
          payload.published = true;
        }

        const response = await fetchBackendWithAuth("/brand", {
          method: effectivePkey ? "PUT" : "POST",
          body: JSON.stringify(payload),
        });

        const nextId = effectivePkey ?? extractSubmittedId(response);
        setSubmittedId(nextId ?? null);
        if (nextId && onSubmitted) {
          onSubmitted(nextId);
        }
        message.success(effectivePkey ? "Brand updated." : "Brand created.");
      }
      setCurrentStep(2);
    });
  }, [
    autoPublishOnCreate,
    canManage,
    draftFamilies,
    form,
    initialId,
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
      setDraftFamilies([]);
      form.resetFields();
    }
  }, [form, isEditing]);

  const formDisabled = !auth.profile || auth.loading || submitting;
  const currentValues = previewValues ?? form.getFieldsValue(true);
  const previewEntity = React.useMemo(
    () => buildPreviewBrandEntity({ values: currentValues, previewImageUrls }),
    [currentValues, previewImageUrls],
  );
  const previewFamilies = React.useMemo(() => buildPreviewFamilies(draftFamilies), [draftFamilies]);
  const previewFamilyId = previewFamilies[0]?.pkey as string | undefined;

  return (
    <section className="space-y-6">
      {showIntro ? (
        <PageIntro
          eyebrow="Brand Editor"
          title={
            <SaveEditorTitleWithType
              title={isEditing ? "Update brand" : "Create brand"}
              entityType="brand"
            />
          }
          description={requestMode
            ? "Standard and prime users can submit brand requests here for moderator review."
            : "Moderator and admin accounts can maintain brand records here."}
        />
      ) : null}

      <SaveEditorSurface>
        <SaveEditorNotices
          showSignInNotice={!auth.profile && !auth.loading}
          signInPrompt="Sign in with a moderator or admin account to manage brands."
          showRequestNotice={Boolean(auth.profile && !auth.loading && requestMode)}
          requestPrompt="Your account can fill out the full brand editor here, but submission will be sent as a request for moderator review."
        />

        <SaveEditorSteps
          currentStep={currentStep}
          entityType="brand"
          onSelectTypeStep={isEditing ? undefined : onSelectTypeStep}
        />

        <SaveEditorErrorAlert error={submitError} onDismiss={clearSubmitError} />

        <Form form={form} layout="vertical" disabled={formDisabled} className="grid gap-5 md:grid-cols-2">
          {loading ? (
            <div className="md:col-span-2 flex min-h-[220px] items-center justify-center">
              <Spin size="large" />
            </div>
          ) : currentStep === 2 ? (
            <div className="md:col-span-2">
              <Result
                status="success"
                title={requestMode ? "Brand request submitted" : (isEditing ? "Brand updated" : "Brand saved")}
                subTitle={
                  requestMode
                    ? "Your brand request has been sent for moderator review."
                    : isEditing
                      ? "The brand record has been updated."
                      : "The brand record has been submitted."
                }
                extra={[
                  <Button key="again" type="primary" onClick={() => resetForAnother()}>
                    {isEditing ? "Edit again" : requestMode ? "Submit another request" : "Create another"}
                  </Button>,
                  !requestMode && submittedId ? (
                    <AppButtonLink
                      key="view"
                      href={`/brand-detail/${encodeURIComponent(submittedId)}`}
                      onClick={onViewBrand}
                    >
                      View brand
                    </AppButtonLink>
                  ) : null,
                ]}
              />
            </div>
          ) : currentStep === 1 ? (
            <>
              <SaveEditorPreviewBanner />
              <div className="md:col-span-2">
                <BrandDetailPage
                  entityId="preview-brand"
                  entity={previewEntity}
                  families={previewFamilies}
                  popularItems={[]}
                  latestItems={[]}
                  selectedFamilyId={previewFamilyId ?? null}
                  selectedYear={null}
                  familyItems={[]}
                  experiences={null}
                  countData={null}
                  stats={null}
                  latestRatedItems={[]}
                  trendData={null}
                  keywordNews={null}
                  currentView={previewFamilies.length > 0 ? "family" : "info"}
                  isPreview
                />
              </div>

              <SaveEditorActionsRow
                footerAction={footerAction}
                showPrevious
                previousDisabled={submitting}
                onPrevious={() => setCurrentStep(0)}
                submitLoading={submitting}
                onSubmit={() => void handleSubmit()}
                submitLabel={submitActionLabel ?? (requestMode ? "Submit brand request" : isEditing ? "Update brand" : "Create brand")}
              />
            </>
          ) : (
            <>
              <SaveEditorSection
                step="01"
                title="Brand identity & references"
                description="Core brand details and optional knowledge-base lookup titles."
              >
                <Form.Item
                  name="name"
                  label="Brand name"
                  rules={[{ required: true, message: "Brand name is required." }]}
                >
                  <Input size="large" placeholder="Razer" />
                </Form.Item>

                <Form.Item
                  name="url"
                  label="Official URL"
                  rules={[{ validator: validateOptionalHttpUrl }]}
                >
                  <Input size="large" placeholder="https://www.example.com" />
                </Form.Item>

                <Form.Item name="wiki_query_title" label="Wiki query title">
                  <Input size="large" placeholder="Razer" />
                </Form.Item>

                <Form.Item name="crunchbase_query_title" label="Crunchbase query title">
                  <Input size="large" placeholder="Razer Inc." />
                </Form.Item>
              </SaveEditorSection>

              <SaveEditorSection step="02" title="Brand media" gridClassName="grid gap-4">
                <EntityImageAssociationField
                  label="Brand image"
                  hint="Use either a direct image upload or an external image URL. The first image becomes the brand image."
                  fileList={mediaFiles}
                  onChange={setMediaFiles}
                  multiple={false}
                  maxCount={1}
                  uploadButtonLabel="Upload brand image"
                  externalUrlPlaceholder="https://cdn.example.com/logo.png"
                  invalidUrlMessage="Enter a valid brand image URL."
                />
              </SaveEditorSection>

              {extraContent ? (
                <div className="md:col-span-2">{extraContent}</div>
              ) : null}

              {!isEditing ? (
                <div className="md:col-span-2">
                  <ItemFamilyManagementPanel
                    mode="draft"
                    families={draftFamilies}
                    onDraftFamiliesChange={setDraftFamilies}
                    title="Family management"
                    description="Add product families now and they will be created right after the brand is created."
                    emptyMessage="No product families are staged for this brand yet."
                  />
                </div>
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
