"use client";

import { Suspense } from "react";
import { MailOutlined } from "@ant-design/icons";
import { Button } from "antd";
import { useRouter, useSearchParams } from "next/navigation";
import { useLocale } from "@/components/providers/locale-provider";
import { getCommonMessages } from "@/i18n/get-common-messages";

function VerifyEmailNoticePageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { locale } = useLocale();
  const messages = getCommonMessages(locale).auth.verifyNotice;
  const email = searchParams?.get("email")?.trim() ?? "";

  const steps = [messages.stepOpen, messages.stepClick, messages.stepReturn];

  return (
    <div className="mx-auto max-w-4xl">
      <div className="overflow-hidden rounded-[2rem] border border-[#d9eeee] bg-white shadow-[0_20px_50px_rgba(15,23,42,0.07)]">
        <div className="border-b border-[#e4f2f2] bg-[linear-gradient(135deg,#effbfb,#ffffff)] px-8 py-7">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#e6fbfb] text-[#007c83]">
              <MailOutlined className="text-xl" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#007c83]">
                {messages.eyebrow}
              </p>
              <h1 className="mt-2 text-3xl font-semibold text-slate-900">
                {messages.title}
              </h1>
            </div>
          </div>
        </div>

        <div className="space-y-6 px-8 py-8">
          <p className="max-w-2xl text-sm leading-7 text-slate-600">
            {messages.description}
          </p>

          <div className="rounded-[1.5rem] border border-[#d9eeee] bg-[#f6fdfd] p-5">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">
              {messages.sentLabel}
            </p>
            <p className="mt-2 break-all text-base font-semibold text-slate-900">
              {email || messages.genericInbox}
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            {steps.map((step, index) => (
              <div
                key={step}
                className="rounded-[1.5rem] border border-[#d9eeee] bg-white p-5 shadow-[0_12px_30px_rgba(15,23,42,0.05)]"
              >
                <p className="text-sm font-semibold text-[#007c83]">
                  {String(index + 1).padStart(2, "0")}
                </p>
                <p className="mt-3 text-sm leading-6 text-slate-700">{step}</p>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap gap-3">
            <Button type="primary" size="large" onClick={() => router.push("/login")}>
              {messages.cta}
            </Button>
            <Button size="large" onClick={() => router.refresh()}>
              {messages.secondaryCta}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function VerifyEmailNoticePage() {
  return (
    <Suspense fallback={null}>
      <VerifyEmailNoticePageContent />
    </Suspense>
  );
}
