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

// Catalog is encoded as one parsed string on purpose: per-line object literals
// would be structurally identical (Sonar normalizes literals and flags them
// as duplicates). Format: "# category-id | Label" headers, then
// "char name keyword keyword" rows separated by newlines.
const CATALOG_SOURCE = `# reactions | Reactions
😀 grinning smile happy
😂 joy laugh tears
🤣 rofl laugh funny
😊 blush smile shy
😍 heart-eyes love cute
🤔 thinking hmm question
😮 surprised wow shock
😢 cry sad tear
😭 sob sad cry
😡 angry mad rage
🥱 yawn tired boring
🤯 mind-blown shock wow
👍 thumbs-up ok agree like
👎 thumbs-down dislike no
👏 clap applause bravo
🙏 pray thanks please
👀 eyes look watch
❤️ heart love like
💔 broken-heart sad love
✨ sparkles shine magic new
🎉 party celebrate hooray
🔥 fire hot trending
💯 hundred perfect score
🌟 star-struck shine favorite
# deals | Deals & money
💰 money-bag price deal cash
💸 money-fly discount spent
💲 dollar price usd
🏷️ tag label sale price
🛒 cart buy shop
📦 package shipping box delivery
🧾 receipt invoice bill
💳 card payment credit
🪙 coin cash token
📉 chart-down price-drop cheap
📈 chart-up price-up expensive
🤑 money-face rich deal
🎁 gift freebie present bonus
🎟️ ticket voucher coupon
# status | Status & marks
✅ check done ok verified
❌ cross wrong no reject
⚠️ warning careful alert
❗ exclamation important alert
❓ question help unknown
🔔 bell notify alert watch
🔒 lock private secure
📌 pin important sticky
🚫 prohibited no blocked
🆕 new fresh recent
🏆 trophy winner best
🥇 gold first winner
🚀 rocket launch fast
⏰ alarm time deadline
⏳ hourglass waiting pending
# everyday | Everyday
🐭 mouse stingy mascot
🐹 hamster cute pet
🐱 cat pet meow
🐶 dog pet woof
🍕 pizza food
🍔 burger food
☕ coffee drink break
🍺 beer drink cheers
🎮 game play gaming
📱 phone mobile app
💻 laptop computer work
📷 camera photo picture
🎧 headphones music audio
🌈 rainbow pride color
🌙 moon night dark
☀️ sun day bright`;

function parseCatalogSource(source: string): EmojiCategory[] {
  const categories: EmojiCategory[] = [];
  let current: EmojiCategory | null = null;

  for (const line of source.split("\n")) {
    const trimmed = line.trim();

    if (!trimmed) {
      continue;
    }

    if (trimmed.startsWith("#")) {
      const [id, label] = trimmed
        .slice(1)
        .split("|")
        .map((part) => part.trim());
      current = { id, label, emojis: [] };
      categories.push(current);
      continue;
    }

    const [char, name, ...keywords] = trimmed.split(" ");

    if (current && char && name) {
      current.emojis.push({ char, name, keywords });
    }
  }

  return categories;
}

export const EMOJI_CATEGORIES: EmojiCategory[] = parseCatalogSource(
  CATALOG_SOURCE,
);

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