export const entityDetailEs = {
  socialActions: {
    watchLabel: "Vigilar",
    watchingLabel: "Vigilado",
    bookmarkLabel: "Guardar",
    bookmarkedLabel: "Guardado",
    interestLabel: "Me gusta",
    interestedLabel: "Te gusta",
    likeLabel: "Me gusta",
    likedLabel: "Te gusta",
    tooltipWatch(watching: boolean) {
      return watching ? "Gestionar este artículo vigilado" : "Vigilar este artículo";
    },
    tooltipBookmark(watching: boolean) {
      return watching ? "Quitar este marcador" : "Guardar esta entidad";
    },
    tooltipInterest(liking: boolean) {
      return liking ? "Quitar tu Me gusta de esta noticia" : "Dar Me gusta a esta noticia";
    },
    tooltipLike(liking: boolean) {
      return liking ? "Quitar tu Me gusta de esta noticia" : "Dar Me gusta a esta noticia";
    },
    tooltipSignInToWatch: "Inicia sesión para vigilar este artículo",
    tooltipSignInToBookmark: "Inicia sesión para guardar esta entidad",
    tooltipSignInToInterest: "Inicia sesión para dar Me gusta a esta noticia",
    tooltipSignInToLike: "Inicia sesión para dar Me gusta a esta noticia",
    errors: {
      watch: "No pudimos actualizar tu seguimiento.",
      bookmark: "No pudimos actualizar tu marcador.",
      interest: "No pudimos actualizar tu Me gusta.",
      like: "No pudimos actualizar tu Me gusta.",
    },
  },
  heroStats: {
    tooltip(stat: { kind?: string; label: string; value: string; count?: number | null }) {
      const token = (stat.kind ?? stat.label).trim().toLowerCase();
      const value = stat.value.trim();
      const count =
        typeof stat.count === "number" && Number.isFinite(stat.count)
          ? stat.count.toLocaleString()
          : null;

      if (token.includes("bookmark")) {
        return `${value} usuarios han guardado esta entidad.`;
      }
      if (token.includes("watch")) {
        return `${value} usuarios están siguiendo actualmente este elemento.`;
      }
      if (token.includes("interest")) {
        return `${value} usuarios están interesados en esta noticia.`;
      }
      if (token.includes("rating")) {
        return count
          ? `Calificación promedio: ${value} basada en ${count} calificaciones.`
          : `Calificación promedio: ${value}.`;
      }
      if (token.includes("comment")) {
        return `Se han publicado ${value} comentarios.`;
      }
      if (token.includes("view")) {
        return `${value} vistas en total.`;
      }
      if (token.includes("like")) {
        return `A ${value} usuarios les gusta esta noticia.`;
      }
      if (token.includes("review")) {
        return `Se han enviado ${value} reseñas.`;
      }
      if (token.includes("news")) {
        return `Hay ${value} noticias relacionadas disponibles.`;
      }

      return `${stat.label}: ${value}`;
    },
  },
  reviewComposer: {
    ratingLabel: "Calificación",
    experienceLabel: "Experiencia",
    experiencePlaceholder: "Agrega una experiencia como Envío rápido o Excelente relación calidad-precio",
    submitLabel: "Enviar",
  },
  discussionUi: {
    communityRating: "Calificación de la comunidad",
    yourRating: "Tu calificación",
    noRatings: "Sin calificaciones aún",
    ratingsCount(count: number) {
      return count === 1 ? "1 calificación" : `${count} calificaciones`;
    },
    saved: "Guardado",
    addTag: "Agregar etiqueta",
    addTagPlaceholder: "Escribe una sensación…",
    addTagButton: "Agregar",
    popularTags: "Sugeridas",
    signInToRate: "Inicia sesión para calificar",
    signInToTag: "Inicia sesión para votar etiquetas.",
    commentTab: "Comentario",
    reviewTab: "Reseña",
    reviewBadge: "Reseña",
    writeTab: "Escribir",
    previewTab: "Vista previa",
    previewEmpty: "Nada para previsualizar todavía.",
    reviewPlaceholder: "Comparte tu reseña detallada…",
    commentPlaceholder: "Agrega un comentario o haz una pregunta…",
    replyPlaceholder(author: string) {
      return `Responder a ${author}…`;
    },
    replyingTo(author: string) {
      return `Respondiendo a ${author}`;
    },
    postComment: "Publicar comentario",
    saveReview: "Guardar reseña",
    postReply: "Publicar respuesta",
    replyAction: "Responder",
    editAction: "Editar",
    deleteAction: "Eliminar",
    confirmDelete: "¿Eliminar?",
    saveAction: "Guardar",
    cancelAction: "Cancelar",
    edited: "Editado",
    addReaction: "Agregar reacción",
    filterAll: "Todo",
    filterReviews: "Reseñas",
    filterComments: "Comentarios",
    sortNewest: "Más recientes",
    sortTop: "Destacados",
    sortOldest: "Más antiguos",
    showMoreReplies(count: number) {
      return count === 1 ? "Mostrar 1 respuesta más" : `Mostrar ${count} respuestas más`;
    },
    hideReplies: "Mostrar menos respuestas",
    shortcutHint: "⌘/Ctrl + Enter para enviar",
    ratingUpdated: "Calificación guardada.",
    tagUpdated: "Etiqueta actualizada.",
    replyPosted: "Respuesta publicada.",
    commentUpdated: "Comentario actualizado.",
    commentDeleted: "Comentario eliminado.",
    deleteFailed: "No pudimos eliminar ese comentario.",
    updateFailed: "No pudimos actualizar ese comentario.",
    reviewNeedsRating: "Selecciona primero una calificación para guardar tu reseña.",
  },
} as const;
