"use client";

import { useLocale } from "@/components/providers/locale-provider";
import { PageIntro } from "@/components/page/shared/page-intro";
import { getAppMessages } from "@/i18n/get-app-messages";

export function FaqPageClient() {
  const { locale } = useLocale();
  const messages = getAppMessages(locale).staticPages.faq;

  return (
    <section className="space-y-6">
      <PageIntro
        eyebrow={messages.eyebrow}
        title={messages.title}
        description={messages.description}
      />

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {messages.entries.map((entry, index) => (
          <article
            key={entry.question}
            className="sm-card p-6 transition hover:border-[var(--sm-border-strong)]"
          >
            <span className="sm-numeral inline-flex h-7 w-7 items-center justify-center rounded-[var(--sm-radius-sm)] bg-[var(--sm-surface-tint)] text-xs font-bold text-[var(--sm-link)]">
              {String(index + 1).padStart(2, "0")}
            </span>
            <h2 className="mt-3 text-lg font-bold leading-snug text-[var(--sm-text)]">
              {entry.question}
            </h2>
            <p className="mt-2.5 text-sm leading-7 text-[var(--sm-text-secondary)]">
              {entry.answer}
            </p>
          </article>
        ))}
      </div>
    </section>
  );
}
