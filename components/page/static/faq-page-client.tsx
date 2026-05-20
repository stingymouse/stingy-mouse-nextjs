"use client";

import { useLocale } from "@/components/providers/locale-provider";
import { PageIntro } from "@/components/page/shared/page-intro";
import { getAppMessages } from "@/i18n/get-app-messages";

export function FaqPageClient() {
  const { locale } = useLocale();
  const messages = getAppMessages(locale).staticPages.faq;

  return (
    <section className="space-y-8">
      <PageIntro
        eyebrow={messages.eyebrow}
        title={messages.title}
        description={messages.description}
      />

      <div className="grid gap-4">
        {messages.entries.map((entry, index) => (
          <article
            key={entry.question}
            className="rounded-[1.6rem] border border-[#d9eeee] bg-white p-6 shadow-[0_18px_45px_rgba(15,23,42,0.06)]"
          >
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#007c83]">
              {String(index + 1).padStart(2, "0")}
            </p>
            <h2 className="mt-3 text-xl font-semibold text-slate-900">{entry.question}</h2>
            <p className="mt-3 max-w-4xl text-sm leading-7 text-slate-600">{entry.answer}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
