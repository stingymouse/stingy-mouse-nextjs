"use client";

import Link from "next/link";
import { App as AntdApp, Button, Form, Input, Result, Spin, type UploadFile } from "antd";
import React from "react";

import { EntityImageAssociationField } from "@/components/page/shared/entity-image-association-field";
import { useAuth } from "@/components/providers/auth-provider";
import { PageIntro } from "@/components/page/shared/page-intro";
import { fetchBackendWithAuth, unwrapBackendData } from "@/lib/auth-backend-client";
import {
  toRemoteUploadFile,
  uploadManagedImages,
} from "@/lib/entity-image-files";
import { asRecord, canModerateEntities, readString } from "@/lib/entity-management";

type BrandSavePageClientProps = {
  initialId?: string | null;
  showIntro?: boolean;
  onSubmitted?: (brandId: string) => void;
  footerAction?: React.ReactNode;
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

export function BrandSavePageClient({
  initialId = null,
  showIntro = true,
  onSubmitted,
  footerAction,
}: BrandSavePageClientProps) {
  const auth = useAuth();
  const { message } = AntdApp.useApp();
  const [form] = Form.useForm<BrandFormValues>();
  const [loading, setLoading] = React.useState(Boolean(initialId));
  const [submitting, setSubmitting] = React.useState(false);
  const [submittedId, setSubmittedId] = React.useState<string | null>(null);
  const [mediaFiles, setMediaFiles] = React.useState<UploadFile[]>([]);
  const isEditing = Boolean(initialId);
  const canManage = canModerateEntities(auth.profile);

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

  const handleSubmit = React.useCallback(async () => {
    const values = await form.validateFields();
    setSubmitting(true);

    try {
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

      if (values.pkey) {
        payload.pkey = values.pkey;
    }

      const response = await fetchBackendWithAuth("/brand", {
        method: values.pkey ? "PUT" : "POST",
        body: JSON.stringify(payload),
      });

      const nextId = values.pkey ?? extractSubmittedId(response);
      setSubmittedId(nextId ?? null);
      if (nextId && onSubmitted) {
        onSubmitted(nextId);
      }
      message.success(values.pkey ? "Brand updated." : "Brand created.");
    } catch (error) {
      console.error(error);
      message.error("We couldn't save that brand.");
    } finally {
      setSubmitting(false);
    }
  }, [form, mediaFiles, message, onSubmitted]);

  const resetForAnother = React.useCallback(() => {
    setSubmittedId(null);
    setMediaFiles([]);
    form.resetFields();
  }, [form]);

  const formDisabled = !canManage || auth.loading || submitting;

  return (
    <section className="space-y-6">
      {showIntro ? (
        <PageIntro
          eyebrow="Brand Editor"
          title={isEditing ? "Update brand" : "Create brand"}
          description="Moderator and admin accounts can maintain brand records here."
        />
      ) : null}

      <div className="rounded-[1.5rem] border border-[#d9eeee] bg-white p-6 shadow-[0_20px_50px_rgba(15,23,42,0.07)]">
        {!auth.profile && !auth.loading ? (
          <div className="mb-6 rounded-[1.25rem] border border-dashed border-[#b8dddd] bg-[#f6fbfb] p-5 text-sm leading-7 text-slate-600">
            Sign in with a moderator or admin account to manage brands.
            {" "}
            <Link href="/login" className="font-medium text-[#007c83] underline">
              Open login
            </Link>
          </div>
        ) : null}

        {auth.profile && !auth.loading && !canManage ? (
          <div className="mb-6 rounded-[1.25rem] border border-dashed border-[#b8dddd] bg-[#f6fbfb] p-5 text-sm leading-7 text-slate-600">
            Your current role cannot create or update brands.
          </div>
        ) : null}

        <Form form={form} layout="vertical" disabled={formDisabled} className="grid gap-4 md:grid-cols-2">
          {loading ? (
            <div className="md:col-span-2 flex min-h-[220px] items-center justify-center">
              <Spin size="large" />
            </div>
          ) : submittedId && !isEditing ? (
            <div className="md:col-span-2">
              <Result
                status="success"
                title="Brand saved"
                subTitle="The brand record has been submitted."
                extra={[
                  <Button key="again" type="primary" onClick={() => resetForAnother()}>
                    Create another
                  </Button>,
                  <Link key="view" href={`/brand-detail/${encodeURIComponent(submittedId)}`}>
                    <Button>View brand</Button>
                  </Link>,
                ]}
              />
            </div>
          ) : (
            <>
            <Form.Item
              name="name"
              label="Brand name"
              className="md:col-span-2"
              rules={[{ required: true, message: "Brand name is required." }]}
            >
              <Input size="large" placeholder="Razer" />
            </Form.Item>

            <Form.Item name="url" label="Official URL">
              <Input size="large" placeholder="https://www.example.com" />
            </Form.Item>
            <div className="md:col-span-2">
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
            </div>

            <Form.Item name="wiki_query_title" label="Wiki query title">
              <Input size="large" placeholder="Razer" />
            </Form.Item>

            <Form.Item name="crunchbase_query_title" label="Crunchbase query title">
              <Input size="large" placeholder="Razer Inc." />
            </Form.Item>

            <div className="md:col-span-2 flex flex-wrap gap-3 pt-2">
              <Button type="primary" size="large" loading={submitting} onClick={() => void handleSubmit()}>
                {isEditing ? "Update brand" : "Create brand"}
              </Button>
              {submittedId ? (
                <Link href={`/brand-detail/${encodeURIComponent(submittedId)}`}>
                  <Button size="large">View brand</Button>
                </Link>
              ) : null}
              {footerAction ? <div className="ml-auto">{footerAction}</div> : null}
            </div>
            </>
          )}
        </Form>
      </div>
    </section>
  );
}
