export const newsDetailEs = {
  page: {
    eyebrow: "Detalle de noticia",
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
    cta: {
      goToDeal: "Visitar fuente",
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
    eyebrow: "Análisis",
    title: "Rendimiento de la oferta y actividad relacionada.",
    itemFallback: "Artículo",
    siteFallback: "Sitio",
    comparisonTitle: "Comparación de calificaciones: artículo vs. sitio",
    comparisonDescription:
      "Compara lado a lado las calificaciones objetivas del artículo y del sitio para esta oferta.",
    comparisonEmpty: "La comparación de calificaciones aún no está disponible para este registro.",
    recentTitle: "Actualizaciones recientes de noticias del sitio",
    recentDescription:
      "Haz clic en una barra para ir directamente a la página de detalle de la noticia relacionada.",
    recentEmpty: "El backend todavía no ha devuelto noticias recientes del sitio.",
    pricingTitle: "Precios del artículo",
    pricingDescription:
      "Historial de precios de ofertas con los interruptores de línea promedio y predicción de tendencia.",
    pricingEmpty: "El análisis de precios aún no está disponible para este artículo.",
    showAveragePricing: "Mostrar precio promedio",
    showPricePrediction: "Mostrar predicción de precio",
    averageLabel: "Promedio",
    unknownDate: "Desconocida",
    averageRatingLabel: "Calif. prom.",
    topExperiencesLabel: "Las 5 experiencias principales",
    noExperiencesLabel: "Aún no hay experiencias destacadas.",
    priceHistoryEyebrow: "Historial de precios",
    trackPricingTitle: "Seguir precios",
    signalReadEyebrow: "Lectura de señales",
    sellerActivityEyebrow: "Actividad del vendedor",
    followNewsTitle(site: string) {
      return `Sigue las novedades de ${site}`;
    },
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
} as const;
