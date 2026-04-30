export const appEn = {
  filterSort: {
    button: "Filter / Sort",
    sort: "Sort",
  },
  notFound: {
    title: "That page hasn't made it over yet.",
    description:
      "The new Next.js frontend is keeping route compatibility with the old app as we migrate it. This page either does not exist or has not been wired up yet.",
    homeCta: "Go home",
    browseCta: "Browse migrated routes",
  },
  staticPages: {
    contact: {
      eyebrow: "Support",
      title: "Contact Us",
      description:
        "The existing contact page is mounted directly into the new app while we migrate the surrounding shell.",
      frameTitle: "Contact Us",
    },
    faq: {
      eyebrow: "Support",
      title: "Frequently Asked Questions",
      description:
        "The FAQ is now available under Next.js while we continue replacing the remaining legacy routes.",
      frameTitle: "FAQ",
    },
    career: {
      eyebrow: "Company",
      title: "Careers",
      description:
        "The existing career content is available here while we decide whether to keep the static page or rebuild it as native Next.js content.",
      frameTitle: "Careers",
    },
  },
  policyShell: {
    centerTitle: "Policy Center",
    lastUpdated: "Last updated:",
    links: {
      privacy: "Privacy Policy",
      terms: "Terms of Use",
      cookies: "Cookies Policy",
    },
  },
  privacy: {
    eyebrow: "Policy",
    title: "Privacy Policy",
    description:
      "A native, readable version of the privacy document for StingyMouse. This replaces the old embedded static page with a layout that is easier to scan on both desktop and mobile.",
    updatedAt: "June 17, 2021",
  },
  cookies: {
    eyebrow: "Policy",
    title: "Cookies Policy",
    description:
      "A simple explanation of how StingyMouse may use cookies and similar technologies to keep the site working and improve the experience.",
    updatedAt: "April 18, 2026",
    whatCookiesAreTitle: "What Cookies Are",
    whatCookiesAreBody:
      "Cookies are small text files stored on your device when you visit a website. They help websites remember information between visits and support functions like login state, preferences, and analytics.",
    howWeUseCookiesTitle: "How We Use Cookies",
    groups: [
      {
        title: "Essential Cookies",
        description:
          "Help core features work, such as sign-in state, security, and basic site functionality.",
      },
      {
        title: "Preference Cookies",
        description:
          "Remember choices like interface preferences so the site feels more consistent on return visits.",
      },
      {
        title: "Analytics Cookies",
        description:
          "May be used to understand traffic, usage patterns, and which parts of the site are most useful.",
      },
    ],
    yourChoicesTitle: "Your Choices",
    yourChoicesBody:
      "Most browsers let you review, block, or delete cookies. If you disable cookies, some features of the site may not work as expected.",
    yourChoicesList: [
      "You can usually manage cookies in your browser settings.",
      "You can clear existing cookies that have already been stored.",
      "You can block future cookies, either generally or site-by-site.",
    ],
    relatedTitle: "Related Information",
    relatedBody:
      "For broader details about how data may be collected, used, or retained, please also review the Privacy Policy.",
  },
  terms: {
    eyebrow: "Policy",
    title: "Terms of Use",
    description:
      "The basic rules for using StingyMouse, contributing content, and interacting with features across the site.",
    updatedAt: "April 18, 2026",
    acceptanceTitle: "Acceptance of These Terms",
    acceptanceBody:
      "By accessing or using StingyMouse, you agree to use the site in a lawful and respectful way. If you do not agree with these terms, you should not use the service.",
    usingServiceTitle: "Using the Service",
    accountTitle: "Accounts",
    accountBody:
      "You are responsible for keeping your login information secure and for activity that happens under your account.",
    eligibilityTitle: "Eligibility",
    eligibilityBody:
      "You should only use the service if you can legally enter into these terms and comply with applicable laws.",
    userContentTitle: "User Content",
    userContentBody:
      "If you submit comments, ratings, requests, reviews, or other content, you keep ownership of your material, but you give StingyMouse permission to display, host, and distribute that content as needed to operate the service.",
    userContentList: [
      "Do not post unlawful, defamatory, abusive, or misleading content.",
      "Do not impersonate another person or misrepresent affiliations.",
      "Do not upload content that violates another party's rights.",
    ],
    prohibitedTitle: "Prohibited Conduct",
    prohibitedBody:
      "You agree not to misuse the site or interfere with other users.",
    prohibitedList: [
      "Attempting unauthorized access to accounts, systems, or data.",
      "Automating scraping or excessive requests that degrade the service.",
      "Posting spam, malware, fraudulent offers, or harmful links.",
    ],
    availabilityTitle: "Availability and Changes",
    availabilityBody:
      "StingyMouse may update, suspend, or remove parts of the site at any time. We may also revise these terms as the product evolves.",
    disclaimerTitle: "Disclaimer",
    disclaimerBody:
      'The service is provided on an "as is" and "as available" basis. We do not guarantee uninterrupted access, complete accuracy, or fitness for any specific purpose.',
    limitationTitle: "Limitation of Liability",
    limitationBody:
      "To the fullest extent permitted by law, StingyMouse is not liable for indirect, incidental, consequential, or special damages arising from your use of the service.",
    contactTitle: "Contact",
    contactBody:
      "Questions about these terms can be directed through the contact options available on the site.",
  },
  analyticsOverview: {
    eyebrow: "Analytics",
    title: "Brand and site analytics",
    description:
      "This footer route now lands on a real analytics index built from the restored StingyMouse dataset, with direct entry into the migrated site and brand analytics pages.",
    popularSites: "Popular Sites",
    popularBrands: "Popular Brands",
    recentViews: "recent views",
    panelDescription:
      "Open the full analytics view for detailed activity, sentiment, and related records.",
    noImage: "N/A",
  },
  valuationOverview: {
    eyebrow: "Valuation",
    title: "Commodity and deal valuation",
    description:
      "This legacy footer route now shows live inflation context alongside real restored deal pricing from the StingyMouse backend.",
    latestCpiSnapshot: "Latest CPI Snapshot",
    cpiUnavailable: "CPI data is not available right now.",
    dealPriceBoard: "Deal Price Board",
    now: "Now",
    before: "Before",
    noPricedNews: "No priced news items are available for valuation right now.",
  },
  request: {
    eyebrow: "Request",
    title: "Request a new site, brand, or item family",
    description:
      "This route now restores the legacy StingyMouse request flow. Signed-in users can submit catalog gaps or other feedback directly to the existing backend.",
    newRequest: "New Request",
    newRequestDescription:
      "Tell us what is missing and include any links, names, or context that would help moderation review it quickly.",
    signInPrompt: "Sign in to submit a request.",
    openLogin: "Open login",
    typeLabel: "Type of request",
    typeRequired: "Choose a request type.",
    brandLabel: "Brand",
    brandRequired: "Choose the brand this item family belongs to.",
    brandPlaceholder: "Search brand",
    brandLinkedPrefix: "Linked brand: ",
    searching: "Searching...",
    typeMoreToSearch: "Type at least 3 characters to search.",
    descriptionLabel: "Description",
    descriptionRequired: "Add some request details.",
    descriptionPlaceholder:
      "Include names, URLs, screenshots, or any details that would help review the request. Markdown is supported.",
    submit: "Submit Request",
    recentRequests: "Your Recent Requests",
    recentRequestsDescription:
      "This mirrors the old personal request history, including completion state and reviewer feedback.",
    historyLoadError: "We couldn't load your prior requests.",
    submitSuccess: "Request submitted. We will review it shortly.",
    submitError: "We couldn't submit that request.",
    emptySignedIn: "No requests have been submitted yet.",
    emptySignedOut: "Sign in to view your request history.",
    columns: {
      type: "Type",
      status: "Status",
      description: "Description",
      reviewer: "Reviewer",
    },
    unknown: "Unknown",
    completed: "Completed",
    inReview: "In review",
    noDescription: "No description provided.",
    noReviewerComment: "No reviewer comment yet.",
    typeOptions: [
      { value: "site", label: "Add a Site / Store" },
      { value: "brand", label: "Add a Brand" },
      { value: "family", label: "Add an Item Family" },
      { value: "others", label: "Others" },
    ],
  },
  itemSave: {
    eyebrow: "Items",
    title: "Add Item",
    updateTitle: "Update Item",
    createDescription:
      "Add a catalog item with its brand, family, release details, media, and reference links from one review-ready flow.",
    updateDescription:
      "Update an existing item while keeping its brand, family, media, and reference links current.",
    signInPrompt: "Sign in to submit an item.",
    openLogin: "Open login",
    loadError: "We couldn't load this item form.",
    uploadTypeError: "Only image uploads are supported here.",
    uploadSizeError: "Each image must be smaller than 5MB.",
    uploadUrlError: "We couldn't get upload URLs for the selected images.",
    submitSuccess: "Item submitted for review.",
    updateSuccess: "Item updated.",
    submitError: "We couldn't submit this item.",
    searching: "Searching...",
    typeMoreToSearch: "Type at least 3 characters to search.",
    steps: {
      details: "Details",
      preview: "Preview",
      done: "Done",
    },
    sections: {
      basics: "Basic Info",
      associations: "Associations",
      media: "Images",
      resources: "Resources",
    },
    fields: {
      nameLabel: "Item name",
      namePlaceholder: "Item name",
      ratingLabel: "Starting rating",
      yearLabel: "Release year",
      yearPlaceholder: "2024",
      modelLabel: "Model number",
      modelPlaceholder: "Model number",
      scrapingLabel: "Allow scraping",
      barcodeTypeLabel: "Barcode type",
      barcodeTypePlaceholder: "Choose a barcode type",
      barcodeLabel: "Barcode",
      barcodePlaceholder: "Barcode",
      descriptionLabel: "Description",
      descriptionPlaceholder:
        "Summarize the item, its notable specs, and anything shoppers should know. Markdown is supported.",
      brandLabel: "Brand",
      brandPlaceholder: "Search brands",
      familyLabel: "Product family",
      familyPlaceholder: "Choose a product family",
      mediaLabel: "Item images",
      mediaHint:
        "Add screenshots or product images. Existing images stay attached unless you remove them.",
      uploadButton: "Add image",
      resourceTitleLabel: "Resource title",
      resourceTitlePlaceholder: "Title or short description",
      resourceLinkLabel: "Resource link",
      resourceLinkPlaceholder: "https://...",
    },
    validation: {
      nameRequired: "An item name is required.",
      ratingRequired: "A starting rating is required.",
      yearRequired: "A release year is required.",
      yearInvalid: "Enter a valid release year.",
      modelRequired: "A model number is required.",
      brandRequired: "Choose a brand.",
      familyRequired: "Choose a product family.",
      descriptionRequired: "Add a description.",
      resourceTitleRequired: "Add a resource title.",
      resourceLinkRequired: "Add a resource link.",
      resourceLinkInvalid: "Enter a valid resource URL.",
    },
    actions: {
      next: "Next",
      previous: "Previous",
      submit: "Submit for Review",
      update: "Save Changes",
      addAnother: "Add Another Item",
      browseItems: "Browse Items",
      viewItem: "View Item",
      requestBrand: "Request a new brand",
      requestFamily: "Request a new family",
      addResource: "Add Resource",
    },
    preview: {
      untitled: "Untitled item",
      untitledResource: "Untitled resource",
      noDescription: "No description provided.",
      noImages: "No images added yet.",
      noResources: "No resources added yet.",
    },
    completion: {
      title: "Item sent for review",
      description:
        "Your item submission is now in the moderation queue. You can add another item, browse the catalog, or open the item page when an ID is available.",
    },
  },
  entityCreate: {
    eyebrow: "Add",
    title: "Add Something New",
    description:
      "Use one shared workspace to post news, share events, send requests, and later add catalog entries without bouncing between separate routes.",
    tabs: {
      news: "Post News",
      item: "Add Item",
      event: "Share Event",
      request: "Send Request",
    },
    item: {
      title: "Add Item",
      description:
        "The item composer has not been migrated yet, but this tab reserves its final place in the unified add flow.",
      notes: [
        "This route will replace the old standalone item-save flow.",
        "Brand, family, and pricing setup still need to be ported from legacy.",
        "Posting news, sharing events, and sending requests are already live from this shared page.",
      ],
    },
  },
  newsSave: {
    eyebrow: "News",
    createTitle: "Post News",
    updateTitle: "Update News",
    createDescription:
      "Share a deal, restock, or product update for review. This restores the legacy user news-post flow inside the Next.js app.",
    updateDescription:
      "Update a previously submitted news post and keep its linked item, site, pricing, and media current.",
    signInPrompt: "Sign in to submit news.",
    openLogin: "Open login",
    helperTitle: "Before you post",
    helperDescription:
      "Link the post to the correct site and item so it shows up in the right detail pages. If this news should be attached to an event, share the event first and then come back here.",
    createEvent: "Share Event",
    loadError: "We couldn't load this news form.",
    uploadTypeError: "Only image uploads are supported here.",
    uploadSizeError: "Each image must be smaller than 5MB.",
    uploadUrlError: "We couldn't get upload URLs for the selected images.",
    submitSuccess: "News submitted for review.",
    updateSuccess: "News updated.",
    submitError: "We couldn't submit this news.",
    searching: "Searching...",
    typeMoreToSearch: "Type at least 3 characters to search.",
    steps: {
      details: "Details",
      preview: "Preview",
      done: "Done",
    },
    uploadButton: "Add image",
    uploadHint:
      "Add screenshots or product images. Existing images stay attached unless you remove them.",
    sections: {
      basics: "Basic Info",
      associations: "Associations",
      timing: "Timing",
      extras: "Extra Context",
    },
    fields: {
      titleLabel: "Title",
      titlePlaceholder: "Deal title",
      linkLabel: "Link",
      linkPlaceholder: "https://...",
      priceLabel: "Price",
      shippingLabel: "Shipping",
      formalPriceLabel: "Original price",
      formalShippingLabel: "Original shipping",
      ratingLabel: "Your rating",
      conditionLabel: "Condition",
      buyingConditionLabel: "Special Occupation",
      buyingConditionPlaceholder: "Select one or more occupations",
      siteLabel: "Site",
      sitePlaceholder: "Search sites",
      itemLabel: "Item",
      itemPlaceholder: "Search items",
      eventLabel: "Event",
      eventPlaceholder: "Search events",
      timedLabel: "This is time-limited",
      startLabel: "Start time",
      endLabel: "End time",
      ymmvLabel: "YMMV",
      incentiveAmountLabel: "Incentive amount",
      incentiveInfoLabel: "Incentive details",
      incentiveInfoPlaceholder: "Explain cashback, gift card, or rebate details",
      descriptionLabel: "Description",
      descriptionPlaceholder:
        "Summarize the deal, important terms, and anything people should know. Markdown is supported.",
      imagesLabel: "Images",
    },
    validation: {
      titleRequired: "A title is required.",
      linkRequired: "A link is required.",
      linkInvalid: "Enter a valid URL.",
      priceRequired: "Price is required.",
      shippingRequired: "Shipping is required.",
      ratingRequired: "Rating is required.",
      conditionRequired: "Choose a condition.",
      siteRequired: "Choose a site.",
      itemRequired: "Choose an item.",
      startRequired: "Start time is required.",
      endRequired: "End time is required.",
      endAfterStart: "End time must be after the start time.",
      descriptionRequired: "Add a description.",
    },
    actions: {
      next: "Next",
      previous: "Previous",
      submit: "Submit for Review",
      create: "Submit for Review",
      update: "Save Changes",
      addAnother: "Post Another News",
      browseNews: "Browse News",
      viewNews: "View News",
    },
    preview: {
      untitled: "Untitled news post",
      none: "—",
      enabled: "Yes",
      disabled: "No",
      noDescription: "No description provided.",
      noImages: "No images added yet.",
    },
    completion: {
      title: "News sent for review",
      description:
        "Your news post is now in the moderation queue. You can post another one, browse the feed, or open the detail page when an ID is available.",
    },
  },
  search: {
    eyebrow: "Search",
    title: "Search StingyMouse",
    description: "Enter at least {minimum} characters to search across news, items, sites, and brands.",
    intro:
      "The legacy search route is live again. Once you enter a longer keyword, this page will query all four result groups directly from the existing backend.",
    resultsTitle: 'Results for "{keyword}"',
    resultsDescription:
      "The old tabbed search experience is back in Next.js, using the existing StingyMouse search endpoints.",
    tabs: {
      news: "News",
      items: "Items",
      sites: "Sites",
      brands: "Brands",
    },
    sortBy: "Sort by:",
    bestMatch: "Best Match",
    recency: "Recency",
    popularity: "Popularity",
    updates: "Auto posted",
    on: "Shown",
    off: "Hidden",
    results: "results",
    page: "Page",
    of: "of",
    previous: "Previous",
    next: "Next",
    noImage: "No image",
    shipping: "Shipping",
    noMatchingNews: "No matching news records were found.",
    noMatchingItems: "No matching items were found.",
    noMatchingSites: "No matching sites were found.",
    noMatchingBrands: "No matching brands were found.",
    stingyMouse: "StingyMouse",
  },
  listing: {
    filterSortButton: "Filter / Sort",
    compatibilityEyebrow: "Legacy Route Compatibility",
    page: "Page",
    of: "of",
    previous: "Previous",
    next: "Next",
    backendMissing:
      "The route is migrated, but the backend origin is not configured in this project yet.",
    noImageLabel: "StingyMouse",
    interactions: "interactions",
    detailDescription:
      "This page keeps the old URL shape while moving the {plural} experience into the Next.js App Router.",
    noData: "No {plural} came back from the backend for this view yet.",
    defaultDescription:
      "This {singular} is now rendering through the new Next.js page shell.",
  },
  itemList: {
    eyebrow: "Items",
    title: "Browse the item catalog",
    noData: "No items came back from the backend for this view yet.",
    backendMissing:
      "The item route is migrated, but the backend origin is not configured in this project yet.",
    openDescription:
      "Open this item to view pricing analytics, latest deal news, and related brand context from the Nest backend.",
    rating: "Rating",
    activity: "Activity",
    brandFilterLabel: "Brand Filter",
    brandFilterPlaceholder: "Type 3+ letters to search brands",
    brandFilterHint: "Enter at least 3 characters.",
    brandFilterLoading: "Searching brands…",
    brandFilterEmpty: "No matching brands found.",
    brandFilterClear: "Clear",
  },
  siteList: {
    eyebrow: "Sites",
    title: "Browse stores and site profiles",
    noData: "No sites came back from the backend for this view yet.",
    backendMissing:
      "The site route is migrated, but the backend origin is not configured in this project yet.",
    site: "Site",
    openDescription:
      "Open the site profile for related news, activity, and analytics.",
  },
  brandList: {
    eyebrow: "Brands",
    title: "Explore the brand directory",
    noData: "No brands came back from the backend for this view yet.",
    backendMissing:
      "The brand route is migrated, but the backend origin is not configured in this project yet.",
    brand: "Brand",
    openDescription:
      "Open the brand profile for product families, related items, and community signals.",
  },
  aboutUs: {
    eyebrow: "Company",
    title: "Who we are and what StingyMouse is building.",
    intro: [
      "StingyMouse is built around one simple idea: buying gets better when people can see more context. We want shoppers to understand pricing, brands, stores, and signals around products before they commit.",
      "The platform combines discovery, comparison, and community-driven information so people can move from impulse buying toward informed buying with more confidence.",
    ],
    imageAlt: "About StingyMouse",
    statsEyebrow: "By The Numbers",
    statsTitle: "StingyMouse at a glance",
    statsDescription:
      "The original about page leaned on milestones and inventory scale. We kept that spirit here but presented it in a clearer, more editorial format.",
    stats: [
      { label: "Year Founded", value: "2018" },
      { label: "Active Users", value: "10k+" },
      { label: "News / Deals", value: "1000+" },
      { label: "Items / Commodity", value: "6000+" },
      { label: "Brands / Maker", value: "200+" },
      { label: "Site / Store", value: "100+" },
    ],
    cultureAlt: "StingyMouse culture",
    valuesEyebrow: "Company Values",
    valuesTitle: "Principles that shape the product",
    valuesDescription:
      "These ideas were already present in the legacy page. The new version turns them into a cleaner grid so they scan well on mobile and desktop without feeling like a static document.",
    values: [
      {
        title: "Customers First",
        text: "We make decisions around usefulness, trust, and clarity so people can actually make better buying decisions.",
      },
      {
        title: "Team on a Mission",
        text: "The product works best when research, community, and design move together toward the same goal.",
      },
      {
        title: "Think Big",
        text: "We aim beyond simple deal aggregation and toward a richer platform for comparison, history, and context.",
      },
      {
        title: "Act with Integrity",
        text: "Transparent data, honest tradeoffs, and straightforward communication are part of the product experience.",
      },
      {
        title: "Make a Difference Every Day",
        text: "Small improvements in trust, insight, and usability compound into better decisions for every visit.",
      },
    ],
    careersEyebrow: "Careers",
    careersTitle: "Join us. We're hiring.",
    careersDescription:
      "If you're looking for the challenge of an ambitious product with room to shape how people research purchases online, this is where we can keep growing the platform.",
    careersAlt: "We're hiring",
    careersPrimary: "Explore Careers",
    careersSecondary: "See Available Positions",
  },
  mission: {
    eyebrow: "Our Mission",
    title: "Empowering you at tomorrow's purchase.",
    intro: [
      "StingyMouse exists to make purchase decisions less opaque. We want people to see what is changing, what is worth comparing, and where confidence should come from before they spend.",
      "The goal is not just saving money. It is giving people better decision intelligence around items, brands, and sites in one place.",
    ],
    primaryCta: "Learn More About Us",
    secondaryCta: "Explore Use Cases",
    heroAlt: "Mission illustration",
    visionAlt: "StingyMouse product concept",
    visionEyebrow: "Our Vision",
    visionTitle: "Bringing buyer and seller together with more context",
    vision: [
      "The legacy mission page talked about a unified platform for modern purchase and analysis. That idea still works. Whether someone is watching prices, comparing inventory, evaluating brands, or sharing experience, the product should make those decisions more visible and less fragmented.",
      "A better buying experience comes from clearer signals, broader comparison, and a stronger feedback loop between data and community.",
    ],
    valueEyebrow: "Our Value",
    valueTitle: "What the product should unlock for people",
    values: [
      {
        title: "More Elasticity",
        text: "A fuller history makes it easier to understand price movement, store variation, and similar alternatives.",
      },
      {
        title: "More Insights",
        text: "A useful buying platform should do more than list products. It should provide context people can actually act on.",
      },
      {
        title: "More Transparency",
        text: "Comparing products, stores, and brands from multiple angles gives people more confidence before they buy.",
      },
    ],
  },
} as const;
