export const newsDetailJa = {
  page: {
    eyebrow: "ニュース詳細",
    discussionEyebrow: "ディスカッション",
    discussionBadge: "ディスカッション",
    titleFallback: "ニュース詳細",
    unpublishedBanner: "このニュースは非公開です",
    reportIssue: "問題を報告",
    descriptionFallback: "このニュースにはまだ説明がありません。",
    noPrice: "N/A",
    noMetricValue: "N/A",
    noImage: "画像なし",
    freeShipping: "送料無料",
    pricePerUnitLabel: "1個あたり価格",
    buyQuantityHint(count: number) {
      return `${count}個以上購入で適用`;
    },
    occupationEligible(name: string) {
      return `対象：${name}`;
    },
    shippingLabel(shipping: string) {
      return `+ 送料 ${shipping}`;
    },
    saveLabel(savings: string) {
      return `${savings} お得`;
    },
    meta: {
      brand: "ブランド",
      item: "商品",
      soldBy: "販売元",
      condition: "状態",
      lastUpdated: "最終更新",
      buyingConditions: "購入条件",
      event: "イベント",
      description: "説明",
      postedBy: "投稿者",
      unknown: "不明",
      postedOn(created: string) {
        return `投稿日 ${created}`;
      },
      postedSince(created: string) {
        return ` • 投稿日 ${created}`;
      },
    },
    tabs: {
      discussion: "ディスカッション",
      analytics: "分析",
    },
    priceLowTags: {
      ninetyDayLow: "90日間の最安値",
      allTimeLow: "過去最安値",
    },
    cta: {
      goToDeal(siteName?: string) {
        return siteName ? `${siteName}で詳細を見る` : "セールを見る";
      },
      noOutboundLink: "この投稿には外部の販売元リンクが設定されていません。",
    },
  },
  conditions: {
    noExplicitLabel: "この投稿には明確な商品状態のラベルが設定されていません。",
    factoryNew: "過去の使用履歴のない新品在庫として投稿されています。",
    refurbished: "新品ではなく、整備済み品または再生品の在庫です。",
    openBox: "開封済み在庫です。通常は外箱やパッケージが一度開封されています。",
    used: "新品ではなく、使用歴のある中古在庫です。",
    labeledAs(condition: string | null) {
      return `元の投稿で「${condition ?? "不明"}」と記載された在庫です。`;
    },
    ymmv: {
      label: "YMMV",
      description:
        "状況によって結果が異なる場合があります（Your mileage may vary）。店舗、アカウント、地域によって在庫・価格・適用条件が変わることがあります。",
    },
    expired: {
      label: "終了済み",
      description:
        "元のセール期間が終了している可能性が高く、現在の価格や在庫状況は投稿内容と異なる場合があります。",
    },
  },
  discussion: {
    fallbackUser: "StingyMouseユーザー",
    communityTags: "コミュニティタグ",
    noTags: "このお得情報にはまだ体験タグが登録されていません。",
    experienceFallback(index: number) {
      return `体験 ${index + 1}`;
    },
    loading: "ディスカッションを読み込み中…",
    noFeed: "このお得情報にはまだコメントやレビューが投稿されていません。",
    noWrittenReview: "レビュー本文なしで評価が送信されました。",
    signInCard:
      "ログインすると、コメントの投稿、レビューの保存、このお得情報に対する個人の体験タグ管理ができます。",
    goToLogin: "ログインへ",
    composer: {
      title: "あなたの評価と体験",
      description:
        "このお得情報では、1アカウントにつき1つの評価と1組の体験タグを保存できます。コメントはいつでも新しく投稿できます。",
      placeholder: "コメントを入力するか、星評価を付けて保存済みレビューを更新",
      helperUpdate:
        "保存済みの評価、レビュー、体験タグの選択が更新されます。",
      helperComment:
        "星評価を付けない場合は新しいコメントとして投稿されます。体験タグの選択はプロフィールに保存されます。",
    },
    messages: {
      needInput:
        "送信する前に、本文の入力、評価の選択、または体験タグの選択を行ってください。",
      contentTooLong:
        "本文を短くしてください。コメントは5,000文字、レビューは2,000文字までです。",
      reviewSaved: "レビューを保存しました。",
      commentPosted: "コメントを投稿しました。",
      submitFailed: "投稿を送信できませんでした。",
      signInToReact: "コメントやレビューにリアクションするにはログインしてください。",
      reactionFailed: "リアクションを保存できませんでした。",
    },
  },
  analytics: {
    itemFallback: "商品",
    siteFallback: "サイト",
    comparisonTitle: "商品とサイトの評価比較",
    comparisonDescription: "このお得情報における商品とサイトの客観的な評価を並べて比較します。",
    comparisonEmpty: "このレコードの評価比較はまだ利用できません。",
    pricingTitle: "商品価格の推移",
    pricingDescription:
      "丸印は記録されたセール価格を示します。価格予測をオンにすると、推定した価格の傾向がひし形で表示されます。",
    pricingEmpty: "この商品の価格分析はまだ利用できません。",
    showAveragePricing: "平均価格を表示",
    showPricePrediction: "価格予測を表示",
    averageLabel: "平均",
    lowestRecordedLabel: "記録上の最安値",
    latestPriceLabel: "最新価格",
    priceRecordDetail(store: string, date: string) {
      return `${store} · ${date}`;
    },
    itemRatingLabel: "商品評価",
    siteRatingLabel: "サイト評価",
    priceHistoryEyebrow: "価格履歴",
    priceHistoryThroughToday(date: string) {
      return `今日まで（${date}）`;
    },
    trackPricingTitle: "価格を追跡",
    signalReadEyebrow: "シグナル分析",
    guidance: {
      noHistory: {
        title: "まだ十分な評価履歴がありません",
        description: "購入判断の指標を示すには、商品または販売元のフィードバックがまだ不足しています。",
      },
      strong: {
        title: "商品・販売元ともに良好なシグナル",
        description: "双方の評判が安定しており、比較的安心して検討できるお得情報です。",
      },
      goodItemWeakSeller: {
        title: "商品は高評価、販売元の評判はやや弱め",
        description: "製品自体の評価は良好ですが、ストアの実績面では慎重な確認がおすすめです。",
      },
      trustedSellerWeakItem: {
        title: "信頼できる販売元、商品の評価はやや弱め",
        description: "ストアは信頼性が高そうですが、商品自体のフィードバックは控えめです。",
      },
      weak: {
        title: "商品・販売元ともにシグナルが弱め",
        description: "商品と販売元の双方に不安要素があるため、急いで購入するべきではないかもしれません。",
      },
      mixed: {
        title: "評価が分かれているシグナル",
        description: "評価は中間的なため、購入前に価格や最近のディスカッションを比較してください。",
      },
      itemOnly: {
        title: "評判と手がかり",
        description: "商品のフィードバックはありますが、販売元の評判データはまだ限られています。",
      },
      siteOnly: {
        title: "評判と手がかり",
        description: "販売元のフィードバックはありますが、この商品固有の評価履歴はまだ限られています。",
      },
    },
  },
  yourPrice: {
    label: "推定",
    includesTaxHint: "税込推定",
    excludesTaxHint: "+ 税",
    hoverHint: "ホバーして詳細を見る",
    tooltipTitle: "推定価格",
    tableCaption: "登録済みプログラムと最適な利用可能プログラムの価格比較",
    breakdownColumn: "内訳",
    yourPriceColumn: "あなたの価格",
    bestProgramColumn: "最適なプログラム",
    programRow: "プログラム",
    dealPriceRow: "セール価格",
    programDiscountRow: "プログラム割引",
    shippingRow: "送料",
    estTaxRow: "推定税額",
    totalPriceRow: "合計金額",
    noProgram: "未登録",
    noBestProgram: "対象プログラムなし",
    freeLabel: "無料",
    waivedTax: "$0.00 (免除)",
    setZipPrompt: "郵便番号を設定",
    changeZip: "郵便番号を変更",
    zipPlaceholder: "5桁の郵便番号",
    applyZip: "適用",
    invalidZip: "有効な5桁の米国郵便番号を入力してください。",
    bestDiscountBadge: "最大割引適用中",
    saveSalesTaxBadge: "消費税を節約",
    saveMoreBadge(amount: string) {
      return `さらに ${amount} お得`;
    },
    bestAppliedFooter: "このセールで最もお得なプログラムがすでに適用されています。",
    switchFooter(programName: string, amount: string) {
      return `${programName} を登録すると、このセールがさらに ${amount} お得になります。`;
    },
    taxExemptFooter(programName: string) {
      return `${programName} を登録すると、このセールの推定税額を節約できます。`;
    },
    noProgramFooter: "このストア・ブランドに紐づく割引プログラムはまだありません。",
    addZipHint: "ユーザー設定で郵便番号を設定すると推定税額を計算できます。",
    howToSignUp: "プログラムガイド",
    managePrograms: "マイプログラムを管理",
    explorePrograms: "すべてのプログラムを見る",
  },
} as const;
