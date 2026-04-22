import Image from "next/image";
import Link from "next/link";
import { getAppMessages } from "@/i18n/get-app-messages";
import { getRequestLocale } from "@/i18n/get-request-locale";

export default async function AboutUsPage() {
  const locale = await getRequestLocale();
  const messages = getAppMessages(locale).aboutUs;

  return (
    <section className="space-y-10">
      <div className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr] lg:items-end">
        <div className="border border-[#d8ebed] bg-[linear-gradient(135deg,#ffffff,#f4fbfb)] px-6 py-8 shadow-[0_24px_60px_rgba(15,23,42,0.06)] sm:px-8 sm:py-10">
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

        <div className="border border-[#d8ebed] bg-white p-4 shadow-[0_24px_60px_rgba(15,23,42,0.06)]">
          <Image
            src="/static-pages/images/about1.jpg"
            alt={messages.imageAlt}
            width={1200}
            height={700}
            className="h-full w-full object-cover"
            priority
          />
        </div>
      </div>

      <div className="border border-[#d8ebed] bg-[#eef7f8] px-6 py-8 shadow-[0_18px_50px_rgba(15,23,42,0.05)] sm:px-8">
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
              className="border border-[#d4e7e9] bg-white px-5 py-5"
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
        <div className="border border-[#d8ebed] bg-white p-4 shadow-[0_20px_50px_rgba(15,23,42,0.05)]">
          <Image
            src="/static-pages/images/about2.jpg"
            alt={messages.cultureAlt}
            width={1200}
            height={900}
            className="h-full w-full object-cover"
          />
        </div>

        <div className="space-y-4">
          <div className="border border-[#d8ebed] bg-white px-6 py-7 shadow-[0_20px_50px_rgba(15,23,42,0.05)]">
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
                className="border border-[#d8ebed] bg-[linear-gradient(180deg,#ffffff,#fbffff)] px-5 py-5 shadow-[0_14px_34px_rgba(15,23,42,0.04)]"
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

      <div className="grid gap-8 border border-[#1f2937] bg-[#111827] px-6 py-8 text-white shadow-[0_24px_60px_rgba(15,23,42,0.16)] lg:grid-cols-[0.7fr_1.3fr] lg:items-center sm:px-8">
        <div className="flex justify-center border border-white/10 bg-white/5 p-4">
          <Image
            src="/static-pages/images/hiring.webp"
            alt={messages.careersAlt}
            width={800}
            height={800}
            className="h-auto w-full max-w-[18rem] object-contain"
          />
        </div>

        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#87dfe1]">
            {messages.careersEyebrow}
          </p>
          <h2 className="mt-3 text-3xl font-semibold tracking-tight">
            {messages.careersTitle}
          </h2>
          <p className="mt-4 max-w-2xl text-base leading-8 text-slate-300">
            {messages.careersDescription}
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href="/career"
              className="border border-[#87dfe1] bg-[#87dfe1] px-5 py-3 text-sm font-semibold text-[#08343a] transition hover:bg-[#9ee8ea]"
            >
              {messages.careersPrimary}
            </Link>
            <a
              href="https://www.linkedin.com"
              target="_blank"
              rel="noreferrer"
              className="border border-white/20 px-5 py-3 text-sm font-semibold text-white transition hover:border-white/40 hover:bg-white/5"
            >
              {messages.careersSecondary}
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
