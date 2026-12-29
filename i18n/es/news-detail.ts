export const newsDetailEs = {
  page: {
    eyebrow: "Detalle de noticia",
    discussionEyebrow: "Discusión",
    discussionBadge: "Discusión",
    titleFallback: "Detalle de noticia",
    unpublishedBanner: "Esta noticia no está publicada",
    reportIssue: "Reportar problema",
    descriptionFallback: "Todavía no hay una descripción disponible para esta noticia.",
    noPrice: "N/D",
    noMetricValue: "N/D",
    noImage: "Sin imagen",
    freeShipping: "Envío gratis",
    pricePerUnitLabel: "Precio por unidad",
    buyQuantityHint(count: number) {
      return `Compra ${count}+`;
    },
    occupationEligible(name: string) {
      return `Elegible — ${name}`;
    },
    shippingLabel(shipping: string) {
      return `+ ${shipping} de envío`;
    },
    saveLabel(savings: string) {
      return `Ahorra ${savings}`;
    },
    meta: {
      brand: "Marca",
      item: "Artículo",
      soldBy: "Vendido por",
      condition: "Condición",
      lastUpdated: "Última actualización",
      buyingConditions: "Condiciones de compra",
      event: "Evento",
      description: "Descripción",
      postedBy: "Publicado por",
      unknown: "Desconocido",
      postedOn(created: string) {
        return `Publicado: ${created}`;
      },
      postedSince(created: string) {
        return ` • publicado: ${created}`;
      },
    },
    tabs: {
      discussion: "Discusión",
      analytics: "Análisis",
    },
    priceLowTags: {
      ninetyDayLow: "Mínimo de 90 días",
      allTimeLow: "Mínimo histórico",
    },
    cta: {
      goToDeal(siteName?: string) {
        return siteName ? `Ver los detalles en ${siteName}` : "Ver la oferta";
      },
      noOutboundLink: "Esta publicación no tiene un enlace externo al comercio.",
    },
  },
  conditions: {
    noExplicitLabel: "Esta publicación no tiene una etiqueta de condición explícita.",
    factoryNew: "Inventario nuevo de fábrica sin uso previo indicado en la publicación.",
    refurbished: "Inventario reacondicionado o restaurado en lugar de stock nuevo de fábrica.",
    openBox: "Inventario de caja abierta, normalmente con el empaque ya abierto.",
    used: "Inventario de segunda mano en lugar de stock minorista nuevo.",
    labeledAs(condition: string | null) {
      return `Inventario etiquetado como "${condition ?? "Desconocido"}" en la publicación original.`;
    },
    ymmv: {
      label: "YMMV",
      description:
        "Los resultados pueden variar. La disponibilidad, el precio o la elegibilidad pueden cambiar según la tienda, la cuenta o la ubicación.",
    },
    expired: {
      label: "Vencida",
      description:
        "Es probable que el periodo original de la oferta haya terminado, por lo que el precio o la disponibilidad podrían no coincidir con la publicación.",
    },
  },
  discussion: {
    fallbackUser: "Usuario de StingyMouse",
    communityTags: "Etiquetas de la comunidad",
    noTags: "Aún no se han registrado etiquetas de experiencia para esta oferta.",
    experienceFallback(index: number) {
      return `Experiencia ${index + 1}`;
    },
    loading: "Cargando discusión…",
    noFeed: "Todavía no se han publicado comentarios ni reseñas escritas para esta oferta.",
    noWrittenReview: "Calificación enviada sin reseña escrita.",
    signInCard:
      "Inicia sesión para publicar comentarios, guardar una reseña y gestionar tus etiquetas personales en esta oferta.",
    goToLogin: "Ir al inicio de sesión",
    composer: {
      title: "Tu calificación y experiencia",
      description:
        "Cada cuenta conserva una calificación guardada y un conjunto de experiencias seleccionadas para esta oferta. Aun así puedes publicar nuevos comentarios cuando quieras.",
      placeholder: "Agrega un comentario o incluye estrellas para actualizar tu reseña guardada",
      helperUpdate:
        "Esto actualizará tu calificación guardada, tu reseña y tus selecciones de experiencia.",
      helperComment:
        "Sin estrellas, esto publicará un nuevo comentario. Las selecciones de experiencia seguirán guardándose en tu perfil.",
    },
    messages: {
      needInput:
        "Agrega una nota, selecciona una calificación o elige una etiqueta de experiencia antes de enviar.",
      contentTooLong:
        "Acorta tu nota: los comentarios tienen un máximo de 5,000 caracteres y las reseñas, 2,000.",
      reviewSaved: "Reseña guardada.",
      commentPosted: "Comentario publicado.",
      submitFailed: "No pudimos enviar tu nota.",
      signInToReact: "Inicia sesión para reaccionar a comentarios y reseñas.",
      reactionFailed: "No pudimos guardar tu reacción.",
    },
  },
  analytics: {
    itemFallback: "Artículo",
    siteFallback: "Sitio",
    comparisonTitle: "Comparación de calificaciones: artículo vs. sitio",
    comparisonDescription:
      "Compara lado a lado las calificaciones objetivas del artículo y del sitio para esta oferta.",
    comparisonEmpty: "La comparación de calificaciones aún no está disponible para este registro.",
    pricingTitle: "Precios del artículo",
    pricingDescription:
      "Los círculos indican los precios registrados de las ofertas. Los rombos muestran la tendencia estimada al activar la predicción de precios.",
    pricingEmpty: "El análisis de precios aún no está disponible para este artículo.",
    showAveragePricing: "Mostrar precio promedio",
    showPricePrediction: "Mostrar predicción de precio",
    averageLabel: "Promedio",
    lowestRecordedLabel: "Precio más bajo registrado",
    latestPriceLabel: "Último precio",
    priceRecordDetail(store: string, date: string) {
      return `${store} · ${date}`;
    },
    itemRatingLabel: "Calificación del artículo",
    siteRatingLabel: "Calificación del sitio",
    priceHistoryEyebrow: "Historial de precios",
    priceHistoryThroughToday(date: string) {
      return `Hasta hoy (${date})`;
    },
    trackPricingTitle: "Seguir precios",
    signalReadEyebrow: "Lectura de señales",
    guidance: {
      noHistory: {
        title: "Todavía no hay suficiente historial de calificaciones",
        description:
          "Aún no hay suficientes opiniones sobre el artículo o el vendedor para ofrecer una señal de compra.",
      },
      strong: {
        title: "Señales sólidas tanto del artículo como del vendedor",
        description:
          "Ambas reputaciones lucen sólidas, por lo que esta oferta parece más segura para considerar.",
      },
      goodItemWeakSeller: {
        title: "Buen artículo, reputación del vendedor más débil",
        description:
          "El producto está bien valorado, pero el historial de la tienda sugiere tener mayor precaución.",
      },
      trustedSellerWeakItem: {
        title: "Vendedor confiable, valoración del artículo más débil",
        description:
          "La tienda parece confiable, pero el artículo en sí tiene opiniones más moderadas.",
      },
      weak: {
        title: "Señales débiles en ambos frentes",
        description:
          "Tanto el artículo como el vendedor generan dudas, así que quizá no convenga apresurarse con esta oferta.",
      },
      mixed: {
        title: "Señales de reputación mixtas",
        description:
          "Las calificaciones son intermedias, así que compara el precio y la discusión reciente antes de comprar.",
      },
      itemOnly: {
        title: "Reputación e indicios",
        description:
          "Hay opiniones disponibles sobre el artículo, pero la reputación del vendedor aún es limitada aquí.",
      },
      siteOnly: {
        title: "Reputación e indicios",
        description:
          "Hay opiniones disponibles sobre el vendedor, pero el historial de calificaciones del artículo aún es limitado.",
      },
    },
  },
  yourPrice: {
    label: "Est.",
    includesTaxHint: "incl. imp.",
    excludesTaxHint: "+ imp.",
    hoverHint: "Pasa el cursor para ver detalles",
    tooltipTitle: "Precio estimado",
    tableCaption: "Comparación de precios entre tus programas asociados y el mejor programa disponible",
    breakdownColumn: "Desglose",
    yourPriceColumn: "Tu precio",
    bestProgramColumn: "Mejor programa",
    programRow: "Programa",
    dealPriceRow: "Precio de oferta",
    programDiscountRow: "Descuento del programa",
    shippingRow: "Envío",
    estTaxRow: "Impuesto est.",
    totalPriceRow: "Precio total",
    noProgram: "Ninguno asociado",
    noBestProgram: "Sin programa disponible",
    freeLabel: "Gratis",
    waivedTax: "$0.00 (exento)",
    setZipPrompt: "Añadir CP",
    changeZip: "Cambiar CP",
    zipPlaceholder: "CP de 5 dígitos",
    applyZip: "Aplicar",
    invalidZip: "Ingresa un código postal válido de EE. UU. (5 dígitos).",
    bestDiscountBadge: "Mejor descuento",
    saveSalesTaxBadge: "Ahorra impuestos",
    saveMoreBadge(amount: string) {
      return `Ahorra ${amount} más`;
    },
    bestAppliedFooter: "Ya tienes asociado el mejor descuento de programa para esta oferta.",
    switchFooter(programName: string, amount: string) {
      return `Asocia ${programName} para ahorrar ${amount} más en esta oferta.`;
    },
    taxExemptFooter(programName: string) {
      return `Asocia ${programName} para ahorrar el impuesto estimado en esta oferta.`;
    },
    noProgramFooter: "Aún no hay programas de ahorro vinculados a esta oferta.",
    addZipHint: "Agrega tu código postal en Configuración para estimar impuestos.",
    howToSignUp: "Guía del programa",
    managePrograms: "Administrar mis programas",
    explorePrograms: "Explorar todos los programas",
  },
} as const;
