import styles from "./news-price-low-badges.module.css";

type NewsPriceLowBadgesProps = {
  tags: unknown;
  labels: { ninetyDayLow: string; allTimeLow: string };
  priceOverlay?: boolean;
  singleLine?: boolean;
};

export function NewsPriceLowBadges({
  tags,
  labels,
  priceOverlay = false,
  singleLine = false,
}: NewsPriceLowBadgesProps) {
  if (!Array.isArray(tags)) return null;

  const is90DayLow = tags.includes("90_day_low");
  const isAllTimeLow = tags.includes("all_time_low");
  if (!is90DayLow && !isAllTimeLow) return null;

  const listClassName = priceOverlay
    ? styles.overlay
    : singleLine
      ? `${styles.inline} ${styles.singleLine}`
      : styles.inline;

  return (
    <ul className={listClassName}>
      {isAllTimeLow ? (
        <li className={`${styles.badge} ${styles.allTime}`}>{labels.allTimeLow}</li>
      ) : null}
      {is90DayLow ? <li className={styles.badge}>{labels.ninetyDayLow}</li> : null}
    </ul>
  );
}
