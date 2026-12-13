import Image from "next/image";
import { getAppMessages } from "@/i18n/get-app-messages";
import { getRequestLocale } from "@/i18n/get-request-locale";

export default async function AboutUsPage() {
  const locale = await getRequestLocale();
  const messages = getAppMessages(locale).aboutUs;

  return (
    <section className="space-y-10">
      <div className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr] lg:items-end">
        <div className="sm-hero px-6 py-8 sm:px-8 sm:py-10">
          <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[#007c83]">
            {messages.eyebrow}
          </p>
          <h1 className="mt-4 max-w-4xl text-4xl font-semibold tracking-tight text-slate-900 sm:text-5xl">
            {messages.title}
          </h1>
          {messages.intro.map((paragraph) => (
            <p key={paragraph} className="mt-5 max-w-3xl text-base leading-8 text-slate-600">
              {paragraph}
            </p>
          ))}
        </div>

        <div className="sm-card overflow-hidden p-4">
          <Image
            src="/static-pages/images/about1.jpg"
            alt={messages.imageAlt}
            width={1200}
            height={700}
            className="h-full w-full rounded-[var(--sm-radius-sm)] object-cover"
            priority
          />
        </div>
      </div>

      <div className="sm-card-subtle px-6 py-8 sm:px-8">
        <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">
              {messages.statsEyebrow}
            </p>
            <h2 className="mt-2 text-3xl font-semibold text-slate-900">
              {messages.statsTitle}
            </h2>
          </div>
          <p className="max-w-2xl text-sm leading-7 text-slate-600">
            {messages.statsDescription}
          </p>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {messages.stats.map((stat) => (
            <div
              key={stat.label}
              className="sm-card px-5 py-5"
            >
              <p className="text-4xl font-semibold tracking-tight text-[#0f3f47]">
                {stat.value}
              </p>
              <p className="mt-2 text-sm uppercase tracking-[0.12em] text-slate-500">
                {stat.label}
              </p>
            </div>
          ))}
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-[0.9fr_1.1fr] lg:items-start">
        <div className="sm-card overflow-hidden p-4">
          <Image
            src="/static-pages/images/about2.jpg"
            alt={messages.cultureAlt}
            width={1200}
            height={900}
            className="h-full w-full rounded-[var(--sm-radius-sm)] object-cover"
          />
        </div>

        <div className="space-y-4">
          <div className="sm-card px-6 py-7">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#007c83]">
              {messages.valuesEyebrow}
            </p>
            <h2 className="mt-3 text-3xl font-semibold text-slate-900">
              {messages.valuesTitle}
            </h2>
            <p className="mt-4 text-base leading-8 text-slate-600">
              {messages.valuesDescription}
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {messages.values.map((value) => (
              <div
                key={value.title}
                className="sm-card px-5 py-5"
              >
                <h3 className="text-xl font-semibold text-slate-900">
                  {value.title}
                </h3>
                <p className="mt-3 text-sm leading-7 text-slate-600">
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
