import Image from "next/image";
import Link from "next/link";
import { getAppMessages } from "@/i18n/get-app-messages";
import { getRequestLocale } from "@/i18n/get-request-locale";

export default async function MissionPage() {
  const locale = await getRequestLocale();
  const messages = getAppMessages(locale).mission;

  return (
    <section className="space-y-10">
      <div className="grid gap-8 lg:grid-cols-[1.05fr_0.95fr] lg:items-stretch">
        <div className="border border-[#d7ebed] bg-[linear-gradient(135deg,#ffffff,#f4fbfb)] px-6 py-8 shadow-[0_24px_60px_rgba(15,23,42,0.06)] sm:px-8 sm:py-10">
          <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[#007c83]">
            {messages.eyebrow}
          </p>
          <h1 className="mt-4 text-4xl font-semibold tracking-tight text-slate-900 sm:text-5xl">
            {messages.title}
          </h1>
          {messages.intro.map((paragraph) => (
            <p key={paragraph} className="mt-5 max-w-3xl text-base leading-8 text-slate-600">
              {paragraph}
            </p>
          ))}

          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/about-us"
              className="border border-[#00b3b3] bg-[#00b3b3] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#00989b]"
            >
              {messages.primaryCta}
            </Link>
            <Link
              href="/watch"
              className="border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-700 transition hover:border-[#9adede] hover:text-slate-900"
            >
              {messages.secondaryCta}
            </Link>
          </div>
        </div>

        <div className="border border-[#d7ebed] bg-white p-4 shadow-[0_24px_60px_rgba(15,23,42,0.06)]">
          <Image
            src="/static-pages/images/mission1.jpg"
            alt={messages.heroAlt}
            width={1400}
            height={900}
            className="h-full w-full object-cover"
            priority
          />
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
        <div className="border border-[#d7ebed] bg-white p-4 shadow-[0_20px_50px_rgba(15,23,42,0.05)]">
          <Image
            src="/static-pages/images/1.png"
            alt={messages.visionAlt}
            width={1500}
            height={844}
            className="h-full w-full object-cover"
          />
        </div>

        <div className="border border-[#d7ebed] bg-[#eef7f8] px-6 py-8 shadow-[0_20px_50px_rgba(15,23,42,0.05)] sm:px-8">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">
            {messages.visionEyebrow}
          </p>
          <h2 className="mt-3 text-3xl font-semibold text-slate-900">
            {messages.visionTitle}
          </h2>
          {messages.vision.map((paragraph) => (
            <p key={paragraph} className="mt-4 text-base leading-8 text-slate-600">
              {paragraph}
            </p>
          ))}
        </div>
      </div>

      <div className="border border-[#d7ebed] bg-white px-6 py-8 shadow-[0_20px_50px_rgba(15,23,42,0.05)] sm:px-8">
        <div className="max-w-3xl">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#007c83]">
            {messages.valueEyebrow}
          </p>
          <h2 className="mt-3 text-3xl font-semibold text-slate-900">
            {messages.valueTitle}
          </h2>
        </div>

        <div className="mt-8 grid gap-4 lg:grid-cols-3">
          {messages.values.map((value) => (
            <div
              key={value.title}
              className="border border-[#d8ebed] bg-[linear-gradient(180deg,#ffffff,#fbffff)] px-5 py-5 shadow-[0_14px_34px_rgba(15,23,42,0.04)]"
            >
              <h3 className="text-2xl font-semibold text-slate-900">
                {value.title}
              </h3>
              <p className="mt-4 text-sm leading-7 text-slate-600">
                {value.text}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
