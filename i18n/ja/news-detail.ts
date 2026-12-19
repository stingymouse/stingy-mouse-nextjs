export const newsDetailJa = {
  page: {
    eyebrow: "ニュース詳細",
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
    cta: {
      goToDeal: "掲載元を見る",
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
    eyebrow: "分析",
    title: "お得情報のパフォーマンスと関連アクティビティ。",
    itemFallback: "商品",
    siteFallback: "サイト",
    comparisonTitle: "商品とサイトの評価比較",
    comparisonDescription: "このお得情報における商品とサイトの客観的な評価を並べて比較します。",
    comparisonEmpty: "このレコードの評価比較はまだ利用できません。",
    recentTitle: "サイトの最新ニュース更新",
    recentDescription: "棒グラフをクリックすると、関連するニュース詳細ページへ直接移動します。",
    recentEmpty: "バックエンドからサイトの最新ニュースがまだ返されていません。",
    pricingTitle: "商品価格の推移",
    pricingDescription:
      "過去のお得価格の推移に、従来の平均価格ラインと価格予測の切り替え機能を備えています。",
    pricingEmpty: "この商品の価格分析はまだ利用できません。",
    showAveragePricing: "平均価格を表示",
    showPricePrediction: "価格予測を表示",
    averageLabel: "平均",
    unknownDate: "不明",
    averageRatingLabel: "平均評価",
    topExperiencesLabel: "上位5件の体験",
    noExperiencesLabel: "上位の体験はまだありません。",
    priceHistoryEyebrow: "価格履歴",
    trackPricingTitle: "価格を追跡",
    signalReadEyebrow: "シグナル分析",
    sellerActivityEyebrow: "販売元アクティビティ",
    followNewsTitle(site: string) {
      return `${site}のニュース更新をフォロー`;
    },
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
} as const;
