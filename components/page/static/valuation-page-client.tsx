"use client";

import { useLocale } from "@/components/providers/locale-provider";
import { PageIntro } from "@/components/page/shared/page-intro";
import { StaticCtaBanner } from "@/components/page/static/static-cta-banner";
import { getAppMessages } from "@/i18n/get-app-messages";

export function ValuationPageClient() {
  const { locale } = useLocale();
  const messages = getAppMessages(locale).valuationOverview;

  return (
    <section className="space-y-6">
      <PageIntro
        eyebrow={messages.eyebrow}
        title={messages.title}
        description={messages.description}
      />

      <div className="grid gap-6 xl:grid-cols-2">
        <div className="sm-card p-6 sm:p-7">
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[var(--sm-link)]">
            {messages.frameworkEyebrow}
          </p>
          <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-[var(--sm-text)]">
            {messages.frameworkTitle}
          </h2>
          <div className="mt-6 space-y-3.5">
            {messages.frameworkCards.map((card, index) => (
              <div
                key={card.title}
                className="rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] px-5 py-4"
              >
                <div className="flex items-baseline gap-2.5">
                  <span className="sm-numeral text-xs font-bold text-[var(--sm-link)]">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <h3 className="text-base font-bold text-[var(--sm-text)]">{card.title}</h3>
                </div>
                <p className="mt-2 text-sm leading-6 text-[var(--sm-text-secondary)]">{card.body}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="sm-card p-6 sm:p-7">
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[var(--sm-link)]">
            {messages.inputsEyebrow}
          </p>
          <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-[var(--sm-text)]">
            {messages.inputsTitle}
          </h2>
          <div className="mt-6 grid gap-3.5 sm:grid-cols-2">
            {messages.inputs.map((entry) => (
              <div
                key={entry.title}
                className="rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] px-4 py-4"
              >
                <h3 className="text-base font-bold text-[var(--sm-text)]">{entry.title}</h3>
                <p className="mt-1.5 text-sm leading-6 text-[var(--sm-text-secondary)]">{entry.body}</p>
              </div>
            ))}
          </div>
          <div className="mt-5 rounded-[var(--sm-radius-md)] border border-[var(--sm-border-strong)] bg-[var(--sm-surface-tint)] px-4 py-3.5 text-sm leading-6 text-[var(--sm-text-secondary)]">
            {messages.note}
          </div>
        </div>
      </div>

      <StaticCtaBanner
        eyebrow={messages.nextEyebrow}
        title={messages.nextTitle}
        body={messages.nextBody}
        primaryHref="/search"
        primaryLabel={messages.primaryCta}
        secondaryHref="/analytics"
        secondaryLabel={messages.secondaryCta}
      />
    </section>
  );
}
