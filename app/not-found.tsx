import Link from "next/link";

import { getAppMessages } from "@/i18n/get-app-messages";
import { getRequestLocale } from "@/i18n/get-request-locale";

export default async function NotFound() {
  const locale = await getRequestLocale();
  const messages = getAppMessages(locale).notFound;

  return (
    <section className="space-y-8">
      <div className="rounded-[2rem] border border-[#d9eeee] bg-[linear-gradient(135deg,#ffffff,#f4fbfb)] px-6 py-10 shadow-[0_20px_50px_rgba(15,23,42,0.07)] sm:px-8">
        <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[#007c83]">
          404
        </p>
        <h1 className="mt-3 text-4xl font-semibold tracking-tight text-slate-900">
          {messages.title}
        </h1>
        <p className="mt-4 max-w-2xl text-base leading-7 text-slate-600">
          {messages.description}
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href="/home"
            className="rounded-full bg-[#00b3b3] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#00989b]"
          >
            {messages.homeCta}
          </Link>
          <Link
            href="/news-list"
            className="rounded-full border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-700 transition hover:border-[#9adede] hover:text-slate-900"
          >
            {messages.browseCta}
          </Link>
        </div>
      </div>
    </section>
  );
}
