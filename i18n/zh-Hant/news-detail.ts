export const newsDetailZhHant = {
  page: {
    eyebrow: "新聞詳情",
    discussionEyebrow: "討論",
    discussionBadge: "討論",
    titleFallback: "新聞詳情",
    unpublishedBanner: "此優惠尚未發佈",
    reportIssue: "回報問題",
    descriptionFallback: "這則新聞目前尚無描述內容。",
    noPrice: "N/A",
    noMetricValue: "N/A",
    noImage: "沒有圖片",
    freeShipping: "免運費",
    pricePerUnitLabel: "單價",
    buyQuantityHint(count: number) {
      return `買滿 ${count} 件享此價`;
    },
    occupationEligible(name: string) {
      return `符合條件：${name}`;
    },
    shippingLabel(shipping: string) {
      return `另加運費 ${shipping}`;
    },
    saveLabel(savings: string) {
      return `省下 ${savings}`;
    },
    meta: {
      brand: "品牌",
      item: "商品",
      soldBy: "商家",
      condition: "狀態",
      lastUpdated: "最後更新",
      buyingConditions: "購買條件",
      event: "活動",
      description: "描述",
      postedBy: "發文者",
      unknown: "未知",
      postedOn(created: string) {
        return `發佈於 ${created}`;
      },
      postedSince(created: string) {
        return ` • 發佈於 ${created}`;
      },
    },
    tabs: {
      discussion: "討論",
      analytics: "分析",
    },
    priceLowTags: {
      ninetyDayLow: "90 天最低價",
      allTimeLow: "歷史最低價",
    },
    cta: {
      goToDeal(siteName?: string) {
        return siteName ? `在 ${siteName} 查看詳情` : "查看優惠";
      },
      noOutboundLink: "這則貼文沒有附上外部商家連結。",
    },
  },
  conditions: {
    noExplicitLabel: "這則貼文沒有標示明確的商品狀態。",
    factoryNew: "表示為全新品，貼文中沒有顯示曾被使用或轉手。",
    refurbished: "表示為整新品或翻新品，而非原廠全新庫存。",
    openBox: "表示為開箱品，通常代表包裝已被打開。",
    used: "表示為二手或曾被擁有的商品，而非全新零售庫存。",
    labeledAs(condition: string | null) {
      return `${condition ?? "未知"}，依原始貼文標示的商品狀態。`;
    },
    ymmv: {
      label: "YMMV",
      description: "實際情況可能因門市、帳號、地區或資格不同而有所差異。",
    },
    expired: {
      label: "已過期",
      description: "原本的優惠時段可能已結束，目前價格或庫存可能已與貼文不同。",
    },
  },
  discussion: {
    fallbackUser: "StingyMouse 使用者",
    communityTags: "社群標籤",
    noTags: "這筆優惠目前還沒有任何體驗標籤。",
    experienceFallback(index: number) {
      return `體驗 ${index + 1}`;
    },
    loading: "載入討論中…",
    noFeed: "這筆優惠目前還沒有留言或文字評論。",
    noWrittenReview: "已送出評分，但沒有填寫文字評論。",
    signInCard: "登入後即可留言、儲存評論，並管理你在這筆優惠上的個人體驗標籤。",
    goToLogin: "前往登入",
    composer: {
      title: "你的評分與體驗",
      description: "每個帳號在每筆優惠上只會保留一份評分與一組體驗標籤，但你仍可持續新增留言。",
      placeholder: "留下留言，或加入星等來更新你已儲存的評論",
      helperUpdate: "這會更新你已儲存的評分、評論與體驗標籤。",
      helperComment: "若未選擇星等，這將送出一則新留言；體驗標籤仍會儲存到你的個人資料。",
    },
    messages: {
      needInput: "請先輸入內容、選擇評分，或加入至少一個體驗標籤後再送出。",
      contentTooLong:
        "請縮短內容——留言最多 5,000 個字元，評價最多 2,000 個字元。",
      reviewSaved: "評論已儲存。",
      commentPosted: "留言已發佈。",
      submitFailed: "無法送出你的內容。",
      signInToReact: "登入後即可對留言與評論作出反應。",
      reactionFailed: "無法儲存你的反應。",
    },
  },
  analytics: {
    itemFallback: "商品",
    siteFallback: "商家",
    comparisonTitle: "商品與商家評分比較",
    comparisonDescription: "並排比較這筆優惠中商品與商家的客觀評分。",
    comparisonEmpty: "這筆資料目前沒有可用的評分比較。",
    pricingTitle: "商品價格",
    pricingDescription: "圓點表示已記錄的優惠價格。開啟價格預測後，菱形表示根據歷史價格推算的趨勢。",
    pricingEmpty: "這個商品目前沒有可用的價格分析資料。",
    showAveragePricing: "顯示平均價格",
    showPricePrediction: "顯示價格預測",
    averageLabel: "平均",
    lowestRecordedLabel: "歷史最低價",
    latestPriceLabel: "最新價格",
    priceRecordDetail(store: string, date: string) {
      return `${store} · ${date}`;
    },
    itemRatingLabel: "商品評分",
    siteRatingLabel: "商家評分",
    priceHistoryEyebrow: "價格歷史",
    priceHistoryThroughToday(date: string) {
      return `截至今日（${date}）`;
    },
    trackPricingTitle: "追蹤價格",
    signalReadEyebrow: "信號解讀",
    guidance: {
      noHistory: {
        title: "尚未有足夠的評分紀錄",
        description: "商品或商家的評分紀錄尚不足以提供購買建議。",
      },
      strong: {
        title: "商品與商家皆有強烈正面信號",
        description: "雙方的聲譽皆良好，此優惠看起來較安全、值得考慮。",
      },
      goodItemWeakSeller: {
        title: "商品良好但商家聲譽較弱",
        description: "產品評價不錯，但商家的過往記錄建議更加謹慎。",
      },
      trustedSellerWeakItem: {
        title: "商家可信但商品評價較弱",
        description: "商店看起來很可靠，但商品本身的評價較平淡。",
      },
      weak: {
        title: "雙方信號皆較弱",
        description: "商品與商家看起來皆不夠穩定，這可能不是一個需要急著入手的優惠。",
      },
      mixed: {
        title: "混合的聲譽信號",
        description: "評分處於中等水平，建議在購買前比較價格與近期討論。",
      },
      itemOnly: {
        title: "聲譽與資訊",
        description: "已有商品評價，但此處的商家聲譽仍有限。",
      },
      siteOnly: {
        title: "聲譽與資訊",
        description: "已有商家評價，但商品特有的評分紀錄仍有限。",
      },
    },
  },
  yourPrice: {
    label: "預估",
    includesTaxHint: "含預估稅",
    excludesTaxHint: "+ 稅",
    hoverHint: "游標移至上方檢視明細",
    tooltipTitle: "預估總價",
    tableCaption: "你已關聯的方案與最佳可用方案的價格比較",
    breakdownColumn: "明細",
    yourPriceColumn: "你的價格",
    bestProgramColumn: "最佳方案",
    programRow: "方案",
    dealPriceRow: "優惠價",
    programDiscountRow: "方案折扣",
    shippingRow: "運費",
    estTaxRow: "預估稅費",
    totalPriceRow: "總價",
    noProgram: "尚未關聯方案",
    noBestProgram: "暫無可用方案",
    freeLabel: "免運費",
    waivedTax: "$0.00（免稅）",
    setZipPrompt: "設定郵遞區號",
    changeZip: "變更郵遞區號",
    zipPlaceholder: "5碼郵遞區號",
    applyZip: "套用",
    invalidZip: "請輸入有效的5碼美國郵遞區號。",
    bestDiscountBadge: "已享最佳折扣",
    saveSalesTaxBadge: "省銷售稅",
    saveMoreBadge(amount: string) {
      return `再省 ${amount}`;
    },
    bestAppliedFooter: "你已關聯此優惠可享的最佳方案折扣。",
    switchFooter(programName: string, amount: string) {
      return `關聯 ${programName} 可在此優惠上額外節省 ${amount}。`;
    },
    taxExemptFooter(programName: string) {
      return `關聯 ${programName} 可節省此優惠的預估銷售稅。`;
    },
    noProgramFooter: "此商店或品牌暫未關聯優惠方案。",
    addZipHint: "在使用者設定中加入郵遞區號即可估算銷售稅。",
    howToSignUp: "方案指南",
    managePrograms: "管理我的方案",
    explorePrograms: "探索所有方案",
  },
} as const;
