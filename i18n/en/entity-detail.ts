export const entityDetailEn = {
  socialActions: {
    watchLabel: "Watch",
    watchingLabel: "Watched",
    bookmarkLabel: "Bookmark",
    bookmarkedLabel: "Bookmarked",
    interestLabel: "Like",
    interestedLabel: "Liked",
    likeLabel: "Like",
    likedLabel: "Liked",
    tooltipWatch(watching: boolean) {
      return watching ? "Manage this watched item" : "Watch this item";
    },
    tooltipBookmark(watching: boolean) {
      return watching ? "Remove this bookmark" : "Bookmark this entity";
    },
    tooltipInterest(liking: boolean) {
      return liking ? "Remove your like from this news" : "Like this news";
    },
    tooltipLike(liking: boolean) {
      return liking ? "Remove your like from this news" : "Like this news";
    },
    tooltipSignInToWatch: "Sign in to watch this item",
    tooltipSignInToBookmark: "Sign in to bookmark this entity",
    tooltipSignInToInterest: "Sign in to like this news",
    tooltipSignInToLike: "Sign in to like this news",
    errors: {
      watch: "We couldn't update your watch.",
      bookmark: "We couldn't update your bookmark.",
      interest: "We couldn't update your like.",
      like: "We couldn't update your like.",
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
        return `${value} users have bookmarked this entity.`;
      }
      if (token.includes("watch")) {
        return `${value} users are currently watching this item.`;
      }
      if (token.includes("interest")) {
        return `${value} users are interested in this news.`;
      }
      if (token.includes("rating")) {
        return count ? `Average rating: ${value} based on ${count} ratings.` : `Average rating: ${value}.`;
      }
      if (token.includes("comment")) {
        return `${value} comments have been posted.`;
      }
      if (token.includes("view")) {
        return `${value} total views.`;
      }
      if (token.includes("like")) {
        return `${value} users have liked this news.`;
      }
      if (token.includes("review")) {
        return `${value} reviews have been submitted.`;
      }
      if (token.includes("news")) {
        return `${value} related news items are available.`;
      }

      return `${stat.label}: ${value}`;
    },
  },
  reviewComposer: {
    ratingLabel: "Rating",
    experienceLabel: "Experience",
    experiencePlaceholder: "Add experience like Fast Shipping or Great Value",
    submitLabel: "Submit",
  },
} as const;
