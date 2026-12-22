import { cn } from "@/lib/utils";

type NewsPriceLowBadgesProps = {
  tags: unknown;
  labels: { ninetyDayLow: string; allTimeLow: string };
  className?: string;
};

export function NewsPriceLowBadges({ tags, labels, className }: NewsPriceLowBadgesProps) {
  if (!Array.isArray(tags)) return null;

  const is90DayLow = tags.includes("90_day_low");
  const isAllTimeLow = tags.includes("all_time_low");
  if (!is90DayLow && !isAllTimeLow) return null;

  return (
    <ul className={cn("flex flex-wrap items-center gap-1.5", className)}>
      {is90DayLow ? (
        <li className="whitespace-nowrap rounded-[var(--sm-radius-pill)] bg-[var(--sm-surface-tint)] px-2.5 py-1 text-xs font-bold text-[var(--sm-link)]">
          {labels.ninetyDayLow}
        </li>
      ) : null}
      {isAllTimeLow ? (
        <li className="whitespace-nowrap rounded-[var(--sm-radius-pill)] border border-[var(--sm-accent-emerald)]/35 bg-[var(--sm-accent-emerald)]/12 px-2.5 py-1 text-xs font-bold text-[var(--sm-accent-emerald)]">
          {labels.allTimeLow}
        </li>
      ) : null}
    </ul>
  );
}
