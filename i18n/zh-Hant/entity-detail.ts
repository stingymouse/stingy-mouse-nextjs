export const entityDetailZhHant = {
  socialActions: {
    watchLabel: "追蹤",
    watchingLabel: "已追蹤",
    bookmarkLabel: "書籤",
    bookmarkedLabel: "已加書籤",
    interestLabel: "喜歡",
    interestedLabel: "已喜歡",
    likeLabel: "喜歡",
    likedLabel: "已喜歡",
    tooltipWatch(watching: boolean) {
      return watching ? "管理此追蹤商品" : "追蹤此商品";
    },
    tooltipBookmark(watching: boolean) {
      return watching ? "移除此書籤" : "為此項目加書籤";
    },
    tooltipInterest(liking: boolean) {
      return liking ? "取消對此新聞的喜歡" : "喜歡此新聞";
    },
    tooltipLike(liking: boolean) {
      return liking ? "取消對此新聞的喜歡" : "喜歡此新聞";
    },
    tooltipSignInToWatch: "登入後即可追蹤此商品",
    tooltipSignInToBookmark: "登入後即可為此項目加書籤",
    tooltipSignInToInterest: "登入後即可喜歡此新聞",
    tooltipSignInToLike: "登入後即可喜歡此新聞",
    errors: {
      watch: "無法更新你的追蹤狀態。",
      bookmark: "無法更新你的書籤。",
      interest: "無法更新你的喜歡狀態。",
      like: "無法更新你的喜歡狀態。",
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
        return `${value} 位使用者已為此項目加書籤。`;
      }
      if (token.includes("watch")) {
        return `目前有 ${value} 位使用者追蹤此項目。`;
      }
      if (token.includes("interest")) {
        return `目前有 ${value} 位使用者對這則消息感興趣。`;
      }
      if (token.includes("rating")) {
        return count ? `平均評分為 ${value}，共 ${count} 筆評分。` : `平均評分為 ${value}。`;
      }
      if (token.includes("comment")) {
        return `目前共有 ${value} 則留言。`;
      }
      if (token.includes("view")) {
        return `目前共有 ${value} 次瀏覽。`;
      }
      if (token.includes("like")) {
        return `${value} 位使用者喜歡此新聞。`;
      }
      if (token.includes("review")) {
        return `目前共有 ${value} 則評論。`;
      }
      if (token.includes("news")) {
        return `目前有 ${value} 則相關新聞。`;
      }

      return `${stat.label}：${value}`;
    },
  },
  reviewComposer: {
    ratingLabel: "評分",
    experienceLabel: "體驗",
    experiencePlaceholder: "加入例如「快速出貨」或「高性價比」等體驗標籤",
    submitLabel: "送出",
  },
  discussionUi: {
    communityRating: "社群評分",
    yourRating: "你的評分",
    noRatings: "尚無評分",
    ratingsCount(count: number) {
      return `${count} 筆評分`;
    },
    saved: "已儲存",
    addTag: "新增標籤",
    addTagPlaceholder: "輸入感受標籤…",
    addTagButton: "新增",
    popularTags: "推薦",
    signInToRate: "登入後評分",
    signInToTag: "登入後即可為感受標籤投票。",
    commentTab: "留言",
    reviewTab: "評論",
    reviewBadge: "評論",
    writeTab: "撰寫",
    previewTab: "預覽",
    previewEmpty: "目前沒有可預覽的內容。",
    reviewPlaceholder: "分享你的實際體驗評論…",
    commentPlaceholder: "發表留言或提出問題…",
    replyPlaceholder(author: string) {
      return `回覆 ${author}…`;
    },
    replyingTo(author: string) {
      return `回覆 ${author}`;
    },
    postComment: "發佈留言",
    saveReview: "儲存評論",
    postReply: "送出回覆",
    replyAction: "回覆",
    editAction: "編輯",
    deleteAction: "刪除",
    confirmDelete: "確認刪除？",
    saveAction: "儲存",
    cancelAction: "取消",
    edited: "已編輯",
    addReaction: "新增表情回應",
    filterAll: "全部",
    filterReviews: "評論",
    filterComments: "留言",
    sortNewest: "最新",
    sortTop: "最熱",
    sortOldest: "最早",
    showMoreReplies(count: number) {
      return `展開其餘 ${count} 則回覆`;
    },
    hideReplies: "收合回覆",
    shortcutHint: "⌘/Ctrl + Enter 快速送出",
    ratingUpdated: "評分已儲存。",
    tagUpdated: "感受標籤已更新。",
    replyPosted: "回覆已送出。",
    commentUpdated: "留言已更新。",
    commentDeleted: "留言已刪除。",
    deleteFailed: "無法刪除該留言。",
    updateFailed: "無法更新該留言。",
    reviewNeedsRating: "請先選擇評分再儲存評論。",
  },
} as const;
