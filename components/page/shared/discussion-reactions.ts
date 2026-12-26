import { getIntlLocale, type SupportedLocale } from "@/i18n/locale";

export type ReactionChip = {
  emoji: string;
  count: number;
  mine?: boolean;
};

/** Quick-pick row at the top of the reaction picker. */
export const REACTION_POPULAR = ["👍", "❤️", "😂", "🎉", "🔥", "🙏"] as const;

/** Full picker palette (popular first, then the extended rows). */
export const REACTION_PALETTE = [
  ...REACTION_POPULAR,
  "👏",
  "😮",
  "😢",
  "🤔",
  "👀",
  "💯",
  "✅",
  "🚨",
  "😅",
  "💸",
  "🏷️",
  "👎",
] as const;

type LegacyReactionFields = {
  reactions?: ReactionChip[];
  likes?: number;
  dislikes?: number;
  liking?: boolean;
  disliking?: boolean;
};

/**
 * Resolve the chips to render for a thread entry. Prefers the backend's
 * grouped `reactions`; falls back to deriving 👍/👎 chips from the legacy
 * likes/dislikes fields so an older backend still renders correctly. Entries
 * with no reactions produce an empty list (chips only appear once someone
 * actually reacted).
 */
export function resolveEntryReactions(entry: LegacyReactionFields): ReactionChip[] {
  if (Array.isArray(entry.reactions)) {
    return entry.reactions.filter((reaction) => reaction.count > 0);
  }

  const chips: ReactionChip[] = [];
  if ((entry.likes ?? 0) > 0) {
    chips.push({ emoji: "👍", count: entry.likes ?? 0, mine: Boolean(entry.liking) });
  }
  if ((entry.dislikes ?? 0) > 0) {
    chips.push({ emoji: "👎", count: entry.dislikes ?? 0, mine: Boolean(entry.disliking) });
  }
  return chips;
}

/**
 * Optimistically toggle an emoji reaction in a multi-emoji chip list:
 * - Clicking an emoji you already placed removes your reaction (decrementing
 *   the count and dropping the chip at 0).
 * - Clicking any other emoji adds your reaction independently without removing
 *   your other emojis on the same entry (matching GitHub / Discord / Linear).
 */
export function applyEmojiReaction(
  chips: ReactionChip[],
  emoji: string,
): ReactionChip[] {
  const targetIndex = chips.findIndex((chip) => chip.emoji === emoji);

  if (targetIndex >= 0) {
    const target = chips[targetIndex];
    if (target.mine) {
      return chips
        .map((chip, index) =>
          index === targetIndex
            ? { ...chip, count: Math.max(0, chip.count - 1), mine: false }
            : chip,
        )
        .filter((chip) => chip.count > 0);
    }

    return chips.map((chip, index) =>
      index === targetIndex
        ? { ...chip, count: chip.count + 1, mine: true }
        : chip,
    );
  }

  return [...chips, { emoji, count: 1, mine: true }];
}

export function formatExactDateTime(
  value: string | null | undefined,
  locale: SupportedLocale,
): string | null {
  if (!value) {
    return null;
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return null;
  }

  return new Intl.DateTimeFormat(getIntlLocale(locale), {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

const RELATIVE_UNITS: Array<{
  unit: Intl.RelativeTimeFormatUnit;
  seconds: number;
}> = [
  { unit: "day", seconds: 86400 },
  { unit: "hour", seconds: 3600 },
  { unit: "minute", seconds: 60 },
];

/**
 * Format a compact, localized relative timestamp ("2h ago", "3 days ago")
 * for entries within the last 30 days, falling back to a concise calendar date
 * for older entries.
 */
export function formatRelativeTime(
  value: string | null | undefined,
  locale: SupportedLocale,
  nowMs = Date.now(),
): string | null {
  if (!value) {
    return null;
  }

  const date = new Date(value);
  const timestamp = date.getTime();
  if (Number.isNaN(timestamp)) {
    return null;
  }

  const diffSeconds = Math.round((timestamp - nowMs) / 1000);
  const absSeconds = Math.abs(diffSeconds);
  const intlLocale = getIntlLocale(locale);

  // Older than 30 days -> crisp short date
  if (absSeconds >= 30 * 86400) {
    return new Intl.DateTimeFormat(intlLocale, {
      month: "short",
      day: "numeric",
      year:
        date.getFullYear() === new Date(nowMs).getFullYear()
          ? undefined
          : "numeric",
    }).format(date);
  }

  if (typeof Intl.RelativeTimeFormat === "function") {
    const rtf = new Intl.RelativeTimeFormat(intlLocale, {
      numeric: "auto",
      style: "short",
    });

    if (absSeconds < 45) {
      return rtf.format(0, "second");
    }

    for (const { unit, seconds } of RELATIVE_UNITS) {
      if (absSeconds >= seconds) {
        return rtf.format(Math.round(diffSeconds / seconds), unit);
      }
    }
  }

  return formatExactDateTime(value, locale);
}
