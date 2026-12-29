export const newsDetailEn = {
  page: {
    eyebrow: "News Detail",
    discussionEyebrow: "Discussion",
    discussionBadge: "Discussion",
    titleFallback: "News detail",
    unpublishedBanner: "This news is unpublished",
    reportIssue: "Report issue",
    descriptionFallback: "No description is available for this news item yet.",
    noPrice: "N/A",
    noMetricValue: "N/A",
    noImage: "No image",
    freeShipping: "Free shipping",
    pricePerUnitLabel: "Price per unit",
    buyQuantityHint(count: number) {
      return `Buy ${count}+`;
    },
    occupationEligible(name: string) {
      return `Eligible — ${name}`;
    },
    shippingLabel(shipping: string) {
      return `+ ${shipping} shipping`;
    },
    saveLabel(savings: string) {
      return `Save ${savings}`;
    },
    meta: {
      brand: "Brand",
      item: "Item",
      soldBy: "Sold By",
      condition: "Condition",
      lastUpdated: "Last Updated",
      buyingConditions: "Buying Conditions",
      event: "Event",
      description: "Description",
      postedBy: "Posted By",
      unknown: "Unknown",
      postedOn(created: string) {
        return `Posted ${created}`;
      },
      postedSince(created: string) {
        return ` • posted ${created}`;
      },
    },
    tabs: {
      discussion: "Discussion",
      analytics: "Analytics",
    },
    priceLowTags: {
      ninetyDayLow: "90-day low",
      allTimeLow: "All-time low",
    },
    cta: {
      goToDeal(siteName?: string) {
        return siteName ? `See the detail at ${siteName}` : "See the deal";
      },
      noOutboundLink: "No outbound merchant link is attached to this post.",
    },
  },
  conditions: {
    noExplicitLabel: "No explicit condition label is attached to this post.",
    factoryNew: "Factory-new inventory with no prior ownership noted on the post.",
    refurbished: "Refurbished or restored inventory rather than factory-fresh stock.",
    openBox: "Open-box inventory, usually with packaging already opened.",
    used: "Previously owned inventory rather than new retail stock.",
    labeledAs(condition: string | null) {
      return `${condition ?? "Unknown"} inventory as labeled on the original post.`;
    },
    ymmv: {
      label: "YMMV",
      description:
        "Your mileage may vary. Availability, pricing, or eligibility may differ by store, account, or location.",
    },
    expired: {
      label: "Expired",
      description:
        "The original deal window has likely ended, so pricing or availability may no longer match the post.",
    },
  },
  discussion: {
    fallbackUser: "StingyMouse User",
    communityTags: "Community tags",
    noTags: "No experience tags have been recorded for this deal yet.",
    experienceFallback(index: number) {
      return `Experience ${index + 1}`;
    },
    loading: "Loading discussion…",
    noFeed: "No comments or written reviews have been posted for this deal yet.",
    noWrittenReview: "Rating submitted without written review.",
    signInCard:
      "Sign in to post comments, save a review, and manage your personal tags on this deal.",
    goToLogin: "Go to Login",
    composer: {
      title: "Your rating and experience",
      description:
        "Each account keeps one saved rating and one set of experience selections for this deal. You can still post new comments whenever you want.",
      placeholder: "Add a comment, or include stars to update your saved review",
      helperUpdate:
        "This will update your saved rating, review, and experience selections.",
      helperComment:
        "Without stars, this will post a new comment. Experience selections are still saved to your profile.",
    },
    messages: {
      needInput:
        "Add a note, select a rating, or choose an experience tag before submitting.",
      contentTooLong:
        "Please shorten your note — comments are limited to 5,000 characters and reviews to 2,000.",
      reviewSaved: "Review saved.",
      commentPosted: "Comment posted.",
      submitFailed: "We couldn't submit your note.",
      signInToReact: "Sign in to react to comments and reviews.",
      reactionFailed: "We couldn't save your reaction.",
    },
  },
  analytics: {
    itemFallback: "Item",
    siteFallback: "Site",
    comparisonTitle: "Item vs Site Rating Comparison",
    comparisonDescription: "Compare objective item and site ratings side by side for this deal.",
    comparisonEmpty: "Rating comparison is not available for this record yet.",
    pricingTitle: "Item Pricing",
    pricingDescription:
      "Circles mark recorded deal prices. Diamonds show the fitted trend when price prediction is on.",
    pricingEmpty: "Pricing analytics are not available for this item yet.",
    showAveragePricing: "Show average pricing",
    showPricePrediction: "Show price prediction",
    averageLabel: "Average",
    lowestRecordedLabel: "Lowest recorded",
    latestPriceLabel: "Latest price",
    priceRecordDetail(store: string, date: string) {
      return `${store} · ${date}`;
    },
    itemRatingLabel: "Item rating",
    siteRatingLabel: "Site rating",
    priceHistoryEyebrow: "Price History",
    priceHistoryThroughToday(date: string) {
      return `Through today (${date})`;
    },
    trackPricingTitle: "Track Pricing",
    signalReadEyebrow: "Signal Read",
    guidance: {
      noHistory: {
        title: "Not enough rating history yet",
        description: "There is not enough item or seller feedback yet to give a buying signal.",
      },
      strong: {
        title: "Strong signals from both item and seller",
        description: "Both reputations look solid, so this deal appears safer to consider.",
      },
      goodItemWeakSeller: {
        title: "Good item, weaker seller reputation",
        description: "The product looks well regarded, but the store track record suggests more caution.",
      },
      trustedSellerWeakItem: {
        title: "Trusted seller, weaker item sentiment",
        description: "The store looks reliable, but the item itself has softer feedback.",
      },
      weak: {
        title: "Weak signals across both sides",
        description: "Both the item and seller look shaky, so this may not be the deal to rush into.",
      },
      mixed: {
        title: "Mixed reputation signals",
        description: "The ratings are in the middle, so compare price and recent discussion before buying.",
      },
      itemOnly: {
        title: "Reputation and Leads",
        description: "Item feedback is available, but seller reputation is still limited here.",
      },
      siteOnly: {
        title: "Reputation and Leads",
        description: "Seller feedback is available, but item-specific rating history is still limited.",
      },
    },
  },
  yourPrice: {
    label: "Est.",
    includesTaxHint: "incl. tax",
    excludesTaxHint: "+ tax",
    hoverHint: "Hover for price breakdown",
    tooltipTitle: "Price estimate",
    tableCaption: "Price comparison between your associated programs and the best available program",
    breakdownColumn: "Breakdown",
    yourPriceColumn: "Your price",
    bestProgramColumn: "Best program",
    programRow: "Program",
    dealPriceRow: "Deal price",
    programDiscountRow: "Discount",
    shippingRow: "Shipping",
    estTaxRow: "Est. tax",
    totalPriceRow: "Total",
    noProgram: "None",
    noBestProgram: "None found",
    freeLabel: "Free",
    waivedTax: "$0.00 (waived)",
    setZipPrompt: "Set ZIP",
    changeZip: "Change ZIP",
    zipPlaceholder: "5-digit ZIP",
    applyZip: "Apply",
    invalidZip: "Enter a valid 5-digit US ZIP code.",
    bestDiscountBadge: "Best applied",
    saveSalesTaxBadge: "Saves sales tax",
    saveMoreBadge(amount: string) {
      return `Save ${amount} more`;
    },
    bestAppliedFooter: "Best program discount is already applied.",
    switchFooter(programName: string, amount: string) {
      return `Add ${programName} to save ${amount} more.`;
    },
    taxExemptFooter(programName: string) {
      return `Add ${programName} to save estimated sales tax.`;
    },
    noProgramFooter: "No store or brand program linked yet.",
    addZipHint: "Set ZIP in User Settings for tax.",
    howToSignUp: "Program guide",
    managePrograms: "Manage programs",
    explorePrograms: "Explore programs",
  },
} as const;
