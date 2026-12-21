export const entityDetailZhHant = {
  socialActions: {
    watchLabel: "書籤",
    watchingLabel: "已加書籤",
    interestLabel: "書籤",
    interestedLabel: "已加書籤",
    likeLabel: "喜歡",
    likedLabel: "已喜歡",
    tooltipWatch(watching: boolean) {
      return watching ? "移除此書籤" : "為此項目加書籤";
    },
    tooltipInterest(watching: boolean) {
      return watching
        ? "這則消息已加書籤——點擊以移除"
        : "為這則消息加書籤;留言也會自動加書籤";
    },
    tooltipLike(liking: boolean) {
      return liking ? "移除你對這個項目的喜歡" : "喜歡這個項目";
    },
    tooltipSignInToWatch: "登入後即可為此項目加書籤",
    tooltipSignInToInterest: "登入後即可為這則消息加書籤",
    tooltipSignInToLike: "登入後即可喜歡這個項目",
    errors: {
      watch: "無法更新你的書籤。",
      interest: "無法更新你的書籤。",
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
        return `目前有 ${value} 位使用者表示喜歡。`;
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
} as const;
