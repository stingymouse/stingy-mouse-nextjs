export const newsDetailZhHans = {
  page: {
    eyebrow: "新闻详情",
    discussionEyebrow: "讨论",
    discussionBadge: "讨论",
    titleFallback: "新闻详情",
    unpublishedBanner: "此优惠尚未发布",
    reportIssue: "反馈问题",
    descriptionFallback: "此新闻目前暂无描述内容。",
    noPrice: "N/A",
    noMetricValue: "N/A",
    noImage: "暂无图片",
    freeShipping: "免运费",
    pricePerUnitLabel: "单价",
    buyQuantityHint(count: number) {
      return `买满 ${count} 件享此价`;
    },
    occupationEligible(name: string) {
      return `符合条件：${name}`;
    },
    shippingLabel(shipping: string) {
      return `另加运费 ${shipping}`;
    },
    saveLabel(savings: string) {
      return `节省 ${savings}`;
    },
    meta: {
      brand: "品牌",
      item: "商品",
      soldBy: "商家",
      condition: "成色状态",
      lastUpdated: "最后更新",
      buyingConditions: "购买条件",
      event: "活动",
      description: "描述",
      postedBy: "发布者",
      unknown: "未知",
      postedOn(created: string) {
        return `发布于 ${created}`;
      },
      postedSince(created: string) {
        return ` • 发布于 ${created}`;
      },
    },
    tabs: {
      discussion: "讨论",
      analytics: "分析",
    },
    priceLowTags: {
      ninetyDayLow: "90 天最低价",
      allTimeLow: "历史最低价",
    },
    cta: {
      goToDeal(siteName?: string) {
        return siteName ? `在 ${siteName} 查看详情` : "查看优惠";
      },
      noOutboundLink: "此帖子未附带外部商家链接。",
    },
  },
  conditions: {
    noExplicitLabel: "此帖子未标注明确的商品成色状态。",
    factoryNew: "表示为全新原厂库存，帖子中未显示曾被使用或转手。",
    refurbished: "表示为翻新品或官翻库存，而非原厂全新商品。",
    openBox: "表示为开箱品，通常说明外包装已被打开。",
    used: "表示为二手或曾被使用过的商品，而非全新零售库存。",
    labeledAs(condition: string | null) {
      return `${condition ?? "未知"}，以原始帖子标注的商品状态为准。`;
    },
    ymmv: {
      label: "YMMV",
      description: "实际情况可能因门店、账号、地区或资格不同而有所差异。",
    },
    expired: {
      label: "已过期",
      description: "原本的优惠时段可能已结束，当前价格或库存可能已与帖子内容不符。",
    },
  },
  discussion: {
    fallbackUser: "StingyMouse 用户",
    communityTags: "社区标签",
    noTags: "此优惠目前还没有任何体验标签。",
    experienceFallback(index: number) {
      return `体验 ${index + 1}`;
    },
    loading: "正在加载讨论…",
    noFeed: "此优惠目前还没有评论或文字评价。",
    noWrittenReview: "已提交评分，未填写文字评价。",
    signInCard: "登录后即可发表评论、保存评价，并管理你在此优惠上的个人体验标签。",
    goToLogin: "前往登录",
    composer: {
      title: "你的评分与体验",
      description: "每个账号在同一优惠下仅保留一条评分和一组体验标签，但你可以随时继续发表新评论。",
      placeholder: "发表评论，或选择星级以更新你已保存的评价",
      helperUpdate: "这将更新你已保存的评分、评价和体验标签。",
      helperComment: "若未选择星级，将发表一条新评论；体验标签仍会保存到你的个人资料中。",
    },
    messages: {
      needInput: "请先输入内容、选择评分，或添加至少一个体验标签后再提交。",
      contentTooLong:
        "请缩短内容——评论最多 5,000 个字符，评价最多 2,000 个字符。",
      reviewSaved: "评价已保存。",
      commentPosted: "评论已发布。",
      submitFailed: "无法提交你的内容。",
      signInToReact: "登录后即可对评论和评价进行互动。",
      reactionFailed: "无法保存你的互动操作。",
    },
  },
  analytics: {
    itemFallback: "商品",
    siteFallback: "商家",
    comparisonTitle: "商品与商家评分对比",
    comparisonDescription: "并排对比此优惠中商品与商家的客观评分。",
    comparisonEmpty: "此记录目前暂无可用的评分对比数据。",
    pricingTitle: "商品价格",
    pricingDescription: "圆点表示已记录的优惠价格。开启价格预测后，菱形表示根据历史价格估算的趋势。",
    pricingEmpty: "此商品目前暂无可用的价格分析数据。",
    showAveragePricing: "显示平均价格",
    showPricePrediction: "显示价格预测",
    averageLabel: "平均",
    lowestRecordedLabel: "历史最低价",
    latestPriceLabel: "最新价格",
    priceRecordDetail(store: string, date: string) {
      return `${store} · ${date}`;
    },
    itemRatingLabel: "商品评分",
    siteRatingLabel: "商家评分",
    priceHistoryEyebrow: "价格历史",
    priceHistoryThroughToday(date: string) {
      return `截至今日（${date}）`;
    },
    trackPricingTitle: "追踪价格",
    signalReadEyebrow: "信号解读",
    guidance: {
      noHistory: {
        title: "评分记录尚不充足",
        description: "目前商品或商家的评分记录还不足以提供购买建议。",
      },
      strong: {
        title: "商品与商家均呈现强烈正面信号",
        description: "双方口碑都很扎实，此优惠看起来相对稳妥、值得考虑。",
      },
      goodItemWeakSeller: {
        title: "商品口碑良好，但商家信誉偏弱",
        description: "产品本身评价不错，但商家的过往表现提示需多加谨慎。",
      },
      trustedSellerWeakItem: {
        title: "商家较为可靠，但商品评价偏弱",
        description: "该商家整体表现可靠，但商品本身的反馈相对一般。",
      },
      weak: {
        title: "双方信号均偏弱",
        description: "商品与商家表现都不够稳定，这可能不是一个值得急于入手的优惠。",
      },
      mixed: {
        title: "口碑信号褒贬不一",
        description: "评分处于中等水平，建议购买前对比价格并查看近期讨论。",
      },
      itemOnly: {
        title: "口碑与参考信息",
        description: "已有商品反馈，但当前商家的信誉数据仍较为有限。",
      },
      siteOnly: {
        title: "口碑与参考信息",
        description: "已有商家反馈，但该商品本身的评分记录仍较为有限。",
      },
    },
  },
  yourPrice: {
    label: "预估",
    includesTaxHint: "含预估税",
    excludesTaxHint: "+ 税",
    hoverHint: "悬停查看详情",
    tooltipTitle: "预估总价",
    tableCaption: "你已关联的计划与最佳可用计划的价格对比",
    breakdownColumn: "明细",
    yourPriceColumn: "你的价格",
    bestProgramColumn: "最佳计划",
    programRow: "计划",
    dealPriceRow: "优惠价",
    programDiscountRow: "计划折扣",
    shippingRow: "运费",
    estTaxRow: "预估税费",
    totalPriceRow: "总价",
    noProgram: "未关联计划",
    noBestProgram: "暂无可用计划",
    freeLabel: "免运费",
    waivedTax: "$0.00（免税）",
    setZipPrompt: "设置邮编",
    changeZip: "更改邮编",
    zipPlaceholder: "5位邮编",
    applyZip: "应用",
    invalidZip: "请输入有效的5位美国邮编。",
    bestDiscountBadge: "已享最佳折扣",
    saveSalesTaxBadge: "省销售税",
    saveMoreBadge(amount: string) {
      return `再省 ${amount}`;
    },
    bestAppliedFooter: "你已关联此优惠可享的最佳计划折扣。",
    switchFooter(programName: string, amount: string) {
      return `关联 ${programName} 可在此优惠上额外节省 ${amount}。`;
    },
    taxExemptFooter(programName: string) {
      return `关联 ${programName} 可节省此优惠的预估销售税。`;
    },
    noProgramFooter: "该商家或品牌暂未关联优惠计划。",
    addZipHint: "在用户设置中添加邮编即可估算销售税。",
    howToSignUp: "计划指南",
    managePrograms: "管理我的计划",
    explorePrograms: "浏览全部计划",
  },
} as const;
