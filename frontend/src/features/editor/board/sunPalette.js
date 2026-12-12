// Modo sol del reproductor: la pizarra en colores claros y de alto contraste, para leerla en la
// cancha a pleno sol. Solo cambia el dibujo; los datos del ejercicio no.

/** Fondo alrededor de la cancha. */
export const SUN_MARGIN = '#D3DACF'

/** Cancha clara con líneas oscuras. */
export const SUN_COURT = {
  FIELD: { fill: '#EEF4EC', line: '#14532D', goal: '#0F1510' },
  ROLLER: { fill: '#EEF2F8', line: '#1E3A8A', goal: '#0F1510' },
}

/** Lo que en la pizarra oscura va claro (bordes, mini arcos, pase sin equipo) pasa a este. */
export const SUN_INK = '#0F1510'

/** Luminosidad relativa de un color "#RRGGBB" (0 negro, 1 blanco). */
function luminance(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/**
 * Color de un trazo (flecha, zona) sobre la cancha clara: los colores claros (blanco, amarillo,
 * gris) no se verían y pasan a oscuro; el resto queda igual.
 */
export function sunStroke(hex) {
  return luminance(hex) > 0.4 ? SUN_INK : hex
}
