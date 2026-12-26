export const appZhHans = {
  filterSort: {
    button: "筛选 / 排序",
    sort: "排序",
  },
  notFound: {
    title: "该页面尚未完全迁移过来。",
    description:
      "新的 Next.js 前端正在保留旧版路由兼容性，以便逐步迁移原有应用。该页面目前可能不存在，或尚未完成接入。",
    homeCta: "返回首页",
    browseCta: "浏览已迁移路由",
  },
  staticPages: {
    contact: {
      eyebrow: "支持",
      title: "联系我们",
      description:
        "如果你有产品问题、数据纠错、账号支持或合作意向，可以在这里找到最合适的联系渠道。",
      channelsEyebrow: "联系方式",
      channelsTitle: "先从最匹配你需求的渠道开始",
      channels: [
        {
          title: "产品反馈",
          body:
            "如果你想建议新功能、反馈界面体验问题，或指出目录中缺失的内容，请优先使用站内的反馈与请求流程。",
        },
        {
          title: "数据纠错",
          body:
            "如果价格、实体关联或分类看起来有误，请附上受影响的页面、预期内容，以及能佐证修正的来源链接。",
        },
        {
          title: "账号支持",
          body:
            "涉及登录、个人资料访问、通知或消息记录的问题，请附上你在 StingyMouse 使用的账号电子邮箱。",
        },
        {
          title: "合作洽谈",
          body:
            "如果你代表零售商、品牌或研究团队，请简要介绍所属机构以及希望探讨的合作方向。",
        },
      ],
      expectationsEyebrow: "加快处理",
      expectationsTitle: "提供具体上下文，问题往往能更快解决",
      expectations: [
        "尽可能提供具体的页面、商品或品牌名称。",
        "优先附上日期、截图、链接或具体示例，而不是只做笼统描述。",
        "将产品建议与数据纠错分开提交，以便更快分流处理。",
        "请勿发送密码、支付信息或其他敏感个人数据。",
      ],
    },
    faq: {
      eyebrow: "支持",
      title: "常见问题",
      description:
        "快速了解 StingyMouse 如何整理价格、评分、关注列表和用户贡献内容。",
      entries: [
        {
          question: "StingyMouse 是做什么的？",
          answer:
            "StingyMouse 通过价格信号、相关新闻、评分和用户经验分享，帮助你对比商品、品牌与商家。",
        },
        {
          question: "为什么有些页面会显示评分、评论或关注功能？",
          answer:
            "这些功能让登录用户可以保存重点关注的对象、表达互动反馈并补充背景信息，使商品和商家决策不再局限于单一价格。",
        },
        {
          question: "网站上的价格一定是最新的吗？",
          answer:
            "不一定。价格和优惠条件变化很快。StingyMouse 适合作为决策参考工具，但在重要消费下单前，仍建议在来源商家页面再次核对。",
        },
        {
          question: "如果发现数据错误或缺少商品，该怎么办？",
          answer:
            "请使用账号区域中的请求与反馈流程，并附上对象名称、你看到的问题以及有帮助的链接或截图。",
        },
        {
          question: "浏览内容必须先登录吗？",
          answer:
            "不需要。大多数浏览和阅读流程都是公开的。只有关注、私信、评分和提交内容等个性化功能才需要登录账号。",
        },
        {
          question: "如何保存新闻、商品、品牌和商家？",
          answer:
            "对新闻使用「喜欢」，对商品使用「关注」，对品牌和商家使用「书签」。账号设置中有各自的列表。关注商品后会打开管理抽屉，你可以在其中设置价格提醒。",
        },
        {
          question: "通知是如何工作的？",
          answer:
            "启用商品价格提醒或商家新闻通知后，即可接收更新。页眉的铃图标会汇总通知，账号设置可控制接收内容。",
        },
        {
          question: "活动是什么？",
          answer:
            "活动将某一时期或主题下的优惠动态集中展示。活动区域列出即将举行和近期的活动，首页会突出显示下一场活动。",
        },
        {
          question: "如何贡献新闻、评分或评论？",
          answer:
            "登录会员可以在新闻区域发布优惠新闻，并在商品、品牌和商家页面进行评分或评论。目录中缺少的商品可以通过请求流程提交，由审核团队查看。",
        },
      ],
    },
  },
  policyShell: {
    centerTitle: "政策中心",
    lastUpdated: "最后更新：",
    links: {
      privacy: "隐私政策",
      terms: "使用条款",
      cookies: "Cookie 政策",
    },
  },
  privacy: {
    eyebrow: "政策",
    title: "隐私政策",
    description:
      "StingyMouse 如何收集、使用、共享和保护你的信息。",
    updatedAt: "2026 年 12 月 15 日",
    collectionTitle: "我们收集的信息",
    collectionBody:
      "我们只收集运营 StingyMouse 所需的最少信息：注册时的账户信息、你发布的内容，以及保障网站安全稳定运行的基本使用数据。",
    collectionList: [
      "邮箱、显示名称、登录方式等账户信息。",
      "你提交的新闻、评分、评论、留言和关注请求等内容。",
      "浏览器类型、访问页面等基本技术数据。",
    ],
    useTitle: "我们如何使用信息",
    useBody: "你的信息仅用于运营服务，不会出售给广告商。我们使用它来：",
    useList: [
      "提供账户、价格提醒、关注列表等功能。",
      "在你选择分享的情况下向其他成员展示你发布的内容。",
      "监控滥用行为、执行我们的条款并保持服务可靠。",
    ],
    sharingTitle: "共享与披露",
    sharingBody:
      "我们不会出售你的个人信息。我们仅与帮助运营网站的托管和认证等服务提供商共享数据，或在法律要求时，或为保护我们的权利和用户而共享。",
    retentionTitle: "数据保留",
    retentionBody:
      "只要你的账户处于活跃状态，我们都会保留你的账户和内容。你可以联系我们请求删除，但因法律或安全原因必须保留的有限记录除外。",
    rightsTitle: "你的权利",
    rightsBody:
      "视你所在地区的法律，你可能有权访问、更正或删除你的个人信息。你可以直接在网站上或通过联系我们行使这些权利：",
    rightsList: [
      "随时访问和编辑你的个人资料与偏好设置。",
      "删除你账户中发布的内容。",
      "通过「联系我们」页面请求删除账户。",
      "通过浏览器设置停用非必要 Cookie。",
    ],
    securityTitle: "安全",
    securityBody:
      "我们采用 HTTPS 加密连接、托管认证和访问控制等行业标准保护措施。没有绝对安全的系统，因此我们建议使用强且唯一的密码。",
    childrenTitle: "儿童隐私",
    childrenBody:
      "StingyMouse 不面向 13 岁以下的儿童，我们不会故意收集他们的个人信息。如果你认为有儿童向我们提供了数据，请联系我们予以删除。",
    changesTitle: "本政策的变更",
    changesBody:
      "我们可能随产品发展更新本政策。重大变更将体现在上方的更新日期中，继续使用服务即表示你接受修订后的政策。",
    contactTitle: "联系方式",
    contactBody: "对隐私有疑问？请通过「联系我们」页面与我们联系，我们会尽快回复。",
  },
  cookies: {
    eyebrow: "政策",
    title: "Cookie 政策",
    description:
      "简要说明 StingyMouse 可能如何使用 Cookie 及类似技术，以保障网站正常运行并优化使用体验。",
    updatedAt: "2026 年 4 月 18 日",
    whatCookiesAreTitle: "什么是 Cookie",
    whatCookiesAreBody:
      "Cookie 是你访问网站时存储在设备上的小型文本文件。它们帮助网站在多次访问之间记住信息，并支持登录状态、偏好设置和数据分析等功能。",
    howWeUseCookiesTitle: "我们如何使用 Cookie",
    groups: [
      {
        title: "必要 Cookie",
        description:
          "保障核心功能正常运行，例如登录状态、安全性和基础站点功能。",
      },
      {
        title: "偏好 Cookie",
        description:
          "记住界面偏好等选择，让你再次访问时获得更一致的体验。",
      },
      {
        title: "分析 Cookie",
        description:
          "可用于了解访问流量、使用模式，以及网站中哪些板块对用户最有帮助。",
      },
    ],
    yourChoicesTitle: "你的选择",
    yourChoicesBody:
      "大多数浏览器都允许你查看、拦截或删除 Cookie。如果你禁用 Cookie，网站的部分功能可能无法按预期工作。",
    yourChoicesList: [
      "你通常可以在浏览器设置中管理 Cookie。",
      "你可以清除设备上已经存储的现有 Cookie。",
      "你可以拦截未来的 Cookie，既可以全局拦截，也可以针对特定网站拦截。",
    ],
    relatedTitle: "相关信息",
    relatedBody:
      "如需更全面地了解数据可能如何被收集、使用或保留，请一并查阅隐私政策。",
  },
  terms: {
    eyebrow: "政策",
    title: "使用条款",
    description:
      "使用 StingyMouse、提交内容以及与站内各项功能互动时应遵守的基本规则。",
    updatedAt: "2026 年 4 月 18 日",
    acceptanceTitle: "接受本条款",
    acceptanceBody:
      "当你访问或使用 StingyMouse 时，即表示你同意以合法且尊重他人的方式使用本网站。如果你不同意这些条款，请勿使用本服务。",
    usingServiceTitle: "使用服务",
    accountTitle: "账号",
    accountBody:
      "你有责任妥善保管自己的登录凭据，并对自己账号下发生的全部活动负责。",
    eligibilityTitle: "使用资格",
    eligibilityBody:
      "你只能在依法具备接受本条款的资格并遵守适用法律的情况下使用本服务。",
    userContentTitle: "用户内容",
    userContentBody:
      "如果你提交评论、评分、请求、评价或其他内容，你仍保留该内容的所有权，但你同意授权 StingyMouse 在运营本服务所需的范围内展示、托管和分发这些内容。",
    userContentList: [
      "不得发布违法、诽谤、辱骂或误导性的内容。",
      "不得冒充他人或虚构关联关系。",
      "不得上传侵犯他人合法权益的内容。",
    ],
    prohibitedTitle: "禁止行为",
    prohibitedBody:
      "你同意不滥用本网站，也不干扰其他用户正常使用。",
    prohibitedList: [
      "尝试未经授权访问账号、系统或数据。",
      "进行自动化爬取或高频请求，导致服务质量下降。",
      "发布垃圾信息、恶意软件、欺诈性优惠或有害链接。",
    ],
    availabilityTitle: "可用性与变更",
    availabilityBody:
      "StingyMouse 可随时更新、暂停或移除网站的部分功能。我们也可能会随着产品演进修订这些条款。",
    disclaimerTitle: "免责声明",
    disclaimerBody:
      "本服务按“现状”和“可用”基础提供。我们不保证服务持续不中断、信息完全准确，或适用于任何特定用途。",
    limitationTitle: "责任限制",
    limitationBody:
      "在法律允许的最大范围内，StingyMouse 不对因你使用本服务而产生的任何间接、附带、衍生或特殊损害承担责任。",
    contactTitle: "联系方式",
    contactBody:
      "如果对这些条款有任何疑问，请通过网站提供的联系渠道与我们沟通。",
  },
  analyticsOverview: {
    eyebrow: "分析",
    title: "品牌与商家分析",
    description:
      "这是一个静态概览页，介绍 StingyMouse 如何借助品牌与商家层级的分析，让价格、库存和零售规律更容易看懂。",
    brandEyebrow: "品牌视角",
    brandTitle: "品牌分析将多个商品信号汇聚成更高维度的视图",
    brandCards: [
      {
        title: "系列级变化",
        body:
          "当相关产品系列同步变化时，品牌视角才最具价值。它能帮助你横向对比产品线中的发布节奏、迭代周期和价格压力。",
      },
      {
        title: "评分与口碑上下文",
        body:
          "将评分、评价和相关新闻结合起来查看，通常比孤立地看单个数字更能体现品牌页的参考价值。",
      },
      {
        title: "产品矩阵视角",
        body:
          "有些购买决策并不只围绕单一商品。品牌级分析有助于买家把握同一品牌下多款产品的稳定性、产品广度和整体势头。",
      },
    ],
    siteEyebrow: "商家视角",
    siteTitle: "商家分析关注的是零售行为，而不仅仅是单个商品页",
    siteCards: [
      {
        title: "定价行为",
        body:
          "零售商维度的规律能揭示某个商家是习惯率先降价、迅速跟价，还是在价格周期后期才做出调整。",
      },
      {
        title: "新闻与库存节奏",
        body:
          "相关新闻可以解释商家为何突然更受关注，背后可能是促销活动、供货变化或品类策略调整。",
      },
      {
        title: "信任与可复现性",
        body:
          "关键不只是某一次优惠看起来不错，而是这个商家能否持续提供有价值的购买机会。",
      },
      {
        title: "横向对比锚点",
        body:
          "商家分析更适合用于跨商家横向对比，而不只是当作一个孤立的绝对分数。",
      },
    ],
    nextEyebrow: "深入探索",
    nextTitle: "先了解静态概览，再进入实体页面查看实际数据",
    nextBody:
      "当你想查看真实记录时，可以打开品牌或商家列表，进一步进入你关注对象的详情页面。",
    primaryCta: "浏览品牌",
    secondaryCta: "浏览商家",
  },
  valuationOverview: {
    eyebrow: "估值",
    title: "商品与优惠估值",
    description:
      "这是一个静态指南页，说明 StingyMouse 在将信息转化为动态分析之前，如何评估优惠价值、价格走势和购买上下文。",
    frameworkEyebrow: "估值框架",
    frameworkTitle: "有参考价值的价格信号往往不止看一个数字",
    frameworkCards: [
      {
        title: "参考基准价",
        body:
          "先建立基准：建议零售价、近期常规售价，或其他稳定的对比参考点。不先了解“正常价格”，就很难判断优惠是否真正划算。",
      },
      {
        title: "时间上下文",
        body:
          "季节性、新品发布、库存周期和促销窗口，都会决定一个价格究竟是难得的好价，还是该时期的常见水平。",
      },
      {
        title: "优惠质量",
        body:
          "即使标价接近，实际价值也可能大不相同。物流时效、卖家信誉、附赠配件、退货政策和保修条款都会影响综合判断。",
      },
    ],
    inputsEyebrow: "核心关注维度",
    inputsTitle: "当价格与上下文协同变化时，估值体系最具参考力",
    inputs: [
      {
        title: "当前售价",
        body:
          "买家此刻可以直接下单的价格，同时考虑是否存在明确的时间限制、限量或其他门槛。",
      },
      {
        title: "历史走势",
        body:
          "近期的价格方向尤为重要。长期平稳之后的突然降价，通常比持续的小幅波动更有意义。",
      },
      {
        title: "相关新闻",
        body:
          "新闻可以解释价格变动背后的原因，包括新品发布、库存调整、竞争动作或影响需求的外部事件。",
      },
      {
        title: "宏观环境",
        body:
          "通胀和整体消费环境不能替代单品价格，但能帮助理解买家的心理预期是否正在发生变化。",
      },
    ],
    note:
      "此页面刻意保持静态内容。它用于阐释 StingyMouse 背后的估值视角，而不是在每次请求时拉取实时市场数据。",
    nextEyebrow: "下一步",
    nextTitle: "先理解静态指南，再开始实时探索",
    nextBody:
      "明确你想比较的对象后，即可前往搜索、分析或各实体页面，查看实际记录、关联新闻和用户信号。",
    primaryCta: "搜索实体",
    secondaryCta: "查看分析",
  },
  watchLanding: {
    eyebrow: "已保存的内容",
    title: "已保存的内容",
    description: "在这里查看你喜欢的新闻、关注的商品，以及加书签的品牌和商家。",
    howItWorksEyebrow: "运作方式",
    howItWorksTitle: "保存你想再次查看的内容",
    steps: [
      {
        title: "选择对象",
        body:
          "打开新闻、商品、品牌或商家页面，判断它是否值得你持续跟踪。",
      },
      {
        title: "喜欢、关注或加书签",
        body:
          "对新闻使用「喜欢」，对商品使用「关注」，对品牌和商家使用「书签」。账号设置中有各自的列表。关注商品后会打开管理抽屉，你可以在其中设置价格提醒。",
      },
      {
        title: "回来查看变化",
        body:
          "通过保存的列表，随时回来查看最新价格、相关内容和社区动态。",
      },
    ],
    coverageEyebrow: "支持范围",
    coverageTitle: "每种内容对应一个操作",
    coverage: [
      {
        title: "新闻",
        body: "喜欢新闻后，可以在喜欢的新闻列表中再次查看。",
      },
      {
        title: "商品",
        body: "关注商品后，可以在右侧抽屉中查看商品并管理价格提醒。",
      },
      {
        title: "品牌",
        body: "为品牌加书签，方便再次查看旗下商品和相关新闻。",
      },
      {
        title: "商家",
        body: "为商家加书签，方便再次查看商家并管理商家通知。",
      },
    ],
    ctaEyebrow: "个人视图",
    ctaTitle: "在账号设置中查看保存的内容",
    ctaBody: "登录后打开设置，即可查看你喜欢的新闻、关注的商品，以及加书签的品牌和商家。",
    primaryCta: "打开保存的内容",
    secondaryCta: "浏览商品",
  },
  request: {
    eyebrow: "请求",
    title: "申请新增商品系列或提交其他反馈",
    description:
      "登录成员可以申请补充缺失的商品系列、提交目录缺漏，或直接向审核团队发送产品反馈。",
    newRequest: "提交其他请求",
    newRequestDescription:
      "告诉我们缺少什么内容，并附上链接、名称或其他有助于审核人员快速处理的背景信息。",
    signInPrompt: "登录后即可提交请求。",
    openLogin: "前往登录",
    typeLabel: "请求类型",
    typeRequired: "请选择请求类型。",
    brandLabel: "品牌",
    brandRequired: "请选择该商品系列所属的品牌。",
    brandPlaceholder: "搜索品牌",
    brandLinkedPrefix: "关联品牌：",
    searching: "搜索中...",
    typeMoreToSearch: "请至少输入 3 个字符后再搜索。",
    descriptionLabel: "描述",
    descriptionRequired: "请补充请求详情。",
    descriptionPlaceholder:
      "可填写名称、网址、截图或任何有助于审核该请求的细节，支持 Markdown 格式。",
    submit: "提交请求",
    recentRequests: "你最近的请求",
    recentRequestsDescription:
      "这里还原了旧版个人请求记录，包括处理状态和审核员回复。",
    historyLoadError: "无法加载你之前的请求。",
    submitSuccess: "请求已提交，我们会尽快审核。",
    submitError: "无法提交该请求。",
    emptySignedIn: "目前尚未提交任何请求。",
    emptySignedOut: "登录后即可查看你的请求记录。",
    columns: {
      type: "类型",
      status: "状态",
      description: "描述",
      reviewer: "审核员",
    },
    unknown: "未知",
    accepted: "已通过",
    denied: "已拒绝",
    pending: "待处理",
    completed: "已完成",
    inReview: "审核中",
    noDescription: "未提供描述。",
    noReviewerComment: "暂无审核员备注。",
    typeOptions: [
      { value: "family", label: "新增商品系列" },
      { value: "others", label: "其他" },
    ],
  },
  home: {
    title: "StingyMouse",
    subtitle:
      "实时追踪优惠动态、对比历史价格走势，并关注你感兴趣的商品、商家与品牌。",
    ctaBrowseDeals: "浏览全部优惠",
    ctaPostDeal: "发布优惠",
    ctaPriceWatch: "价格追踪",
    viewAll: "查看全部",
    liveLeaders: "实时焦点",
    topBrand: "热门品牌",
    upcomingEvent: "即将到来的活动",
    topStore: "热门商家",
    topItems: "热门商品",
    noBrandActivity: "暂无品牌动态。",
    noEventScheduled: "暂无已安排的活动。",
    noSiteActivity: "暂无商家动态。",
    noItemActivity: "暂无商品动态。",
    metrics: {
      ratingsActivity: "评分动态",
      ratingsComparison: "近 30 天 vs 前 30 天",
      newsUpdates: "新闻更新",
      itemUpdates: "商品更新",
      mostViewedBrand: "浏览最多的品牌",
      up: "上升",
      down: "下降",
      last30d: "近 30 天",
      views: "浏览",
      noActivity: "无动态",
    },
    attentionBoard: {
      eyebrow: "焦点看板",
      latestNewsTitle: "最近新增的新闻",
      popularNewsTitle: "大家正在查看的热门新闻",
      latestNewsDescription:
        "当前热门时间窗口内暂无新的点击数据，因此先展示最近新增的新闻。",
      popularNewsDescription:
        "这些焦点内容综合了页面关注度、时效性以及我们采集到的优惠价格。",
      postedPrefix: "发布于",
      noPrice: "暂无价格",
      noData: "暂无热门新闻数据。",
      noImage: "无图",
    },
    trafficSplit: {
      eyebrow: "流量分布",
      brandsTitle: "哪些品牌正在吸引关注",
      sitesTitle: "哪些商家正在获得访问",
      description: "无需离开首页即可切换查看品牌与商家流量。",
      tabs: {
        brands: "品牌",
        sites: "商家",
      },
      noBrandData: "暂无热门品牌数据。",
      noSiteData: "暂无热门商家数据。",
    },
    macroContext: {
      eyebrow: "宏观背景",
      title: "通胀趋势线",
      description:
        "结合美国劳工统计局的消费者价格指数（CPI）数据，便于将优惠价格放到整体成本走势中综合判断。",
      percent: "百分比",
      value: "数值",
      blsSource: "BLS 数据来源",
      noData: "暂时无法获取通胀数据。",
      seriesFallback: "CPI 序列",
    },
    macroDashboard: {
      sectionAria: "消费者宏观情报",
      title: "消费者宏观指标与购买力",
      description:
        "来自美国劳工统计局（BLS）的实时通胀与日常零售价数据，以及欧洲央行（ECB）汇率基准。",
      blsUpdated: "BLS · {label}",
      ecbFx: "ECB 汇率",
      blsEyebrow: "BLS 通胀与就业",
      tabCpi: "CPI 趋势",
      tabCategories: "分类同比",
      tabLabor: "薪资与就业",
      presetCore: "日常必需",
      presetShopping: "购物与科技",
      presetAutoHealth: "汽车与医疗",
      laborWages: "薪资 vs. CPI",
      laborUnemployment: "失业率",
      descCategories:
        "11 个 BLS 消费品类的 12 个月同比通胀率，按涨幅从高到低排序。",
      descWages:
        "时薪增速对比总体 CPI 通胀——正差值意味着购买力提升。",
      descUnemployment:
        "美国劳工统计局（BLS）公布的经季节性调整美国失业率。",
      emptyCategories: "分类 CPI 明细暂时不可用。",
      emptyLabor: "BLS 薪资与就业数据暂时不可用。",
      headlineCpi: "总体 CPI",
      realWageGap: "实际薪资差值",
      perHour: "/小时",
      unemployment: "失业率",
      yoyPercentAxis: "同比 %",
      cpiIndexAxis: "CPI 指数",
      ratePercentAxis: "比率 %",
      unemploymentSeries: "失业率",
      hourlyWageSeries: "时薪同比 %",
      headlineCpiSeries: "总体 CPI 同比 %",
      fxSeriesName: "1 USD 兑 {code}",
      fxChangeAxis: "90 天涨跌幅 %",
      staplesEyebrow: "BLS 零售价格",
      staplesTitle: "日常价格篮子",
      staplesDescription:
        "近 3 年美国城市平均零售价，标注最高点与最低点。",
      staplesEmpty: "价格篮子历史数据暂时不可用。",
      fxEyebrow: "全球进口汇率参考",
      fxTitleAll: "USD 兑主要货币 90 天涨跌幅（ECB）",
      fxTitleSingle: "USD / {code} 90 天汇率走势（ECB）",
      fxDescriptionWithDate:
        "截至 {date} 的欧洲央行（ECB）每日参考汇率。选择任意货币查看区间最低至最高走势。",
      fxDescriptionFallback:
        "美元（USD）兑主要国际购物货币的 90 天汇率变动。",
      fxAllButton: "90 天涨跌",
      fxEmpty: "ECB 汇率数据暂时不可用。",
    },
  },
  eventsPage: {
    eyebrow: "活动",
    title: "活动日历与列表",
    controls: {
      create: "创建活动",
      request: "提交活动申请",
      prev: "← 上月",
      today: "今天",
      next: "下月 →",
      calendar: "日历",
      list: "列表",
    },
    weekdays: ["日", "一", "二", "三", "四", "五", "六"],
    drawer: {
      title: "活动详情",
      noDescription: "此活动暂无描述。",
      starts: "开始：",
      ends: "结束：",
      postedBy: "发布者：",
      relatedDeals: "相关优惠",
      dealItem: "查看商品",
      empty: "选择一个活动以查看更多详情。",
      unknownUser: "未知",
    },
    table: {
      title: "本月活动",
      columns: {
        date: "日期",
        event: "活动",
        start: "开始",
        end: "结束",
        summary: "摘要",
      },
      noDescription: "未提供活动描述。",
      empty: "本月暂无已发布的活动。",
      fallbackEvent: "活动",
      notAvailable: "无",
    },
    insights: {
      eventsThisMonth: "本月活动",
      scheduledInYear: "{year} 年共安排 {count} 场",
      inMonth: "{month}",
      happeningNow: "正在进行",
      activeShoppingWindows: "进行中的购物促销窗口",
      noLiveEvents: "目前暂无进行中的活动",
      upcoming: "即将开始",
      scheduledLaterThisMonth: "本月稍后开始",
      noUpcomingEvents: "暂无待开始的活动",
      linkedDeals: "关联优惠",
      acrossOneEvent: "覆盖 {count} 场活动",
      acrossManyEvents: "覆盖 {count} 场活动",
      noDealsLinkedThisMonth: "本月暂无关联优惠",
      spotlightAria: "精选活动焦点",
      liveSpotlight: "实时焦点",
      upNext: "下一场",
      featuredEventFallback: "精选活动",
      linkedDealSingular: "{count} 条关联优惠",
      linkedDealPlural: "{count} 条关联优惠",
      inspectEvent: "查看活动详情",
      website: "官网",
      eventCadenceEyebrow: "{year} 年活动节奏",
      monthlyActivityTitle: "每月活动分布",
      monthlyActivityDescription:
        "直接跳转到任意月份，围绕大促、新品发布与节假日提前规划。",
      emptyYearEvents: "{year} 年暂未安排任何活动。",
      monthQuickNavAria: "{year} 年月份快速导航",
      categoryMixEyebrow: "{year} 年分类占比",
      eventTypesTitle: "活动类型",
      eventTypesDescription: "点击任意分类以筛选本月活动。",
      emptyEventTypes: "安排活动后，此处将显示活动类型分布。",
      filterCategoryAria: "按活动分类筛选",
      allTypes: "全部类型",
    },
  },
  userProfile: {
    title: "用户主页",
    defaultName: "用户",
    loginRequiredStats: "需要登录后才能查看这些用户统计数据。",
    checkingSignin: "正在检查登录状态…",
    directMessage: {
      title: "私信",
      signInPrefix: "登录后即可私信",
      openLogin: "前往登录",
      loadingMessages: "正在加载消息…",
      loadError: "无法加载该对话。",
      sendSuccess: "消息已发送。",
      sendError: "无法发送该消息。",
      empty: "暂无消息，从下方开始对话吧。",
      placeholder: "向 {name} 发送消息（支持 Markdown）",
      preview: "预览",
      draftRestored: "已恢复上次访问时的草稿。",
      send: "发送",
    },
  },
  itemSave: {
    eyebrow: "商品",
    title: "新增商品",
    updateTitle: "更新商品",
    createDescription:
      "在同一个审核就绪流程中添加商品及其品牌、系列、上市信息、图片和参考链接。",
    updateDescription:
      "更新现有商品内容，同时保持品牌、系列、图片与参考链接处于最新状态。",
    signInPrompt: "登录后即可提交商品。",
    openLogin: "前往登录",
    loadError: "无法加载此商品表单。",
    uploadTypeError: "此处仅支持上传图片。",
    uploadSizeError: "每张图片必须小于 5MB。",
    uploadUrlError: "无法获取所选图片的上传链接。",
    submitSuccess: "商品已创建。",
    updateSuccess: "商品已更新。",
    submitError: "无法提交此商品。",
    searching: "搜索中...",
    typeMoreToSearch: "请至少输入 3 个字符后再搜索。",
    steps: {
      details: "填写详情",
      preview: "预览",
      done: "完成",
    },
    sections: {
      basics: "基本信息",
      associations: "关联信息",
      media: "图片",
      resources: "参考资源",
    },
    fields: {
      nameLabel: "商品名称",
      namePlaceholder: "商品名称",
      ratingLabel: "初始评分",
      yearLabel: "上市年份",
      yearPlaceholder: "2024",
      modelLabel: "型号",
      modelPlaceholder: "型号",
      scrapingLabel: "允许抓取",
      scrapingTooltip: "允许 StingyMouse 在条件支持时，通过自动化数据源刷新此商品信息。",
      barcodeTypeLabel: "条形码类型",
      barcodeTypePlaceholder: "选择条形码类型",
      barcodeLabel: "条形码",
      barcodePlaceholder: "条形码",
      descriptionLabel: "描述",
      descriptionPlaceholder:
        "概括商品特点、核心规格以及消费者需要了解的信息，支持 Markdown 格式。",
      brandLabel: "品牌",
      brandPlaceholder: "搜索品牌",
      familyLabel: "商品系列",
      familyPlaceholder: "选择商品系列",
      mediaLabel: "商品图片",
      mediaHint:
        "添加截图或商品图片。除非你手动移除，已有图片会继续保留在此商品上。",
      uploadButton: "添加图片",
      resourceTitleLabel: "资源标题",
      resourceTitlePlaceholder: "标题或简短说明",
      resourceLinkLabel: "资源链接",
      resourceLinkPlaceholder: "https://...",
    },
    validation: {
      nameRequired: "请输入商品名称。",
      ratingRequired: "请填写初始评分。",
      yearRequired: "请输入上市年份。",
      yearInvalid: "请输入有效的上市年份。",
      modelRequired: "请输入型号。",
      brandRequired: "请选择品牌。",
      familyRequired: "请选择商品系列。",
      descriptionRequired: "请补充描述内容。",
      resourceTitleRequired: "请输入资源标题。",
      resourceLinkRequired: "请输入资源链接。",
      resourceLinkInvalid: "请输入有效的资源网址。",
    },
    actions: {
      next: "下一步",
      previous: "上一步",
      submit: "创建商品",
      update: "保存更改",
      addAnother: "再添加一件商品",
      browseItems: "浏览商品",
      viewItem: "查看商品",
      requestBrand: "申请新增品牌",
      requestFamily: "申请新增系列",
      addResource: "添加资源",
    },
    preview: {
      untitled: "未命名商品",
      untitledResource: "未命名资源",
      noDescription: "尚未提供描述。",
      noImages: "尚未添加图片。",
      noResources: "尚未添加资源。",
    },
    completion: {
      title: "商品已创建",
      description:
        "该商品现已上线。你可以继续添加商品、浏览商品目录，或在具备 ID 时直接打开商品详情页。",
    },
  },
  entityCreate: {
    eyebrow: "创建",
    title: "创建新内容",
    description:
      "在同一个统一页面中发布新闻、创建活动、提交请求，以及在后续添加更多目录条目，无需在多个路由间来回跳转。",
    tabs: {
      news: "发布新闻",
      item: "创建商品",
      brand: "创建品牌",
      site: "创建商家",
      event: "创建活动",
      request: "提交其他请求",
      program: "管理优惠计划",
      "item-family": "管理商品系列",
      "item-category": "管理商品分类",
    },
    requestModeNotice:
      "普通用户和高级用户可以使用相同的商品、品牌、商家与活动编辑器。提交的内容会作为审核请求发送，由管理员审核后再发布。",
    item: {
      title: "创建商品",
      description:
        "商品编辑器尚未完全迁移完成，但此标签页已为其在统一创建流程中预留好位置。",
      notes: [
        "此路由后续将取代旧版独立的 item-save 流程。",
        "品牌、系列和价格设置仍需从旧版本迁移过来。",
        "新闻发布、活动创建和请求提交现已可在此共用页面中直接使用。",
      ],
    },
  },
  newsSave: {
    eyebrow: "新闻",
    createTitle: "发布新闻",
    updateTitle: "更新新闻",
    createDescription:
      "提交优惠、补货或产品动态等待审核。这将在 Next.js 应用中还原旧版用户发布新闻的流程。",
    updateDescription:
      "更新你之前提交的新闻内容，保持关联商品、商家、价格和图片处于最新状态。",
    signInPrompt: "登录后即可提交新闻。",
    openLogin: "前往登录",
    helperTitle: "提交前请确认",
    helperDescription:
      "请将帖子关联到正确的商家和商品，这样它才会显示在对应的详情页中。如果该新闻需要关联活动，请先创建活动再返回此处。",
    createEvent: "创建活动",
    loadError: "无法加载此新闻表单。",
    uploadTypeError: "此处仅支持上传图片。",
    uploadSizeError: "每张图片必须小于 5MB。",
    uploadUrlError: "无法获取所选图片的上传链接。",
    submitSuccess: "新闻已提交，等待审核。",
    updateSuccess: "新闻已更新。",
    submitError: "无法提交此新闻。",
    searching: "搜索中...",
    typeMoreToSearch: "请至少输入 3 个字符后再搜索。",
    steps: {
      details: "填写详情",
      preview: "预览",
      done: "完成",
    },
    uploadButton: "添加图片",
    uploadHint:
      "添加截图或商品图片。除非你手动移除，已有图片会继续保留在此新闻中。",
    sections: {
      basics: "基本信息",
      associations: "关联信息",
      timing: "时间设置",
      extras: "补充说明",
    },
    fields: {
      titleLabel: "标题",
      titlePlaceholder: "优惠标题",
      linkLabel: "链接",
      linkPlaceholder: "https://...",
      priceLabel: "价格",
      shippingLabel: "运费",
      formalPriceLabel: "原价",
      formalShippingLabel: "原始运费",
      ratingLabel: "你的评分",
      conditionLabel: "商品状态",
      buyingConditionLabel: "特殊身份",
      buyingConditionPlaceholder: "选择一个或多个身份",
      siteLabel: "商家",
      siteCreateLinkLabel: "找不到？提交创建请求",
      sitePlaceholder: "搜索商家",
      itemLabel: "商品",
      itemCreateLinkLabel: "找不到？提交创建请求",
      itemPlaceholder: "搜索商品",
      eventLabel: "活动",
      eventCreateLinkLabel: "找不到？去创建一个",
      eventPlaceholder: "搜索活动",
      timedLabel: "这是限时优惠",
      startLabel: "开始时间",
      endLabel: "结束时间",
      ymmvLabel: "YMMV",
      bulkDealLabel: "批量优惠（单价）",
      bulkQuantityLabel: "最低数量",
      incentiveAmountLabel: "优惠金额",
      incentiveInfoLabel: "优惠详情",
      incentiveInfoPlaceholder: "说明返现、礼品卡或满减折扣详情",
      descriptionLabel: "描述",
      descriptionPlaceholder:
        "概括该优惠内容、重要条件以及大家需要了解的信息，支持 Markdown 格式。",
      imagesLabel: "图片",
    },
    validation: {
      titleRequired: "请输入标题。",
      linkRequired: "请输入链接。",
      linkInvalid: "请输入有效的网址。",
      priceRequired: "请输入价格。",
      bulkQuantityRequired: "请输入此批量优惠的最低数量。",
      shippingRequired: "请输入运费。",
      ratingRequired: "请填写评分。",
      conditionRequired: "请选择商品状态。",
      siteRequired: "请选择商家。",
      itemRequired: "请选择商品。",
      startRequired: "请输入开始时间。",
      endRequired: "请输入结束时间。",
      endAfterStart: "结束时间必须晚于开始时间。",
      descriptionRequired: "请补充描述内容。",
    },
    actions: {
      next: "下一步",
      previous: "上一步",
      submit: "公开发布新闻",
      create: "公开发布新闻",
      update: "保存更改",
      addAnother: "再发布一条新闻",
      browseNews: "浏览新闻",
      viewNews: "查看新闻",
    },
    preview: {
      untitled: "未命名新闻",
      none: "—",
      enabled: "是",
      disabled: "否",
      noDescription: "尚未提供描述。",
      noImages: "尚未添加图片。",
    },
    completion: {
      title: "新闻已发布",
      description:
        "你的新闻现已公开发布。你可以继续发布新闻、浏览新闻列表，或在具备 ID 时直接打开详情页。",
    },
  },
  search: {
    eyebrow: "搜索",
    title: "搜索优惠、商品、商家、品牌与活动",
    inputPlaceholder: "搜索优惠、商品、商家、品牌或活动…",
    submit: "搜索",
    description: "请至少输入 {minimum} 个字符，以搜索新闻、商品、商家、品牌和活动。",
    heroEyebrow: "目录搜索",
    heroTitle: "从一个关键词出发，全面检索整个目录",
    intro:
      "在同一个页面搜索整个 StingyMouse 目录。输入关键词，即可快速查找相关的优惠新闻、商品、商家、品牌和活动。",
    signals: {
      minimum: "至少需要 {minimum} 个字符",
      live: "实时优惠与目录检索",
      scope: "一次覆盖五种实体类型",
    },
    catalogEyebrow: "搜索范围",
    catalogTitle: "本次搜索会扫描哪些内容",
    catalog: {
      news: "与商品和商家相关的优惠、公告及延伸报道。",
      items: "可供对比和追踪的单品与目录记录。",
      sites: "价格、库存和动态都值得关注的零售商与商家。",
      brands: "将多个商品归类整合的品牌与产品系列。",
      events: "促销活动、季节性大促以及限时购物节点。",
    },
    resultsTitle: "“{keyword}”的搜索结果",
    resultsEyebrow: "搜索结果",
    resultsDescription:
      "在统一的结果表格中浏览匹配的优惠、商品、商家、品牌与活动，或按类别筛选查看。",
    activeTabLabel: "当前视图：",
    tabs: {
      all: "全部",
      news: "新闻",
      items: "商品",
      sites: "商家",
      brands: "品牌",
      events: "活动",
    },
    table: {
      caption: "搜索结果",
      result: "结果",
      type: "类型",
      details: "详情",
      date: "日期",
      action: "操作",
      view: "查看",
      freeShipping: "免运费",
      showingOf: "显示第 {shown} / {total} 条",
      viewAllCategory: "查看全部 {count} 条{category}",
    },
    sortBy: "排序：",
    bestMatch: "最佳匹配",
    recency: "最新",
    popularity: "热门",
    updates: "自动抓取优惠",
    on: "显示",
    off: "隐藏",
    results: "条结果",
    page: "第",
    of: "/ 共",
    previous: "上一页",
    next: "下一页",
    noImage: "暂无图片",
    shipping: "运费",
    views: "次浏览",
    newsListTitle: "最新优惠、降价与价格更新",
    backendNotConfigured: "后端尚未配置",
    noMatchingAny: "未在新闻、商品、商家、品牌或活动中找到匹配记录。",
    noMatchingNews: "未找到匹配的新闻记录。",
    noMatchingItems: "未找到匹配的商品。",
    noMatchingSites: "未找到匹配的商家。",
    noMatchingBrands: "未找到匹配的品牌。",
    noMatchingEvents: "未找到匹配的活动。",
    stingyMouse: "StingyMouse",
  },
  listing: {
    filterSortButton: "筛选 / 排序",
    compatibilityEyebrow: "旧路由兼容",
    page: "第",
    of: "/ 共",
    previous: "上一页",
    next: "下一页",
    backendMissing:
      "该路由已完成迁移，但此项目尚未配置后端源地址。",
    noImageLabel: "StingyMouse",
    interactions: "互动",
    detailDescription:
      "此页面保留旧版网址结构，同时将 {plural} 体验逐步迁入 Next.js App Router。",
    noData: "当前视图尚未从后端获取到任何 {plural}。",
    defaultDescription:
      "该 {singular} 现已通过新的 Next.js 页面外壳呈现。",
  },
  itemList: {
    eyebrow: "商品",
    title: "浏览商品目录",
    noData: "当前视图尚未从后端获取到任何商品。",
    backendMissing:
      "商品路由已完成迁移，但此项目尚未配置后端源地址。",
    openDescription:
      "打开此商品可查看价格分析、最新优惠新闻以及相关品牌上下文。",
    rating: "评分",
    activity: "动态",
    brandFilterLabel: "品牌筛选",
    brandFilterPlaceholder: "输入至少 3 个字符搜索品牌",
    brandFilterHint: "请至少输入 3 个字符。",
    brandFilterLoading: "正在搜索品牌…",
    brandFilterEmpty: "未找到匹配的品牌。",
    brandFilterClear: "清除",
  },
  siteList: {
    eyebrow: "商家",
    title: "浏览店铺与商家主页",
    noData: "当前视图尚未从后端获取到任何商家。",
    backendMissing:
      "商家路由已完成迁移，但此项目尚未配置后端源地址。",
    site: "商家",
    openDescription:
      "打开商家主页可查看相关新闻、动态与分析数据。",
  },
  brandList: {
    eyebrow: "品牌",
    title: "探索品牌目录",
    noData: "当前视图尚未从后端获取到任何品牌。",
    backendMissing:
      "品牌路由已完成迁移，但此项目尚未配置后端源地址。",
    brand: "品牌",
    openDescription:
      "打开品牌主页可查看产品系列、相关商品以及社区信号。",
  },
  aboutUs: {
    eyebrow: "公司",
    title: "认识我们以及 StingyMouse 正在打造的产品。",
    intro: [
      "StingyMouse 围绕一个简单的理念而建立：当人们掌握更充分的上下文信息时，购买决策会变得更好。我们希望消费者在下单之前，能够先看清价格、品牌、商家以及产品周边的各种信号。",
      "平台融合了发现、对比和社区驱动的信息，帮助用户从冲动消费走向更有依据、更有信心的理性购买。",
    ],
    imageAlt: "关于 StingyMouse",
    statsEyebrow: "数据一览",
    statsTitle: "快速认识 StingyMouse",
    statsDescription:
      "关键里程碑与目录规模，展现社区成员如何在 StingyMouse 上持续追踪价格与优惠动态。",
    stats: [
      { label: "成立年份", value: "2018" },
      { label: "活跃用户", value: "10k+" },
      { label: "新闻 / 优惠", value: "1000+" },
      { label: "商品 / 品类", value: "6000+" },
      { label: "品牌 / 制造商", value: "200+" },
      { label: "商家 / 店铺", value: "100+" },
    ],
    cultureAlt: "StingyMouse 团队文化",
    valuesEyebrow: "公司价值观",
    valuesTitle: "塑造产品的核心原则",
    valuesDescription:
      "指引我们呈现价格信号、沉淀社区洞察并让每一次购物更透明的核心原则。",
    values: [
      {
        title: "用户至上",
        text: "我们围绕实用性、可信度与清晰度做决策，帮助人们真正做出更好的购买选择。",
      },
      {
        title: "使命驱动的团队",
        text: "当研究、社区和设计朝着同一目标协同推进时，产品才能发挥出最大价值。",
      },
      {
        title: "胸怀远见",
        text: "我们的目标不止于简单的优惠聚合，而是构建一个涵盖对比、历史走势与深度上下文的完整平台。",
      },
      {
        title: "诚信行事",
        text: "透明的数据、坦诚的取舍以及直率的沟通，都是产品体验不可或缺的一部分。",
      },
      {
        title: "每天带来改变",
        text: "在信任、洞察和易用性上的点滴改进，会不断累积成每一次访问中更高质量的决策。",
      },
    ],
    careersEyebrow: "加入我们",
    careersTitle: "加入我们，正在热招。",
    careersDescription:
      "如果你期待投身一款充满潜力的产品，并希望影响人们在线研究消费决策的方式，这里正是我们共同成长的舞台。",
    careersAlt: "正在热招",
    careersPrimary: "了解招聘信息",
    careersSecondary: "查看在招职位",
  },
  mission: {
    eyebrow: "我们的使命",
    title: "为你的每一次未来消费赋能。",
    intro: [
      "StingyMouse 的存在，是为了让购买决策不再晦暗不明。我们希望人们在花钱之前，能清楚看到什么正在变化、什么值得对比，以及信心从何而来。",
      "目标不仅仅是省钱，更是将围绕商品、品牌和商家的决策信息汇聚到同一个地方。",
    ],
    primaryCta: "了解更多关于我们",
    secondaryCta: "探索使用场景",
    heroAlt: "使命主视觉",
    visionAlt: "StingyMouse 产品理念",
    visionEyebrow: "我们的愿景",
    visionTitle: "以更丰富的上下文拉近买家与卖家",
    vision: [
      "StingyMouse 致力于成为一个融合现代购物与数据分析的统一平台。无论是追踪价格、对比库存、评估品牌，还是分享使用体验，产品都应让这些决策更加透明、不再割裂。",
      "更好的购买体验源自更清晰的信号、更全面的对比，以及数据与社区之间更紧密的正向循环。",
    ],
    valueEyebrow: "我们的价值",
    valueTitle: "产品应当为用户带来什么",
    values: [
      {
        title: "更高弹性",
        text: "更完整的历史数据让价格波动、商家差异和相似替代品都更加一目了然。",
      },
      {
        title: "更深洞察",
        text: "一个好用的购物平台不应只是罗列商品，而应提供真正可指导行动的上下文信息。",
      },
      {
        title: "更高透明度",
        text: "从多个维度对比商品、商家与品牌，能让人在下单前更加从容自信。",
      },
    ],
  },
  taxonomy: {
    titleFamilies: "商品系列",
    titleCategories: "商品分类",
    manageFamilies: "管理品牌 → 系列层级。会员仅可查看此页面。",
    manageCategories: "管理站点 → 分类层级。会员仅可查看此页面。",
    browseFamilies: "浏览已追踪商品的品牌 → 系列层级。",
    browseCategories: "浏览已追踪商品的站点 → 分类层级。",
    newFamily: "新建系列",
    newCategory: "新建分类",
    searchFamilies: "搜索系列",
    searchCategories: "搜索分类",
    searchFamily: "搜索商品系列",
    noMatches: "无匹配结果。",
    emptyState: "暂无内容。",
    selectNode: "选择一个节点查看详情。",
    item: "商品",
    items: "商品",
    addSubFamily: "添加子系列",
    addSubCategory: "添加子分类",
    edit: "编辑",
    delete: "删除",
    deleteConfirm: "删除「{name}」？",
    editFamily: "编辑系列",
    editCategory: "编辑分类",
    under: "上级：",
    namePlaceholder: "名称",
    descriptionOptional: "描述（可选）",
    pickBrand: "选择品牌…",
    save: "保存",
    cancel: "取消",
    nameRequired: "需要填写名称。",
    brandRequired: "请为新系列选择品牌。",
    created: "已创建。",
    saved: "已保存。",
    deleted: "已删除。",
    loadFailed: "加载分类体系失败。",
    saveFailed: "保存失败。",
    deleteFailed: "删除失败。",
  },
} as const;
