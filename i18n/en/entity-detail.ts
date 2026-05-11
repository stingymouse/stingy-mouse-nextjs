export const entityDetailEn = {
  socialActions: {
    watchLabel: "Watch",
    watchingLabel: "Watching",
    likeLabel: "Like",
    likedLabel: "Liked",
    tooltipWatch(watching: boolean) {
      return watching ? "Stop watching this entity" : "Watch this entity";
    },
    tooltipLike(liking: boolean) {
      return liking ? "Remove your like from this entity" : "Like this entity";
    },
    tooltipSignInToWatch: "Sign in to watch this entity",
    tooltipSignInToLike: "Sign in to like this entity",
    errors: {
      watch: "We couldn't update your watch state.",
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

      if (token.includes("watch")) {
        return `${value} users are currently watching this item.`;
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
        return `${value} users have liked this item.`;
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
