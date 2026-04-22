export const newsDetailZhHant = {
  page: {
    eyebrow: "新聞詳情",
    titleFallback: "新聞詳情",
    descriptionFallbackHtml: "<p>這則新聞目前尚無描述內容。</p>",
    noPrice: "N/A",
    noMetricValue: "N/A",
    noImage: "沒有圖片",
    freeShipping: "免運費",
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
    cta: {
      goToDeal: "前往優惠頁面",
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
      reviewSaved: "評論已儲存。",
      commentPosted: "留言已發佈。",
      submitFailed: "無法送出你的內容。",
      signInToReact: "登入後即可對留言與評論作出反應。",
      reactionFailed: "無法儲存你的反應。",
    },
  },
  analytics: {
    eyebrow: "分析",
    title: "優惠表現與相關活動。",
    itemFallback: "商品",
    siteFallback: "商家",
    comparisonTitle: "商品與商家評分比較",
    comparisonDescription: "並排比較這筆優惠中商品與商家的客觀評分。",
    comparisonEmpty: "這筆資料目前沒有可用的評分比較。",
    recentTitle: "商家近期新聞更新",
    recentDescription: "點擊長條即可直接前往相關新聞詳情頁。",
    recentEmpty: "後端目前尚未回傳商家的近期新聞資料。",
    pricingTitle: "商品價格",
    pricingDescription: "歷史優惠價格，包含舊版平均線與價格預測切換。",
    pricingEmpty: "這個商品目前沒有可用的價格分析資料。",
    showAveragePricing: "顯示平均價格",
    showPricePrediction: "顯示價格預測",
    averageLabel: "平均",
    unknownDate: "未知",
  },
} as const;
