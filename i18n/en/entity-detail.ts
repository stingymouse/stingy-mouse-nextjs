export const entityDetailEn = {
  socialActions: {
    watchLabel: "Watch",
    watchingLabel: "Watching",
    interestLabel: "I'm interested",
    interestedLabel: "Interested",
    likeLabel: "Like",
    likedLabel: "Liked",
    tooltipWatch(watching: boolean) {
      return watching ? "Stop watching this entity" : "Watch this entity";
    },
    tooltipInterest(watching: boolean) {
      return watching
        ? "You're interested in this news — click to remove your interest"
        : "Express interest in this news; commenting also marks you as interested";
    },
    tooltipLike(liking: boolean) {
      return liking ? "Remove your like from this entity" : "Like this entity";
    },
    tooltipSignInToWatch: "Sign in to watch this entity",
    tooltipSignInToInterest: "Sign in to express interest in this news",
    tooltipSignInToLike: "Sign in to like this entity",
    errors: {
      watch: "We couldn't update your watch state.",
      interest: "We couldn't update your interest.",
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
