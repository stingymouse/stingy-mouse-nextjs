"use client";

import { useLocale } from "@/components/providers/locale-provider";
import { PageIntro } from "@/components/page/shared/page-intro";
import { StaticCtaBanner } from "@/components/page/static/static-cta-banner";
import { getAppMessages } from "@/i18n/get-app-messages";

export function AnalyticsPageClient() {
  const { locale } = useLocale();
  const messages = getAppMessages(locale).analyticsOverview;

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
            {messages.brandEyebrow}
          </p>
          <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-[var(--sm-text)]">
            {messages.brandTitle}
          </h2>
          <div className="mt-6 grid gap-3.5">
            {messages.brandCards.map((card, index) => (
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
            {messages.siteEyebrow}
          </p>
          <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-[var(--sm-text)]">
            {messages.siteTitle}
          </h2>
          <div className="mt-6 grid gap-3.5 sm:grid-cols-2">
            {messages.siteCards.map((card) => (
              <div
                key={card.title}
                className="rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] px-4 py-4"
              >
                <h3 className="text-base font-bold text-[var(--sm-text)]">{card.title}</h3>
                <p className="mt-1.5 text-sm leading-6 text-[var(--sm-text-secondary)]">{card.body}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <StaticCtaBanner
        eyebrow={messages.nextEyebrow}
        title={messages.nextTitle}
        body={messages.nextBody}
        primaryHref="/brand-list"
        primaryLabel={messages.primaryCta}
        secondaryHref="/site-list"
        secondaryLabel={messages.secondaryCta}
      />
    </section>
  );
}
