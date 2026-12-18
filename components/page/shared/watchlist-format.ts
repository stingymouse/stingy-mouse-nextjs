export function formatDate(value: string | null, locale: string): string {
  if (!value) {
    return "—";
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "—";
  }
  return new Intl.DateTimeFormat(locale, {
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(date);
}

type PricedNews = {
  price: number | null;
  shipping: number | null;
  incentive_amount: number | null;
};

export function effectivePrice(news: PricedNews): number {
  return (
    (news.price ?? 0) + (news.shipping ?? 0) - (news.incentive_amount ?? 0)
  );
}