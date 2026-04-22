import { PageIntro } from "@/components/page/shared/page-intro";
import { getAppMessages } from "@/i18n/get-app-messages";
import type { SupportedLocale } from "@/i18n/locale";
import { LegacyEntity, resolveEntityTitle } from "@/lib/stingy-mouse-api";

type ValuationOverviewPageProps = {
  news: LegacyEntity[];
  inflationSeries: LegacyEntity[];
  locale: SupportedLocale;
};

function formatCurrency(value: unknown, locale: SupportedLocale) {
  if (typeof value !== "number") {
    return null;
  }

  return new Intl.NumberFormat(locale === "zh-Hant" ? "zh-TW" : "en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: value % 1 === 0 ? 0 : 2,
  }).format(value);
}

function readLatestCpiRows(inflationSeries: LegacyEntity[]) {
  return inflationSeries
    .map((entry) => {
      const results =
        entry.data &&
        typeof entry.data === "object" &&
        "Results" in entry.data &&
        entry.data.Results &&
        typeof entry.data.Results === "object" &&
        "series" in entry.data.Results &&
        Array.isArray(entry.data.Results.series)
          ? entry.data.Results.series[0]
          : null;

      const latest =
        results &&
        typeof results === "object" &&
        "data" in results &&
        Array.isArray(results.data) &&
        results.data[0] &&
        typeof results.data[0] === "object"
          ? results.data[0]
          : null;

      return latest && typeof latest.value === "string"
        ? {
            label: typeof entry.name === "string" ? entry.name : "CPI Series",
            value: latest.value,
          }
        : null;
    })
    .filter((entry): entry is { label: string; value: string } => Boolean(entry));
}

export function ValuationOverviewPage({
  news,
  inflationSeries,
  locale,
}: ValuationOverviewPageProps) {
  const messages = getAppMessages(locale).valuationOverview;
  const cpiRows = readLatestCpiRows(inflationSeries).slice(0, 4);
  const pricedNews = news
    .filter(
      (entry) =>
        typeof entry.price === "number" || typeof entry.formal_price === "number",
    )
    .slice(0, 8);

  return (
    <section className="space-y-8">
      <PageIntro
        eyebrow={messages.eyebrow}
        title={messages.title}
        description={messages.description}
      />

      <div className="grid gap-6 xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <div className="rounded-[1.5rem] border border-[#d9eeee] bg-white p-6 shadow-[0_20px_50px_rgba(15,23,42,0.07)]">
          <h2 className="text-xl font-semibold text-slate-900">{messages.latestCpiSnapshot}</h2>
          <div className="mt-6 grid gap-4">
            {cpiRows.length > 0 ? (
              cpiRows.map((row) => (
                <div
                  key={row.label}
                  className="rounded-[1.25rem] border border-slate-100 bg-[linear-gradient(180deg,#ffffff,#fbffff)] p-5"
                >
                  <p className="text-sm font-medium uppercase tracking-[0.16em] text-slate-500">
                    {row.label}
                  </p>
                  <p className="mt-3 text-2xl font-semibold text-slate-900">{row.value}</p>
                </div>
              ))
            ) : (
              <div className="rounded-[1.25rem] border border-dashed border-[#b8dddd] bg-[#f6fbfb] px-5 py-10 text-sm leading-7 text-slate-600">
                {messages.cpiUnavailable}
              </div>
            )}
          </div>
        </div>

        <div className="rounded-[1.5rem] border border-[#d9eeee] bg-white p-6 shadow-[0_20px_50px_rgba(15,23,42,0.07)]">
          <h2 className="text-xl font-semibold text-slate-900">{messages.dealPriceBoard}</h2>
          <div className="mt-6 space-y-4">
            {pricedNews.length > 0 ? (
              pricedNews.map((entry, index) => {
                const title = resolveEntityTitle(entry, `Deal ${index + 1}`);
                const currentPrice = formatCurrency(entry.price, locale);
                const formerPrice = formatCurrency(entry.formal_price, locale);
                return (
                  <div
                    key={`${title}-${index}`}
                    className="rounded-[1.25rem] border border-slate-100 bg-[linear-gradient(180deg,#ffffff,#fbffff)] px-5 py-4"
                  >
                    <h3 className="text-base font-semibold text-slate-900">{title}</h3>
                    <div className="mt-3 flex flex-wrap gap-3 text-sm">
                      {currentPrice ? (
                        <span className="rounded-full bg-[#eaf9f8] px-3 py-1 font-medium text-[#007c83]">
                          {messages.now} {currentPrice}
                        </span>
                      ) : null}
                      {formerPrice ? (
                        <span className="rounded-full bg-[#f5f7f8] px-3 py-1 text-slate-500">
                          {messages.before} {formerPrice}
                        </span>
                      ) : null}
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="rounded-[1.25rem] border border-dashed border-[#b8dddd] bg-[#f6fbfb] px-5 py-10 text-sm leading-7 text-slate-600">
                {messages.noPricedNews}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
