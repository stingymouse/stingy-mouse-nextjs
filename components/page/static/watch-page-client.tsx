"use client";

import Link from "next/link";

import { useLocale } from "@/components/providers/locale-provider";
import { PageIntro } from "@/components/page/shared/page-intro";
import { getAppMessages } from "@/i18n/get-app-messages";

export function WatchPageClient() {
  const { locale } = useLocale();
  const messages = getAppMessages(locale).watchLanding;

  return (
    <section className="space-y-8">
      <PageIntro
        eyebrow={messages.eyebrow}
        title={messages.title}
        description={messages.description}
      />

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]">
        <div className="rounded-[1.75rem] border border-[#d9eeee] bg-white p-6 shadow-[0_20px_50px_rgba(15,23,42,0.07)]">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#007c83]">
            {messages.howItWorksEyebrow}
          </p>
          <h2 className="mt-3 text-2xl font-semibold text-slate-900">
            {messages.howItWorksTitle}
          </h2>
          <div className="mt-6 grid gap-4 md:grid-cols-3">
            {messages.steps.map((step, index) => (
              <div
                key={step.title}
                className="rounded-[1.35rem] border border-slate-100 bg-[linear-gradient(180deg,#ffffff,#fbffff)] p-5"
              >
                <p className="text-sm font-semibold text-[#007c83]">
                  {String(index + 1).padStart(2, "0")}
                </p>
                <h3 className="mt-3 text-lg font-semibold text-slate-900">
                  {step.title}
                </h3>
                <p className="mt-2 text-sm leading-6 text-slate-600">
                  {step.body}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-[1.75rem] border border-[#d9eeee] bg-[linear-gradient(135deg,#effbfb,#ffffff)] p-6 shadow-[0_20px_50px_rgba(15,23,42,0.07)]">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#007c83]">
            {messages.coverageEyebrow}
          </p>
          <h2 className="mt-3 text-2xl font-semibold text-slate-900">
            {messages.coverageTitle}
          </h2>
          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            {messages.coverage.map((entry) => (
              <div
                key={entry.title}
                className="rounded-[1.25rem] border border-white/70 bg-white/80 px-5 py-4"
              >
                <h3 className="text-base font-semibold text-slate-900">{entry.title}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-600">{entry.body}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="rounded-[1.75rem] border border-[#0f3f47] bg-[#0f3f47] px-6 py-7 text-white shadow-[0_24px_60px_rgba(15,23,42,0.18)] sm:px-8">
        <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#9ee8ea]">
          {messages.ctaEyebrow}
        </p>
        <h2 className="mt-3 text-3xl font-semibold tracking-tight">
          {messages.ctaTitle}
        </h2>
        <p className="mt-4 max-w-2xl text-sm leading-7 text-slate-200">
          {messages.ctaBody}
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href="/settings/news"
            className="rounded-[var(--sm-radius-md)] border border-[#87dfe1] bg-[#87dfe1] px-5 py-3 text-sm font-semibold text-[#08343a] transition hover:bg-[#9ee8ea]"
          >
            {messages.primaryCta}
          </Link>
          <Link
            href="/item-list"
            className="rounded-[var(--sm-radius-md)] border border-white/20 px-5 py-3 text-sm font-semibold text-white transition hover:border-white/40 hover:bg-white/5"
          >
            {messages.secondaryCta}
          </Link>
        </div>
      </div>
    </section>
  );
}
