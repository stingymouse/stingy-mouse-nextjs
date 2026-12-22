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
} as const;
