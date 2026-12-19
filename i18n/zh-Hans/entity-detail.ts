export const entityDetailZhHans = {
  socialActions: {
    watchLabel: "关注",
    watchingLabel: "已关注",
    interestLabel: "感兴趣",
    interestedLabel: "已感兴趣",
    likeLabel: "喜欢",
    likedLabel: "已喜欢",
    tooltipWatch(watching: boolean) {
      return watching ? "取消关注此项目" : "关注此项目";
    },
    tooltipInterest(watching: boolean) {
      return watching
        ? "你对这则消息感兴趣——点击以取消兴趣"
        : "表达你对这则消息的兴趣;留言也会自动标记为感兴趣";
    },
    tooltipLike(liking: boolean) {
      return liking ? "取消你对此项目的喜欢" : "喜欢此项目";
    },
    tooltipSignInToWatch: "登录后即可关注此项目",
    tooltipSignInToInterest: "登录后即可表达对这则消息的兴趣",
    tooltipSignInToLike: "登录后即可喜欢此项目",
    errors: {
      watch: "无法更新你的关注状态。",
      interest: "无法更新你的兴趣状态。",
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
