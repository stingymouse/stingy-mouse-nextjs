export const entityDetailJa = {
  socialActions: {
    watchLabel: "ブックマーク",
    watchingLabel: "ブックマーク済み",
    interestLabel: "ブックマーク",
    interestedLabel: "ブックマーク済み",
    likeLabel: "いいね",
    likedLabel: "いいね済み",
    tooltipWatch(watching: boolean) {
      return watching ? "ブックマークを削除" : "この項目をブックマーク";
    },
    tooltipInterest(watching: boolean) {
      return watching
        ? "このニュースはブックマーク済みです — クリックすると削除します"
        : "このニュースをブックマーク;コメントすると自動的にブックマークされます";
    },
    tooltipLike(liking: boolean) {
      return liking ? "この項目のいいねを取り消す" : "この項目にいいねする";
    },
    tooltipSignInToWatch: "ログインしてこの項目をブックマーク",
    tooltipSignInToInterest: "ログインしてこのニュースをブックマーク",
    tooltipSignInToLike: "ログインしてこの項目にいいね",
    errors: {
      watch: "ブックマークを更新できませんでした。",
      interest: "ブックマークを更新できませんでした。",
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
