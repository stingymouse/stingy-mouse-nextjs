export const entityDetailZhHant = {
  socialActions: {
    watchLabel: "追蹤",
    watchingLabel: "已追蹤",
    interestLabel: "感興趣",
    interestedLabel: "已感興趣",
    likeLabel: "喜歡",
    likedLabel: "已喜歡",
    tooltipWatch(watching: boolean) {
      return watching ? "停止追蹤這個項目" : "追蹤這個項目";
    },
    tooltipInterest(watching: boolean) {
      return watching
        ? "你對這則消息感興趣——點擊以取消興趣"
        : "表達你對這則消息的興趣;留言也會自動標記為感興趣";
    },
    tooltipLike(liking: boolean) {
      return liking ? "移除你對這個項目的喜歡" : "喜歡這個項目";
    },
    tooltipSignInToWatch: "登入後即可追蹤這個項目",
    tooltipSignInToInterest: "登入後即可表達對這則消息的興趣",
    tooltipSignInToLike: "登入後即可喜歡這個項目",
    errors: {
      watch: "無法更新你的追蹤狀態。",
      interest: "無法更新你的興趣狀態。",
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
