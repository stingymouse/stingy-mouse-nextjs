import styles from "./news-price-low-badges.module.css";

type NewsPriceLowBadgesProps = {
  tags: unknown;
  labels: { ninetyDayLow: string; allTimeLow: string };
  priceOverlay?: boolean;
};

export function NewsPriceLowBadges({ tags, labels, priceOverlay = false }: NewsPriceLowBadgesProps) {
  if (!Array.isArray(tags)) return null;

  const is90DayLow = tags.includes("90_day_low");
  const isAllTimeLow = tags.includes("all_time_low");
  if (!is90DayLow && !isAllTimeLow) return null;

  return (
    <ul className={priceOverlay ? styles.overlay : styles.inline}>
      {isAllTimeLow ? (
        <li className={`${styles.badge} ${styles.allTime}`}>{labels.allTimeLow}</li>
      ) : null}
      {is90DayLow ? <li className={styles.badge}>{labels.ninetyDayLow}</li> : null}
    </ul>
  );
}
