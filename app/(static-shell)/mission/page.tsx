import type { Metadata } from "next";
import Image from "next/image";
import { AppButtonLink } from "@/components/page/shared/app-button-link";
import { getAppMessages } from "@/i18n/get-app-messages";
import { getRequestLocale } from "@/i18n/get-request-locale";

export const metadata: Metadata = {
  title: "Our Mission",
  description: "Empowering smarter, more transparent purchase decisions with price intelligence.",
};

export default async function MissionPage() {
  const locale = await getRequestLocale();
  const messages = getAppMessages(locale).mission;

  return (
    <section className="space-y-8">
      <div className="grid gap-6 lg:grid-cols-[1.05fr_0.95fr] lg:items-stretch">
        <div className="sm-hero flex flex-col justify-center px-6 py-8 sm:px-8 sm:py-10">
          <p className="sm-eyebrow-pill w-fit">{messages.eyebrow}</p>
          <h1 className="mt-4 text-3xl font-bold tracking-[-0.025em] text-[var(--sm-text)] sm:text-4xl lg:text-[2.6rem] lg:leading-[1.12]">
            {messages.title}
          </h1>
          <div className="mt-5 space-y-4">
            {messages.intro.map((paragraph) => (
              <p key={paragraph} className="max-w-3xl text-base leading-7 text-[var(--sm-text-secondary)]">
                {paragraph}
              </p>
            ))}
          </div>

          <div className="mt-7 flex flex-wrap gap-2.5">
            <AppButtonLink href="/about-us" type="primary" size="large">
              {messages.primaryCta}
            </AppButtonLink>
            <AppButtonLink href="/watch" size="large">
              {messages.secondaryCta}
            </AppButtonLink>
          </div>
        </div>

        <div className="sm-card flex overflow-hidden p-3">
          <div className="relative min-h-[16rem] w-full overflow-hidden rounded-[var(--sm-radius-md)]">
            <Image
              src="/static-pages/images/mission1.jpg"
              alt={messages.heroAlt}
              width={1400}
              height={900}
              className="h-full w-full object-cover transition dark:brightness-90 dark:contrast-105"
              preload
              fetchPriority="high"
            />
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr] lg:items-stretch">
        <div className="sm-card flex overflow-hidden p-3">
          <div className="relative min-h-[15rem] w-full overflow-hidden rounded-[var(--sm-radius-md)]">
            <Image
              src="/static-pages/images/1.png"
              alt={messages.visionAlt}
              width={1500}
              height={844}
              className="h-full w-full object-cover transition dark:brightness-90 dark:contrast-105"
            />
          </div>
        </div>

        <div className="sm-card flex flex-col justify-center px-6 py-8 sm:px-8">
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[var(--sm-link)]">
            {messages.visionEyebrow}
          </p>
          <h2 className="mt-2 text-2xl font-bold tracking-tight text-[var(--sm-text)] sm:text-3xl">
            {messages.visionTitle}
          </h2>
          <div className="mt-4 space-y-3.5">
            {messages.vision.map((paragraph) => (
              <p key={paragraph} className="text-base leading-7 text-[var(--sm-text-secondary)]">
                {paragraph}
              </p>
            ))}
          </div>
        </div>
      </div>

      <div className="sm-card px-6 py-8 sm:px-8">
        <div className="max-w-3xl">
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[var(--sm-link)]">
            {messages.valueEyebrow}
          </p>
          <h2 className="mt-2 text-2xl font-bold tracking-tight text-[var(--sm-text)] sm:text-3xl">
            {messages.valueTitle}
          </h2>
        </div>

        <div className="mt-6 grid gap-4 lg:grid-cols-3">
          {messages.values.map((value, index) => (
            <div
              key={value.title}
              className="rounded-[var(--sm-radius-lg)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] px-5 py-5 transition hover:border-[var(--sm-border-strong)]"
            >
              <span className="sm-numeral text-xs font-bold text-[var(--sm-link)]">
                {String(index + 1).padStart(2, "0")}
              </span>
              <h3 className="mt-2 text-xl font-bold text-[var(--sm-text)]">
                {value.title}
              </h3>
              <p className="mt-3 text-sm leading-6 text-[var(--sm-text-secondary)]">
                {value.text}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
