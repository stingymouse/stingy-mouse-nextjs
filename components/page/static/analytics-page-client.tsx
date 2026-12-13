"use client";

import Link from "next/link";

import { useLocale } from "@/components/providers/locale-provider";
import { PageIntro } from "@/components/page/shared/page-intro";
import { getAppMessages } from "@/i18n/get-app-messages";

export function AnalyticsPageClient() {
  const { locale } = useLocale();
  const messages = getAppMessages(locale).analyticsOverview;

  return (
    <section className="space-y-8">
      <PageIntro
        eyebrow={messages.eyebrow}
        title={messages.title}
        description={messages.description}
      />

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="rounded-[1.75rem] border border-[#d9eeee] bg-white p-6 shadow-[0_20px_50px_rgba(15,23,42,0.07)]">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#007c83]">
            {messages.brandEyebrow}
          </p>
          <h2 className="mt-3 text-2xl font-semibold text-slate-900">
            {messages.brandTitle}
          </h2>
          <div className="mt-6 grid gap-4">
            {messages.brandCards.map((card) => (
              <div
                key={card.title}
                className="rounded-[1.25rem] border border-slate-100 bg-[linear-gradient(180deg,#ffffff,#fbffff)] px-5 py-4"
              >
                <h3 className="text-lg font-semibold text-slate-900">{card.title}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-600">{card.body}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-[1.75rem] border border-[#d9eeee] bg-[linear-gradient(135deg,#effbfb,#ffffff)] p-6 shadow-[0_20px_50px_rgba(15,23,42,0.07)]">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#007c83]">
            {messages.siteEyebrow}
          </p>
          <h2 className="mt-3 text-2xl font-semibold text-slate-900">
            {messages.siteTitle}
          </h2>
          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            {messages.siteCards.map((card) => (
              <div
                key={card.title}
                className="rounded-[1.2rem] border border-white/70 bg-white/80 px-5 py-4"
              >
                <h3 className="text-base font-semibold text-slate-900">{card.title}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-600">{card.body}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="rounded-[1.75rem] border border-[#0f172a] bg-[linear-gradient(135deg,#0f172a,#163047)] px-6 py-7 text-white shadow-[0_24px_60px_rgba(15,23,42,0.2)] sm:px-8">
        <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#8be3df]">
          {messages.nextEyebrow}
        </p>
        <h2 className="mt-3 text-3xl font-semibold tracking-tight">{messages.nextTitle}</h2>
        <p className="mt-4 max-w-3xl text-sm leading-7 text-slate-200">
          {messages.nextBody}
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href="/brand-list"
            className="rounded-[var(--sm-radius-md)] border border-[#8be3df] bg-[#8be3df] px-5 py-3 text-sm font-semibold text-[#072a34] transition hover:bg-[#9debea]"
          >
            {messages.primaryCta}
          </Link>
          <Link
            href="/site-list"
            className="rounded-[var(--sm-radius-md)] border border-white/20 px-5 py-3 text-sm font-semibold text-white transition hover:border-white/40 hover:bg-white/5"
          >
            {messages.secondaryCta}
          </Link>
        </div>
      </div>
    </section>
  );
}
