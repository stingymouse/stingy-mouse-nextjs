export const entityDetailZhHant = {
  socialActions: {
    watchLabel: "追蹤",
    watchingLabel: "已追蹤",
    likeLabel: "喜歡",
    likedLabel: "已喜歡",
    tooltipWatch(watching: boolean) {
      return watching ? "停止追蹤這個項目" : "追蹤這個項目";
    },
    tooltipLike(liking: boolean) {
      return liking ? "移除你對這個項目的喜歡" : "喜歡這個項目";
    },
    tooltipSignInToWatch: "登入後即可追蹤這個項目",
    tooltipSignInToLike: "登入後即可喜歡這個項目",
    errors: {
      watch: "無法更新你的追蹤狀態。",
      like: "無法更新你的喜歡狀態。",
    },
  },
  heroStats: {
    tooltip(stat: { kind?: string; label: string; value: string }) {
      const token = (stat.kind ?? stat.label).trim().toLowerCase();
      const value = stat.value.trim();

      if (token.includes("watch")) {
        return `${value} 位使用者正在追蹤`;
      }
      if (token.includes("rating")) {
        return `平均評分：${value}`;
      }
      if (token.includes("comment")) {
        return `${value} 則留言`;
      }
      if (token.includes("view")) {
        return `${value} 次瀏覽`;
      }
      if (token.includes("like")) {
        return `${value} 個喜歡`;
      }
      if (token.includes("review")) {
        return `${value} 則評論`;
      }
      if (token.includes("news")) {
        return `${value} 則相關新聞`;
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
