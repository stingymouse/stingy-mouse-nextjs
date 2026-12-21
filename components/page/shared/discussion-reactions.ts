export type ReactionChip = {
  emoji: string;
  count: number;
  mine?: boolean;
};

/** Quick-pick row at the top of the reaction picker. */
export const REACTION_POPULAR = ["👍", "❤️", "😂", "🎉", "🔥", "🙏"] as const;

/** Full picker palette (popular first, then the extended row). */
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
  "🔥🔥",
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
 * Optimistically apply an emoji pick to a chip list, mirroring the backend
 * upsert rules: re-clicking your own emoji removes it (toggle off), picking a
 * different emoji switches your reaction, otherwise your emoji joins the
 * matching group (incrementing its count, the "me too" case).
 */
export function applyEmojiReaction(
  chips: ReactionChip[],
  emoji: string,
): ReactionChip[] {
  const mineIndex = chips.findIndex((chip) => chip.mine);
  const mineEmoji = mineIndex >= 0 ? chips[mineIndex].emoji : null;

  if (mineIndex >= 0 && mineEmoji === emoji) {
    // Toggle off: drop our emoji and decrement (or remove) its chip.
    return chips
      .map((chip, index) =>
        index === mineIndex
          ? { ...chip, count: Math.max(0, chip.count - 1), mine: false }
          : chip,
      )
      .filter((chip) => chip.count > 0);
  }

  const targetIndex = chips.findIndex((chip) => chip.emoji === emoji);
  if (mineIndex >= 0) {
    // Switch: remove ours, then add/increment the new one.
    let next = chips
      .map((chip, index) =>
        index === mineIndex
          ? { ...chip, count: Math.max(0, chip.count - 1), mine: false }
          : chip,
      )
      .filter((chip) => chip.count > 0);
    next = incrementEmoji(next, emoji);
    return next;
  }

  return incrementEmoji(chips, emoji);
}

function incrementEmoji(chips: ReactionChip[], emoji: string): ReactionChip[] {
  const targetIndex = chips.findIndex((chip) => chip.emoji === emoji);
  if (targetIndex >= 0) {
    return chips.map((chip, index) =>
      index === targetIndex ? { ...chip, count: chip.count + 1, mine: true } : chip,
    );
  }
  return [...chips, { emoji, count: 1, mine: true }];
}