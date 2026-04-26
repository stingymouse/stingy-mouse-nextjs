import { AppButtonLink } from "@/components/page/shared/app-button-link";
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
          <AppButtonLink
            href="/home"
            type="primary"
            size="large"
            className="!rounded-full !border-[#00b3b3] !bg-[#00b3b3] !px-5 !text-sm !font-semibold !text-white !shadow-none hover:!border-[#00989b] hover:!bg-[#00989b]"
          >
            {messages.homeCta}
          </AppButtonLink>
          <AppButtonLink
            href="/news-list"
            size="large"
            className="!rounded-full !border-slate-200 !px-5 !text-sm !font-semibold !text-slate-700 !shadow-none hover:!border-[#9adede] hover:!text-slate-900"
          >
            {messages.browseCta}
          </AppButtonLink>
        </div>
      </div>
    </section>
  );
}
