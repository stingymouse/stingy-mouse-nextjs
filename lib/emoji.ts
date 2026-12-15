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

export const EMOJI_CATEGORIES: EmojiCategory[] = [
  {
    id: "reactions",
    label: "Reactions",
    emojis: [
      { char: "😀", name: "grinning", keywords: ["smile", "happy"] },
      { char: "😂", name: "joy", keywords: ["laugh", "tears"] },
      { char: "🤣", name: "rofl", keywords: ["laugh", "funny"] },
      { char: "😊", name: "blush", keywords: ["smile", "shy"] },
      { char: "😍", name: "heart-eyes", keywords: ["love", "cute"] },
      { char: "🤔", name: "thinking", keywords: ["hmm", "question"] },
      { char: "😮", name: "surprised", keywords: ["wow", "shock"] },
      { char: "😢", name: "cry", keywords: ["sad", "tear"] },
      { char: "😭", name: "sob", keywords: ["sad", "cry"] },
      { char: "😡", name: "angry", keywords: ["mad", "rage"] },
      { char: "🥱", name: "yawn", keywords: ["tired", "boring"] },
      { char: "🤯", name: "mind-blown", keywords: ["shock", "wow"] },
      { char: "👍", name: "thumbs-up", keywords: ["ok", "agree", "like"] },
      { char: "👎", name: "thumbs-down", keywords: ["dislike", "no"] },
      { char: "👏", name: "clap", keywords: ["applause", "bravo"] },
      { char: "🙏", name: "pray", keywords: ["thanks", "please"] },
      { char: "👀", name: "eyes", keywords: ["look", "watch"] },
      { char: "❤️", name: "heart", keywords: ["love", "like"] },
      { char: "💔", name: "broken-heart", keywords: ["sad", "love"] },
      { char: "✨", name: "sparkles", keywords: ["shine", "magic", "new"] },
      { char: "🎉", name: "party", keywords: ["celebrate", "hooray"] },
      { char: "🔥", name: "fire", keywords: ["hot", "trending"] },
      { char: "💯", name: "hundred", keywords: ["perfect", "score"] },
      { char: "🌟", name: "star-struck", keywords: ["shine", "favorite"] },
    ],
  },
  {
    id: "deals",
    label: "Deals & money",
    emojis: [
      { char: "💰", name: "money-bag", keywords: ["price", "deal", "cash"] },
      { char: "💸", name: "money-fly", keywords: ["discount", "spent"] },
      { char: "💲", name: "dollar", keywords: ["price", "usd"] },
      { char: "🏷️", name: "tag", keywords: ["label", "sale", "price"] },
      { char: "🛒", name: "cart", keywords: ["buy", "shop"] },
      { char: "📦", name: "package", keywords: ["shipping", "box", "delivery"] },
      { char: "🧾", name: "receipt", keywords: ["invoice", "bill"] },
      { char: "💳", name: "card", keywords: ["payment", "credit"] },
      { char: "🪙", name: "coin", keywords: ["cash", "token"] },
      { char: "📉", name: "chart-down", keywords: ["price-drop", "cheap"] },
      { char: "📈", name: "chart-up", keywords: ["price-up", "expensive"] },
      { char: "🤑", name: "money-face", keywords: ["rich", "deal"] },
      { char: "🎁", name: "gift", keywords: ["freebie", "present", "bonus"] },
      { char: "🎟️", name: "ticket", keywords: ["voucher", "coupon"] },
    ],
  },
  {
    id: "status",
    label: "Status & marks",
    emojis: [
      { char: "✅", name: "check", keywords: ["done", "ok", "verified"] },
      { char: "❌", name: "cross", keywords: ["wrong", "no", "reject"] },
      { char: "⚠️", name: "warning", keywords: ["careful", "alert"] },
      { char: "❗", name: "exclamation", keywords: ["important", "alert"] },
      { char: "❓", name: "question", keywords: ["help", "unknown"] },
      { char: "🔔", name: "bell", keywords: ["notify", "alert", "watch"] },
      { char: "🔒", name: "lock", keywords: ["private", "secure"] },
      { char: "📌", name: "pin", keywords: ["important", "sticky"] },
      { char: "🚫", name: "prohibited", keywords: ["no", "blocked"] },
      { char: "🆕", name: "new", keywords: ["fresh", "recent"] },
      { char: "🏆", name: "trophy", keywords: ["winner", "best"] },
      { char: "🥇", name: "gold", keywords: ["first", "winner"] },
      { char: "🚀", name: "rocket", keywords: ["launch", "fast"] },
      { char: "⏰", name: "alarm", keywords: ["time", "deadline"] },
      { char: "⏳", name: "hourglass", keywords: ["waiting", "pending"] },
    ],
  },
  {
    id: "everyday",
    label: "Everyday",
    emojis: [
      { char: "🐭", name: "mouse", keywords: ["stingy mouse", "mascot"] },
      { char: "🐹", name: "hamster", keywords: ["cute", "pet"] },
      { char: "🐱", name: "cat", keywords: ["pet", "meow"] },
      { char: "🐶", name: "dog", keywords: ["pet", "woof"] },
      { char: "🍕", name: "pizza", keywords: ["food"] },
      { char: "🍔", name: "burger", keywords: ["food"] },
      { char: "☕", name: "coffee", keywords: ["drink", "break"] },
      { char: "🍺", name: "beer", keywords: ["drink", "cheers"] },
      { char: "🎮", name: "game", keywords: ["play", "gaming"] },
      { char: "📱", name: "phone", keywords: ["mobile", "app"] },
      { char: "💻", name: "laptop", keywords: ["computer", "work"] },
      { char: "📷", name: "camera", keywords: ["photo", "picture"] },
      { char: "🎧", name: "headphones", keywords: ["music", "audio"] },
      { char: "🌈", name: "rainbow", keywords: ["pride", "color"] },
      { char: "🌙", name: "moon", keywords: ["night", "dark"] },
      { char: "☀️", name: "sun", keywords: ["day", "bright"] },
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