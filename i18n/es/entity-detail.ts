export const entityDetailEs = {
  socialActions: {
    watchLabel: "Seguir",
    watchingLabel: "Siguiendo",
    interestLabel: "Me interesa",
    interestedLabel: "Interesado",
    likeLabel: "Me gusta",
    likedLabel: "Te gusta",
    tooltipWatch(watching: boolean) {
      return watching ? "Dejar de seguir esta entidad" : "Seguir esta entidad";
    },
    tooltipInterest(watching: boolean) {
      return watching
        ? "Te interesa esta noticia — haz clic para quitar tu interés"
        : "Expresa interés en esta noticia; comentar también te marca como interesado";
    },
    tooltipLike(liking: boolean) {
      return liking ? "Quitar tu Me gusta de esta entidad" : "Dar Me gusta a esta entidad";
    },
    tooltipSignInToWatch: "Inicia sesión para seguir esta entidad",
    tooltipSignInToInterest: "Inicia sesión para expresar interés en esta noticia",
    tooltipSignInToLike: "Inicia sesión para dar Me gusta a esta entidad",
    errors: {
      watch: "No pudimos actualizar tu estado de seguimiento.",
      interest: "No pudimos actualizar tu interés.",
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
        return `A ${value} usuarios les gusta este elemento.`;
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
