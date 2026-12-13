"use client";

import Link from "next/link";

import { useLocale } from "@/components/providers/locale-provider";
import { PageIntro } from "@/components/page/shared/page-intro";
import { getAppMessages } from "@/i18n/get-app-messages";

export function WatchPageClient() {
  const { locale } = useLocale();
  const messages = getAppMessages(locale).watchLanding;

  return (
    <section className="space-y-6">
      <PageIntro
        eyebrow={messages.eyebrow}
        title={messages.title}
        description={messages.description}
      />

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]">
        <div className="sm-card p-6 sm:p-7">
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[var(--sm-link)]">
            {messages.howItWorksEyebrow}
          </p>
          <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-[var(--sm-text)]">
            {messages.howItWorksTitle}
          </h2>
          <div className="mt-6 grid gap-4 md:grid-cols-3">
            {messages.steps.map((step, index) => (
              <div
                key={step.title}
                className="rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] p-5"
              >
                <span className="sm-numeral inline-flex h-7 w-7 items-center justify-center rounded-[var(--sm-radius-sm)] bg-[var(--sm-surface-tint)] text-xs font-bold text-[var(--sm-link)]">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <h3 className="mt-3 text-base font-bold text-[var(--sm-text)]">
                  {step.title}
                </h3>
                <p className="mt-2 text-sm leading-6 text-[var(--sm-text-secondary)]">
                  {step.body}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="sm-card p-6 sm:p-7">
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[var(--sm-link)]">
            {messages.coverageEyebrow}
          </p>
          <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-[var(--sm-text)]">
            {messages.coverageTitle}
          </h2>
          <div className="mt-6 grid gap-3.5 sm:grid-cols-2">
            {messages.coverage.map((entry) => (
              <div
                key={entry.title}
                className="rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] px-4 py-4"
              >
                <h3 className="text-base font-bold text-[var(--sm-text)]">{entry.title}</h3>
                <p className="mt-1.5 text-sm leading-6 text-[var(--sm-text-secondary)]">{entry.body}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="sm-cta-banner px-6 py-8 sm:px-9">
        <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#7adcd8]">
          {messages.ctaEyebrow}
        </p>
        <h2 className="mt-2 text-2xl font-bold tracking-tight text-white sm:text-3xl">
          {messages.ctaTitle}
        </h2>
        <p className="mt-3 max-w-2xl text-sm leading-7 text-[#cde7e8]">
          {messages.ctaBody}
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href="/settings/news"
            style={{ color: "#052326" }}
            className="inline-flex h-11 items-center justify-center rounded-[var(--sm-radius-md)] bg-[#5cd9d4] px-5 text-sm font-bold transition hover:bg-[#7ae5e0]"
          >
            {messages.primaryCta}
          </Link>
          <Link
            href="/item-list"
            style={{ color: "#ffffff" }}
            className="inline-flex h-11 items-center justify-center rounded-[var(--sm-radius-md)] border border-white/25 bg-white/8 px-5 text-sm font-semibold transition hover:border-white/40 hover:bg-white/14"
          >
            {messages.secondaryCta}
          </Link>
        </div>
      </div>
    </section>
  );
}
