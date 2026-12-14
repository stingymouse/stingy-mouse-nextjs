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
      <div className="sm-card overflow-hidden">
        <div className="sm-hero rounded-none border-0 border-b border-[var(--sm-border)] px-6 py-7 sm:px-8">
          <div className="flex items-center gap-3.5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-[var(--sm-border-strong)] bg-[var(--sm-surface-tint)] text-[var(--sm-link)]">
              <MailOutlined className="text-xl" />
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[var(--sm-link)]">
                {messages.eyebrow}
              </p>
              <h1 className="mt-1 text-2xl font-bold tracking-tight text-[var(--sm-text)] sm:text-3xl">
                {messages.title}
              </h1>
            </div>
          </div>
        </div>

        <div className="space-y-6 px-6 py-7 sm:px-8">
          <p className="max-w-2xl text-sm leading-7 text-[var(--sm-text-secondary)]">
            {messages.description}
          </p>

          <div className="rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] p-5">
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--sm-text-muted)]">
              {messages.sentLabel}
            </p>
            <p className="mt-1.5 break-all text-base font-semibold text-[var(--sm-text)]">
              {email || messages.genericInbox}
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            {steps.map((step, index) => (
              <div
                key={step}
                className="rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] p-5"
              >
                <span className="sm-numeral inline-flex h-7 w-7 items-center justify-center rounded-[var(--sm-radius-sm)] bg-[var(--sm-surface-tint)] text-xs font-bold text-[var(--sm-link)]">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <p className="mt-3 text-sm leading-6 text-[var(--sm-text-secondary)]">{step}</p>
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
