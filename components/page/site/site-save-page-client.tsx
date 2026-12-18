"use client";

import Link from "next/link";
import { App as AntdApp, Button, Checkbox, Form, Input, Result, Spin, type UploadFile } from "antd";
import React from "react";

import { SiteDetailPage } from "@/components/page/site/site-detail-page";
import { EntityImageAssociationField } from "@/components/page/shared/entity-image-association-field";
import { useAuth } from "@/components/providers/auth-provider";
import { PageIntro } from "@/components/page/shared/page-intro";
import {
  SaveEditorActionsRow,
  SaveEditorNotices,
  SaveEditorSteps,
} from "@/components/page/shared/save-editor-chrome";
import {
  fetchBackendWithAuth,
  unwrapBackendData,
} from "@/lib/auth-backend-client";
import {
  isFormFieldsValid,
  useEntityFormSubmit,
} from "@/lib/entity-form-submit";
import { buildPreviewImageUrls, toRemoteUploadFile, uploadManagedImages } from "@/lib/entity-image-files";
import {
  asRecord,
  canModerateEntities,
  getRequestTypeForEntityChange,
  readString,
} from "@/lib/entity-management";
import { EntityRecord } from "@/lib/stingy-mouse-api";

type SiteSavePageClientProps = {
  initialId?: string | null;
  showIntro?: boolean;
  onSubmitted?: (siteId: string) => void;
  onViewSite?: () => void;
  footerAction?: React.ReactNode;
  submissionMode?: "manage" | "request";
  autoPublishOnCreate?: boolean;
  autoPublishOnUpdate?: boolean;
  submitActionLabel?: string;
  initialDraft?: {
    name?: string;
    url?: string;
    wiki_query_title?: string;
    no_sales_tax?: boolean;
    image?: string | null;
  } | null;
};

