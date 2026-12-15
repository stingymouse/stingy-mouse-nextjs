export type EmojiEntry = {
  char: string;
  name: string;
  keywords: string[];
};

export type EmojiCategory = {
  id: string;
  label: string;
  emojis: EmojiEntry[];
};

function e(char: string, name: string, ...keywords: string[]): EmojiEntry {
  return { char, name, keywords };
}

export const EMOJI_CATEGORIES: EmojiCategory[] = [
  {
    id: "reactions",
    label: "Reactions",
    emojis: [
      e("😀", "grinning", "smile", "happy"),
      e("😂", "joy", "laugh", "tears"),
      e("🤣", "rofl", "laugh", "funny"),
      e("😊", "blush", "smile", "shy"),
      e("😍", "heart-eyes", "love", "cute"),
      e("🤔", "thinking", "hmm", "question"),
      e("😮", "surprised", "wow", "shock"),
      e("😢", "cry", "sad", "tear"),
      e("😭", "sob", "sad", "cry"),
      e("😡", "angry", "mad", "rage"),
      e("🥱", "yawn", "tired", "boring"),
      e("🤯", "mind-blown", "shock", "wow"),
      e("👍", "thumbs-up", "ok", "agree", "like"),
      e("👎", "thumbs-down", "dislike", "no"),
      e("👏", "clap", "applause", "bravo"),
      e("🙏", "pray", "thanks", "please"),
      e("👀", "eyes", "look", "watch"),
      e("❤️", "heart", "love", "like"),
      e("💔", "broken-heart", "sad", "love"),
      e("✨", "sparkles", "shine", "magic", "new"),
      e("🎉", "party", "celebrate", "hooray"),
      e("🔥", "fire", "hot", "trending"),
      e("💯", "hundred", "perfect", "score"),
      e("🌟", "star-struck", "shine", "favorite"),
    ],
  },
  {
    id: "deals",
    label: "Deals & money",
    emojis: [
      e("💰", "money-bag", "price", "deal", "cash"),
      e("💸", "money-fly", "discount", "spent"),
      e("💲", "dollar", "price", "usd"),
      e("🏷️", "tag", "label", "sale", "price"),
      e("🛒", "cart", "buy", "shop"),
      e("📦", "package", "shipping", "box", "delivery"),
      e("🧾", "receipt", "invoice", "bill"),
      e("💳", "card", "payment", "credit"),
      e("🪙", "coin", "cash", "token"),
      e("📉", "chart-down", "price-drop", "cheap"),
      e("📈", "chart-up", "price-up", "expensive"),
      e("🤑", "money-face", "rich", "deal"),
      e("🎁", "gift", "freebie", "present", "bonus"),
      e("🎟️", "ticket", "voucher", "coupon"),
    ],
  },
  {
    id: "status",
    label: "Status & marks",
    emojis: [
      e("✅", "check", "done", "ok", "verified"),
      e("❌", "cross", "wrong", "no", "reject"),
      e("⚠️", "warning", "careful", "alert"),
      e("❗", "exclamation", "important", "alert"),
      e("❓", "question", "help", "unknown"),
      e("🔔", "bell", "notify", "alert", "watch"),
      e("🔒", "lock", "private", "secure"),
      e("📌", "pin", "important", "sticky"),
      e("🚫", "prohibited", "no", "blocked"),
      e("🆕", "new", "fresh", "recent"),
      e("🏆", "trophy", "winner", "best"),
      e("🥇", "gold", "first", "winner"),
      e("🚀", "rocket", "launch", "fast"),
      e("⏰", "alarm", "time", "deadline"),
      e("⏳", "hourglass", "waiting", "pending"),
    ],
  },
  {
    id: "everyday",
    label: "Everyday",
    emojis: [
      e("🐭", "mouse", "stingy mouse", "mascot"),
      e("🐹", "hamster", "cute", "pet"),
      e("🐱", "cat", "pet", "meow"),
      e("🐶", "dog", "pet", "woof"),
      e("🍕", "pizza", "food"),
      e("🍔", "burger", "food"),
      e("☕", "coffee", "drink", "break"),
      e("🍺", "beer", "drink", "cheers"),
      e("🎮", "game", "play", "gaming"),
      e("📱", "phone", "mobile", "app"),
      e("💻", "laptop", "computer", "work"),
      e("📷", "camera", "photo", "picture"),
      e("🎧", "headphones", "music", "audio"),
      e("🌈", "rainbow", "pride", "color"),
      e("🌙", "moon", "night", "dark"),
      e("☀️", "sun", "day", "bright"),
    ],
  },
];

const EMOJI_BY_NAME = new Map<string, EmojiEntry>(
  EMOJI_CATEGORIES.flatMap((category) => category.emojis).map((emoji) => [
    emoji.name,
    emoji,
  ]),
);

const SHORTCODE_PATTERN = /:([a-z0-9][a-z0-9-]*):/g;

export function findEmojiByName(name: string): EmojiEntry | null {
  return EMOJI_BY_NAME.get(name.trim().toLowerCase()) ?? null;
}

export function searchEmojis(query: string): EmojiCategory[] {
  const normalized = query.trim().toLowerCase();

  if (!normalized) {
    return EMOJI_CATEGORIES;
  }

  return EMOJI_CATEGORIES.map((category) => ({
    ...category,
    emojis: category.emojis.filter(
      (emoji) =>
        emoji.name.includes(normalized) ||
        emoji.keywords.some((keyword) => keyword.includes(normalized)),
    ),
  })).filter((category) => category.emojis.length > 0);
}

export function expandEmojiShortcodes(text: string): string {
  if (!text.includes(":")) {
    return text;
  }

  return text.replace(SHORTCODE_PATTERN, (match, name: string) => {
    const emoji = findEmojiByName(name);
    return emoji ? emoji.char : match;
  });
}