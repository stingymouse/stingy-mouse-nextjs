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
    tooltip(stat: { kind?: string; label: string; value: string }) {
      const token = (stat.kind ?? stat.label).trim().toLowerCase();
      const value = stat.value.trim();

      if (token.includes("watch")) {
        return `${value} users watching`;
      }
      if (token.includes("rating")) {
        return `Average rating: ${value}`;
      }
      if (token.includes("comment")) {
        return `${value} comments`;
      }
      if (token.includes("view")) {
        return `${value} views`;
      }
      if (token.includes("like")) {
        return `${value} likes`;
      }
      if (token.includes("review")) {
        return `${value} reviews`;
      }
      if (token.includes("news")) {
        return `${value} related news items`;
      }

      return `${value} ${stat.label}`;
    },
  },
  reviewComposer: {
    ratingLabel: "Rating",
    experienceLabel: "Experience",
    experiencePlaceholder: "Add experience like Fast Shipping or Great Value",
    submitLabel: "Submit",
  },
} as const;
