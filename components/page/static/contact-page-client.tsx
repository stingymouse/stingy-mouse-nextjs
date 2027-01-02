"use client";

import { AppButtonLink } from "@/components/page/shared/app-button-link";
import { PageIntro } from "@/components/page/shared/page-intro";
import { useLocale } from "@/components/providers/locale-provider";
import { getAppMessages } from "@/i18n/get-app-messages";

export function ContactPageClient() {
  const { locale } = useLocale();
  const appMessages = getAppMessages(locale);
  const messages = appMessages.staticPages.contact;

  return (
    <section className="space-y-6">
      <PageIntro
        eyebrow={messages.eyebrow}
        title={messages.title}
        description={messages.description}
        aside={
          <div className="flex flex-wrap items-center gap-2">
            <AppButtonLink href="/request" type="primary" size="large">
              {appMessages.request.title}
            </AppButtonLink>
            <AppButtonLink href="/faq" size="large">
              {appMessages.staticPages.faq.eyebrow}
            </AppButtonLink>
          </div>
        }
      />

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]">
        <div className="sm-card p-6 sm:p-7">
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[var(--sm-link)]">
            {messages.channelsEyebrow}
          </p>
          <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-[var(--sm-text)]">
            {messages.channelsTitle}
          </h2>
          <div className="mt-6 grid gap-4 md:grid-cols-2">
            {messages.channels.map((channel) => (
              <div
                key={channel.title}
                className="flex flex-col justify-between rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] px-5 py-4"
              >
                <div>
                  <h3 className="text-base font-bold text-[var(--sm-text)]">{channel.title}</h3>
                  <p className="mt-2 text-sm leading-6 text-[var(--sm-text-secondary)]">{channel.body}</p>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-[var(--sm-border-subtle)] pt-5">
            <AppButtonLink href="/request" type="primary">
              {appMessages.request.title}
            </AppButtonLink>
            <AppButtonLink href="/faq">
              {appMessages.staticPages.faq.title}
            </AppButtonLink>
          </div>
        </div>

        <div className="sm-card p-6 sm:p-7">
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[var(--sm-link)]">
            {messages.expectationsEyebrow}
          </p>
          <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-[var(--sm-text)]">
            {messages.expectationsTitle}
          </h2>
          <ul className="mt-6 space-y-3 text-sm leading-6 text-[var(--sm-text-secondary)]">
            {messages.expectations.map((entry, index) => (
              <li
                key={entry}
                className="flex items-start gap-3 rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] px-4 py-3.5"
              >
                <span className="sm-numeral mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--sm-surface-tint)] text-[11px] font-bold text-[var(--sm-link)]">
                  {index + 1}
                </span>
                <span>{entry}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
