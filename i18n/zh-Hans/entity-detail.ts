export const entityDetailZhHans = {
  socialActions: {
    watchLabel: "书签",
    watchingLabel: "已加书签",
    interestLabel: "书签",
    interestedLabel: "已加书签",
    likeLabel: "喜欢",
    likedLabel: "已喜欢",
    tooltipWatch(watching: boolean) {
      return watching ? "移除此书签" : "为此项目加书签";
    },
    tooltipInterest(watching: boolean) {
      return watching
        ? "这则消息已加书签——点击以移除"
        : "为这则消息加书签;留言也会自动加书签";
    },
    tooltipLike(liking: boolean) {
      return liking ? "取消你对此项目的喜欢" : "喜欢此项目";
    },
    tooltipSignInToWatch: "登录后即可为此项目加书签",
    tooltipSignInToInterest: "登录后即可为这则消息加书签",
    tooltipSignInToLike: "登录后即可喜欢此项目",
    errors: {
      watch: "无法更新你的书签。",
      interest: "无法更新你的书签。",
      like: "无法更新你的喜欢状态。",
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
        return `当前有 ${value} 位用户关注此项目。`;
      }
      if (token.includes("interest")) {
        return `当前有 ${value} 位用户对这则消息感兴趣。`;
      }
      if (token.includes("rating")) {
        return count ? `平均评分为 ${value}，共 ${count} 条评分。` : `平均评分为 ${value}。`;
      }
      if (token.includes("comment")) {
        return `当前共有 ${value} 条评论。`;
      }
      if (token.includes("view")) {
        return `当前共有 ${value} 次浏览。`;
      }
      if (token.includes("like")) {
        return `当前有 ${value} 位用户表示喜欢。`;
      }
      if (token.includes("review")) {
        return `当前共有 ${value} 条评价。`;
      }
      if (token.includes("news")) {
        return `当前有 ${value} 条相关新闻。`;
      }

      return `${stat.label}：${value}`;
    },
  },
  reviewComposer: {
    ratingLabel: "评分",
    experienceLabel: "体验",
    experiencePlaceholder: "添加体验标签，例如“发货快”或“性价比高”",
    submitLabel: "提交",
  },
} as const;
