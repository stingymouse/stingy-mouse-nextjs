"use client";

import { useLocale } from "@/components/providers/locale-provider";
import { PageIntro } from "@/components/page/shared/page-intro";
import { StaticCtaBanner } from "@/components/page/static/static-cta-banner";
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
          <div className="mt-6 grid gap-4">
            {messages.steps.map((step, index) => (
              <div
                key={step.title}
                className="flex items-start gap-4 rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] p-4 sm:p-5"
              >
                <span className="sm-numeral mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-[var(--sm-radius-sm)] bg-[var(--sm-surface-tint)] text-xs font-bold text-[var(--sm-link)]">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <div className="min-w-0 flex-1">
                  <h3 className="m-0 text-base font-bold text-[var(--sm-text)]">
                    {step.title}
                  </h3>
                  <p className="mt-1.5 mb-0 text-sm leading-6 text-[var(--sm-text-secondary)]">
                    {step.body}
                  </p>
                </div>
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

      <StaticCtaBanner
        eyebrow={messages.ctaEyebrow}
        title={messages.ctaTitle}
        body={messages.ctaBody}
        primaryHref="/watchlist"
        primaryLabel={messages.primaryCta}
        secondaryHref="/item-list"
        secondaryLabel={messages.secondaryCta}
      />
    </section>
  );
}
