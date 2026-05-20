"use client";

import { useLocale } from "@/components/providers/locale-provider";
import { PageIntro } from "@/components/page/shared/page-intro";
import { getAppMessages } from "@/i18n/get-app-messages";

export function ContactPageClient() {
  const { locale } = useLocale();
  const messages = getAppMessages(locale).staticPages.contact;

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
            {messages.channelsEyebrow}
          </p>
          <h2 className="mt-3 text-2xl font-semibold text-slate-900">
            {messages.channelsTitle}
          </h2>
          <div className="mt-6 grid gap-4 md:grid-cols-2">
            {messages.channels.map((channel) => (
              <div
                key={channel.title}
                className="rounded-[1.25rem] border border-slate-100 bg-[linear-gradient(180deg,#ffffff,#fbffff)] px-5 py-4"
              >
                <h3 className="text-lg font-semibold text-slate-900">{channel.title}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-600">{channel.body}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-[1.75rem] border border-[#d9eeee] bg-[linear-gradient(135deg,#effbfb,#ffffff)] p-6 shadow-[0_20px_50px_rgba(15,23,42,0.07)]">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#007c83]">
            {messages.expectationsEyebrow}
          </p>
          <h2 className="mt-3 text-2xl font-semibold text-slate-900">
            {messages.expectationsTitle}
          </h2>
          <ul className="mt-6 space-y-3 text-sm leading-7 text-slate-600">
            {messages.expectations.map((entry) => (
              <li
                key={entry}
                className="rounded-[1.15rem] border border-white/70 bg-white/80 px-5 py-4"
              >
                {entry}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
