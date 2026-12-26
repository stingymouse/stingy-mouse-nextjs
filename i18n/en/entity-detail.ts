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
  discussionUi: {
    communityRating: "Community rating",
    yourRating: "Your rating",
    noRatings: "No ratings yet",
    ratingsCount(count: number) {
      return count === 1 ? "1 rating" : `${count} ratings`;
    },
    saved: "Saved",
    addTag: "Add tag",
    addTagPlaceholder: "Type a feeling tag…",
    addTagButton: "Add",
    popularTags: "Suggested",
    signInToRate: "Sign in to rate",
    signInToTag: "Sign in to vote on feeling tags.",
    commentTab: "Comment",
    reviewTab: "Review",
    reviewBadge: "Review",
    writeTab: "Write",
    previewTab: "Preview",
    previewEmpty: "Nothing to preview yet.",
    reviewPlaceholder: "Share your hands-on review…",
    commentPlaceholder: "Add a comment or ask a question…",
    replyPlaceholder(author: string) {
      return `Reply to ${author}…`;
    },
    replyingTo(author: string) {
      return `Replying to ${author}`;
    },
    postComment: "Post comment",
    saveReview: "Save review",
    postReply: "Post reply",
    replyAction: "Reply",
    editAction: "Edit",
    deleteAction: "Delete",
    confirmDelete: "Delete?",
    saveAction: "Save",
    cancelAction: "Cancel",
    edited: "Edited",
    addReaction: "Add reaction",
    filterAll: "All",
    filterReviews: "Reviews",
    filterComments: "Comments",
    sortNewest: "Newest",
    sortTop: "Top",
    sortOldest: "Oldest",
    showMoreReplies(count: number) {
      return count === 1 ? "Show 1 more reply" : `Show ${count} more replies`;
    },
    hideReplies: "Show fewer replies",
    shortcutHint: "⌘/Ctrl + Enter to submit",
    ratingUpdated: "Rating saved.",
    tagUpdated: "Feeling tag updated.",
    replyPosted: "Reply posted.",
    commentUpdated: "Comment updated.",
    commentDeleted: "Comment deleted.",
    deleteFailed: "We couldn't delete that comment.",
    updateFailed: "We couldn't update that comment.",
    reviewNeedsRating: "Choose a rating first to save a review.",
  },
} as const;
