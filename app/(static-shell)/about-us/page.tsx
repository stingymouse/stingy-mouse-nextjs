import type { Metadata } from "next";
import Image from "next/image";
import { getAppMessages } from "@/i18n/get-app-messages";
import { getRequestLocale } from "@/i18n/get-request-locale";

export const metadata: Metadata = {
  title: "About Us",
  description: "Learn who we are and how StingyMouse helps shoppers make informed buying decisions.",
};

export default async function AboutUsPage() {
  const locale = await getRequestLocale();
  const messages = getAppMessages(locale).aboutUs;

  return (
    <section className="space-y-8">
      <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr] lg:items-stretch">
        <div className="sm-hero flex flex-col justify-center px-6 py-8 sm:px-8 sm:py-10">
          <p className="sm-eyebrow-pill w-fit">{messages.eyebrow}</p>
          <h1 className="mt-4 max-w-4xl text-3xl font-bold tracking-[-0.025em] text-[var(--sm-text)] sm:text-4xl lg:text-[2.6rem] lg:leading-[1.12]">
            {messages.title}
          </h1>
          <div className="mt-5 space-y-4">
            {messages.intro.map((paragraph) => (
              <p key={paragraph} className="max-w-3xl text-base leading-7 text-[var(--sm-text-secondary)]">
                {paragraph}
              </p>
            ))}
          </div>
        </div>

        <div className="sm-card flex overflow-hidden p-3">
          <div className="relative flex min-h-[16rem] w-full items-center justify-center overflow-hidden rounded-[var(--sm-radius-md)] bg-[var(--sm-surface-tint)]">
            <Image
              src="/static-pages/images/about1.jpg"
              alt={messages.imageAlt}
              width={1200}
              height={700}
              className="h-full w-full object-contain transition dark:brightness-90 dark:contrast-105"
              preload
              fetchPriority="high"
            />
          </div>
        </div>
      </div>

      <div className="sm-card p-6 sm:p-8">
        <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[var(--sm-link)]">
              {messages.statsEyebrow}
            </p>
            <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-[var(--sm-text)] sm:text-3xl">
              {messages.statsTitle}
            </h2>
          </div>
          <p className="max-w-xl text-sm leading-6 text-[var(--sm-text-secondary)]">
            {messages.statsDescription}
          </p>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {messages.stats.map((stat) => (
            <div
              key={stat.label}
              className="rounded-[var(--sm-radius-lg)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] px-5 py-5 transition hover:border-[var(--sm-border-strong)]"
            >
              <p className="sm-numeral text-3xl font-bold tracking-tight text-[var(--sm-link)] sm:text-4xl">
                {stat.value}
              </p>
              <p className="mt-2 text-xs font-semibold uppercase tracking-[0.14em] text-[var(--sm-text-muted)]">
                {stat.label}
              </p>
            </div>
          ))}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr] lg:items-stretch">
        <div className="sm-card flex overflow-hidden p-3">
          <div className="relative min-h-[16rem] w-full overflow-hidden rounded-[var(--sm-radius-md)]">
            <Image
              src="/static-pages/images/about2.jpg"
              alt={messages.cultureAlt}
              width={1200}
              height={900}
              className="h-full w-full object-cover transition dark:brightness-90 dark:contrast-105"
            />
          </div>
        </div>

        <div className="flex flex-col gap-4">
          <div className="sm-card px-6 py-6">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[var(--sm-link)]">
              {messages.valuesEyebrow}
            </p>
            <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-[var(--sm-text)] sm:text-3xl">
              {messages.valuesTitle}
            </h2>
            <p className="mt-3 text-sm leading-7 text-[var(--sm-text-secondary)]">
              {messages.valuesDescription}
            </p>
          </div>

          <div className="grid flex-1 gap-4 md:grid-cols-2">
            {messages.values.map((value) => (
              <div
                key={value.title}
                className="sm-card px-5 py-5 transition hover:border-[var(--sm-border-strong)]"
              >
                <h3 className="text-lg font-bold text-[var(--sm-text)]">
                  {value.title}
                </h3>
                <p className="mt-2 text-sm leading-6 text-[var(--sm-text-secondary)]">
                  {value.text}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
