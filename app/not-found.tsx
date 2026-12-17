import { AppButtonLink } from "@/components/page/shared/app-button-link";
import { NotFoundPathname } from "@/components/page/shared/not-found-pathname";
import { getAppMessages } from "@/i18n/get-app-messages";
import { getRequestLocale } from "@/i18n/get-request-locale";

export default async function NotFound() {
  const locale = await getRequestLocale();
  const messages = getAppMessages(locale).notFound;

  return (
    <section className="mx-auto max-w-3xl">
      <div className="sm-hero px-6 py-10 sm:px-9 sm:py-12">
        <p className="sm-eyebrow-pill sm-numeral">404</p>
        <h1 className="mt-4 text-3xl font-bold tracking-[-0.025em] text-[var(--sm-text)] sm:text-4xl">
          {messages.title}
        </h1>
        <p className="mt-3 max-w-xl text-base leading-7 text-[var(--sm-text-secondary)]">
          {messages.description}
        </p>
        <NotFoundPathname />
        <div className="mt-6 flex flex-wrap gap-3">
          <AppButtonLink href="/home" type="primary" size="large">
            {messages.homeCta}
          </AppButtonLink>
          <AppButtonLink href="/news-list" size="large">
            {messages.browseCta}
          </AppButtonLink>
        </div>
      </div>
    </section>
  );
}