type SiteFormValues = {
  pkey?: string;
  name: string;
  url?: string;
  wiki_query_title?: string;
  no_sales_tax?: boolean;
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

function buildCurrentPageLink(label: string) {
  if (typeof window === "undefined") {
    return label;
  }

  return `[${label}](${window.location.href})`;
}

function buildPreviewSiteEntity({
  values,
  previewImageUrls,
}: {
  values: SiteFormValues;
  previewImageUrls: Array<{ url: string }>;
}): EntityRecord {
  return {
    pkey: values.pkey ?? "preview-site",
    name: sanitizeString(values.name) || "Site detail",
    url: sanitizeString(values.url) || "",
    wiki_query_title: sanitizeString(values.wiki_query_title) || "",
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

export function SiteSavePageClient({
  initialId = null,
  showIntro = true,
  onSubmitted,
  onViewSite,
  footerAction,
  submissionMode = "manage",
  autoPublishOnCreate = false,
  autoPublishOnUpdate = false,
  submitActionLabel,
  initialDraft = null,
}: SiteSavePageClientProps) {
  const auth = useAuth();
  const { message } = AntdApp.useApp();
  const [form] = Form.useForm<SiteFormValues>();
  const [loading, setLoading] = React.useState(Boolean(initialId));
  const { submitting, runSubmit } = useEntityFormSubmit(
    "We couldn't save that site.",
  );
  const [currentStep, setCurrentStep] = React.useState(0);
  const [submittedId, setSubmittedId] = React.useState<string | null>(null);
  const [previewValues, setPreviewValues] = React.useState<SiteFormValues | null>(null);
  const [mediaFiles, setMediaFiles] = React.useState<UploadFile[]>(
    () => (!initialId && initialDraft?.image ? [toRemoteUploadFile(initialDraft.image)] : []),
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
      no_sales_tax: initialDraft.no_sales_tax === true,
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
          `/site/detail/${encodeURIComponent(initialId)}?trackView=false`,
        );
        const detail = unwrapBackendData(response);

        if (!detail || cancelled) {
          return;
        }

        form.setFieldsValue({
          pkey: readString(detail, "pkey") ?? undefined,
          name: readString(detail, "name") ?? "",
          url: readString(detail, ["url", "website", "domain"]) ?? "",
          wiki_query_title: readString(detail, "wiki_query_title") ?? "",
          no_sales_tax: detail.no_sales_tax === true,
        });
        const existingImage = readString(detail, ["image", "logo"]);
        setMediaFiles(existingImage ? [toRemoteUploadFile(existingImage)] : []);
      } catch (error) {
        console.error(error);
        if (!cancelled) {
          message.error("We couldn't load that site.");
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
    setPreviewValues(form.getFieldsValue(true) as SiteFormValues);
    setCurrentStep(1);
  }, [form]);

  const handleSubmit = React.useCallback(async () => {
    await runSubmit(async () => {
      const values = previewValues ?? ((await form.validateFields(), form.getFieldsValue(true)) as SiteFormValues);
      const effectivePkey = values.pkey?.trim() || initialId || null;
      const images = await uploadManagedImages({
        endpoint: "/site/image-upload-url",
        files: mediaFiles,
        uploadUrlError: "We couldn't prepare the site image upload.",
      });

      const payload: Record<string, unknown> = {
        name: values.name.trim(),
        url: values.url?.trim() || "",
        image: images[0] ?? "",
        wiki_query_title: values.wiki_query_title?.trim() || "",
        no_sales_tax: values.no_sales_tax === true,
      };

      if (requestMode) {
        const isChangeRequest = Boolean(effectivePkey);
        await fetchBackendWithAuth("/request/create", {
          method: "POST",
          body: JSON.stringify({
            type: getRequestTypeForEntityChange("site"),
            entity_id: effectivePkey,
            title: `${isChangeRequest ? "Request to change" : "Request to create"}: ${values.name.trim()}`,
            description: [
              `Request kind: ${isChangeRequest ? "change" : "create"} site`,
              "Entity type: site",
              effectivePkey ? `Site id: ${effectivePkey}` : null,
              `Page: ${buildCurrentPageLink(values.name.trim())}`,
              `Name: ${values.name.trim()}`,
              `URL: ${values.url?.trim() || "(none)"}`,
              `Image: ${images[0] ?? "(none)"}`,
              `Wiki query title: ${values.wiki_query_title?.trim() || "(none)"}`,
              `No sales tax: ${values.no_sales_tax === true ? "yes" : "no"}`,
            ].filter(Boolean).join("\n"),
          }),
        });

        setSubmittedId(effectivePkey ?? "request");
        message.success("Site request submitted.");
      } else {
        if (effectivePkey) {
          payload.pkey = effectivePkey;
          if (autoPublishOnUpdate || (canManage && submissionMode === "manage")) {
            payload.published = true;
          }
        } else if (autoPublishOnCreate || (canManage && submissionMode === "manage")) {
          payload.published = true;
        }

        const response = await fetchBackendWithAuth("/site", {
          method: effectivePkey ? "PUT" : "POST",
          body: JSON.stringify(payload),
        });

        const nextId = effectivePkey ?? extractSubmittedId(response);
        setSubmittedId(nextId ?? null);
        if (nextId && onSubmitted) {
          onSubmitted(nextId);
        }
        message.success(effectivePkey ? "Site updated." : "Site created.");
      }
      setCurrentStep(2);
    });
  }, [
    autoPublishOnCreate,
    autoPublishOnUpdate,
    canManage,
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
    setSubmittedId(null);
    setPreviewValues(null);
    setMediaFiles([]);
    form.resetFields();
  }, [form]);

  const formDisabled = !auth.profile || auth.loading || submitting;
  const currentValues = previewValues ?? form.getFieldsValue(true);
  const previewEntity = React.useMemo(
    () => buildPreviewSiteEntity({ values: currentValues, previewImageUrls }),
    [currentValues, previewImageUrls],
  );

  return (
    <section className="space-y-6">
      {showIntro ? (
        <PageIntro
          eyebrow="Site Editor"
          title={isEditing ? "Update site" : "Create site"}
          description={requestMode
            ? "Standard and prime users can submit site requests here for moderator review."
            : "Moderator and admin accounts can maintain site and store records here."}
        />
      ) : null}

      <div className="rounded-[1.5rem] border border-[#d9eeee] bg-white p-6 shadow-[0_20px_50px_rgba(15,23,42,0.07)]">
        <SaveEditorNotices
          showSignInNotice={!auth.profile && !auth.loading}
          signInPrompt="Sign in with a moderator or admin account to manage sites."
          showRequestNotice={Boolean(auth.profile && !auth.loading && requestMode)}
          requestPrompt="Your account can use this full site editor, but the submission will be sent as a request for moderator review."
        />

        <SaveEditorSteps currentStep={currentStep} />

        <Form form={form} layout="vertical" disabled={formDisabled} className="grid gap-4 md:grid-cols-2">
          {loading ? (
            <div className="md:col-span-2 flex min-h-[220px] items-center justify-center">
              <Spin size="large" />
            </div>
          ) : currentStep === 2 ? (
            <div className="md:col-span-2">
              <Result
                status="success"
                title={requestMode ? "Site request submitted" : (isEditing ? "Site updated" : "Site saved")}
                subTitle={
                  requestMode
                    ? "Your site request has been sent for moderator review."
                    : isEditing
                      ? "The site record has been updated."
                      : "The site record has been submitted."
                }
                extra={[
                  <Button key="again" type="primary" onClick={() => resetForAnother()}>
                    {isEditing ? "Edit again" : requestMode ? "Submit another request" : "Create another"}
                  </Button>,
                  !requestMode && submittedId ? (
                    <Link key="view" href={`/site-detail/${encodeURIComponent(submittedId)}`}>
                      <Button onClick={onViewSite}>View site</Button>
                    </Link>
                  ) : null,
                ]}
              />
            </div>
          ) : currentStep === 1 ? (
            <>
              <div className="md:col-span-2">
                <SiteDetailPage
                  entityId="preview-site"
                  entity={previewEntity}
                  stats={null}
                  recentNews={[]}
                  currentView="news"
                  currentNewsPage={1}
                  newsList={null}
                  experiences={null}
                  countData={null}
                  ratingRecords={[]}
                  scoreGroup={null}
                  analyticsExperiences={null}
                  trendData={null}
                  keywordNews={null}
                  categories={[]}
                  selectedCategory={null}
                  selectedCategoryItems={[]}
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
                submitLabel={submitActionLabel ?? (requestMode ? "Submit site request" : isEditing ? "Update site" : "Create site")}
              />
            </>
          ) : (
            <>
            <Form.Item
              name="name"
              label="Site name"
              rules={[{ required: true, message: "Site name is required." }]}
            >
              <Input size="large" placeholder="Amazon" />
            </Form.Item>

            <Form.Item name="url" label="Site URL">
              <Input size="large" placeholder="https://www.example.com" />
            </Form.Item>

            <Form.Item name="wiki_query_title" label="Wiki query title">
              <Input size="large" placeholder="Amazon (company)" />
            </Form.Item>

            <Form.Item
              name="no_sales_tax"
              valuePropName="checked"
              extra="Enable for sites that effectively charge no sales tax (for example through a store credit-card program)."
            >
              <Checkbox>No sales tax</Checkbox>
            </Form.Item>

            <div className="md:col-span-2">
              <EntityImageAssociationField
                label="Site image"
                hint="Use either a direct image upload or an external image URL. The first image becomes the site image."
                fileList={mediaFiles}
                onChange={setMediaFiles}
                multiple={false}
                maxCount={1}
                uploadButtonLabel="Upload site image"
                externalUrlPlaceholder="https://cdn.example.com/site.png"
                invalidUrlMessage="Enter a valid site image URL."
              />
            </div>

            <SaveEditorActionsRow
              footerAction={footerAction}
              showNext
              nextDisabled={formDisabled}
              onNext={() => void handleNext()}
            />
            </>
          )}
        </Form>
      </div>
    </section>
  );
}
