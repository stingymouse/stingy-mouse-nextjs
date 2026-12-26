export const entityDetailJa = {
  socialActions: {
    watchLabel: "ウォッチ",
    watchingLabel: "ウォッチ中",
    bookmarkLabel: "ブックマーク",
    bookmarkedLabel: "ブックマーク済み",
    interestLabel: "いいね",
    interestedLabel: "いいね済み",
    likeLabel: "いいね",
    likedLabel: "いいね済み",
    tooltipWatch(watching: boolean) {
      return watching ? "このウォッチ商品を管理" : "この商品をウォッチ";
    },
    tooltipBookmark(watching: boolean) {
      return watching ? "ブックマークを削除" : "この項目をブックマーク";
    },
    tooltipInterest(liking: boolean) {
      return liking ? "このニュースのいいねを取り消す" : "このニュースにいいね";
    },
    tooltipLike(liking: boolean) {
      return liking ? "このニュースのいいねを取り消す" : "このニュースにいいね";
    },
    tooltipSignInToWatch: "ログインしてこの商品をウォッチ",
    tooltipSignInToBookmark: "ログインしてこの項目をブックマーク",
    tooltipSignInToInterest: "ログインしてこのニュースにいいね",
    tooltipSignInToLike: "ログインしてこのニュースにいいね",
    errors: {
      watch: "ウォッチの状態を更新できませんでした。",
      bookmark: "ブックマークを更新できませんでした。",
      interest: "いいねの状態を更新できませんでした。",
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

      if (token.includes("bookmark")) {
        return `${value} 人のユーザーがこの項目をブックマークしています。`;
      }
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
        return `${value} 人のユーザーがこのニュースにいいねしています。`;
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
  discussionUi: {
    communityRating: "みんなの評価",
    yourRating: "あなたの評価",
    noRatings: "まだ評価はありません",
    ratingsCount(count: number) {
      return `${count}件の評価`;
    },
    saved: "保存済み",
    addTag: "タグを追加",
    addTagPlaceholder: "感想タグを入力…",
    addTagButton: "追加",
    popularTags: "おすすめ",
    signInToRate: "ログインして評価",
    signInToTag: "タグに投票するにはログインしてください。",
    commentTab: "コメント",
    reviewTab: "レビュー",
    reviewBadge: "レビュー",
    writeTab: "作成",
    previewTab: "プレビュー",
    previewEmpty: "プレビューする内容がありません。",
    reviewPlaceholder: "詳しいレビューを書く…",
    commentPlaceholder: "コメントや質問を投稿…",
    replyPlaceholder(author: string) {
      return `${author} に返信…`;
    },
    replyingTo(author: string) {
      return `${author} への返信`;
    },
    postComment: "コメントを投稿",
    saveReview: "レビューを保存",
    postReply: "返信を投稿",
    replyAction: "返信",
    editAction: "編集",
    deleteAction: "削除",
    confirmDelete: "削除しますか？",
    saveAction: "保存",
    cancelAction: "キャンセル",
    edited: "編集済み",
    addReaction: "リアクションを追加",
    filterAll: "すべて",
    filterReviews: "レビュー",
    filterComments: "コメント",
    sortNewest: "新着順",
    sortTop: "人気順",
    sortOldest: "古い順",
    showMoreReplies(count: number) {
      return `他 ${count} 件の返信を表示`;
    },
    hideReplies: "返信を折りたたむ",
    shortcutHint: "⌘/Ctrl + Enter で送信",
    ratingUpdated: "評価を保存しました。",
    tagUpdated: "タグを更新しました。",
    replyPosted: "返信を投稿しました。",
    commentUpdated: "コメントを更新しました。",
    commentDeleted: "コメントを削除しました。",
    deleteFailed: "コメントを削除できませんでした。",
    updateFailed: "コメントを更新できませんでした。",
    reviewNeedsRating: "レビューを保存するにはまず評価を選択してください。",
  },
} as const;
