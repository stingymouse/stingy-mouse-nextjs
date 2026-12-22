import { cn } from "@/lib/utils";

import styles from "./news-price-low-badges.module.css";

type NewsPriceLowBadgesProps = {
  tags: unknown;
  labels: { ninetyDayLow: string; allTimeLow: string };
  className?: string;
  priceOverlay?: boolean;
};

export function NewsPriceLowBadges({ tags, labels, className, priceOverlay = false }: NewsPriceLowBadgesProps) {
  if (!Array.isArray(tags)) return null;

  const is90DayLow = tags.includes("90_day_low");
  const isAllTimeLow = tags.includes("all_time_low");
  if (!is90DayLow && !isAllTimeLow) return null;

  const ninetyDayStyle = priceOverlay
    ? styles.badge
    : "whitespace-nowrap rounded-[var(--sm-radius-pill)] bg-[var(--sm-surface-tint)] px-2.5 py-1 text-xs font-bold text-[var(--sm-link)]";
  const allTimeStyle = priceOverlay
    ? `${styles.badge} ${styles.allTime}`
    : "whitespace-nowrap rounded-[var(--sm-radius-pill)] border border-[var(--sm-accent-emerald)]/35 bg-[var(--sm-accent-emerald)]/12 px-2.5 py-1 text-xs font-bold text-[var(--sm-accent-emerald)]";

  return (
    <ul className={cn(priceOverlay ? styles.overlay : "flex flex-wrap items-center gap-1.5", className)}>
      {is90DayLow ? <li className={ninetyDayStyle}>{labels.ninetyDayLow}</li> : null}
      {isAllTimeLow ? <li className={allTimeStyle}>{labels.allTimeLow}</li> : null}
    </ul>
  );
}
