export const entityDetailJa = {
  socialActions: {
    watchLabel: "ウォッチ",
    watchingLabel: "ウォッチ中",
    interestLabel: "関心がある",
    interestedLabel: "興味あり",
    likeLabel: "いいね",
    likedLabel: "いいね済み",
    tooltipWatch(watching: boolean) {
      return watching ? "この項目のウォッチを解除" : "この項目をウォッチ";
    },
    tooltipInterest(watching: boolean) {
      return watching
        ? "このニュースに関心があります — クリックすると興味を削除します"
        : "このニュースに関心を示す;コメントすると自動的に興味ありとして記録されます";
    },
    tooltipLike(liking: boolean) {
      return liking ? "この項目のいいねを取り消す" : "この項目にいいねする";
    },
    tooltipSignInToWatch: "ログインしてこの項目をウォッチ",
    tooltipSignInToInterest: "ログインしてこのニュースに関心を示す",
    tooltipSignInToLike: "ログインしてこの項目にいいね",
    errors: {
      watch: "ウォッチ状態を更新できませんでした。",
      interest: "関心の状態を更新できませんでした。",
      like: "いいねの状態を更新できませんでした。",
    },
  },
  heroStats: {
    tooltip(stat: { kind?: string; label: string; value: string; count?: number | null }) {
      const token = (stat.kind ?? stat.label).trim().toLowerCase();
      const value = stat.value.trim();
      const count =
        typeof stat.count === "number" && Number.isFinite(stat.count)
          ? stat.count.toLocaleString()
          : null;

      if (token.includes("watch")) {
        return `現在 ${value} 人のユーザーがこの項目をウォッチしています。`;
      }
      if (token.includes("interest")) {
        return `現在 ${value} 人のユーザーがこのニュースに関心を持っています。`;
      }
      if (token.includes("rating")) {
        return count ? `平均評価: ${value}（${count} 件の評価）` : `平均評価: ${value}。`;
      }
      if (token.includes("comment")) {
        return `${value} 件のコメントが投稿されています。`;
      }
      if (token.includes("view")) {
        return `累計 ${value} 回閲覧されています。`;
      }
      if (token.includes("like")) {
        return `${value} 人のユーザーがいいねしています。`;
      }
      if (token.includes("review")) {
        return `${value} 件のレビューが投稿されています。`;
      }
      if (token.includes("news")) {
        return `${value} 件の関連ニュースがあります。`;
      }

      return `${stat.label}: ${value}`;
    },
  },
  reviewComposer: {
    ratingLabel: "評価",
    experienceLabel: "体験",
    experiencePlaceholder: "「発送が早い」「コスパが良い」などの体験タグを追加",
    submitLabel: "送信",
  },
} as const;
