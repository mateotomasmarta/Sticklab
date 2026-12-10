/** Texto alternativo de la miniatura: qué muestra (el primer paso, o la cancha vacía si no tiene). */
export function thumbnailAlt(exercise) {
  return exercise.thumbnail
    ? `Dibujo del ejercicio ${exercise.title}`
    : `${exercise.title}: cancha vacía, todavía sin dibujo`
}
