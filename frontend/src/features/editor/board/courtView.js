import { COURTS } from '../animation'

/**
 * Cómo se ve la cancha en un espacio de `width × height` píxeles.
 * - Acostada; o parada si el espacio es más alto que ancho (el arco de la izquierda queda abajo:
 *   se ataca hacia arriba).
 * - Entra entera, con su margen, lo más grande posible.
 * Devuelve el tamaño del dibujo y cómo ubicar el grupo en metros (`x`, `y`, `rotation`, `scale`).
 */
export function courtView(sport, width, height) {
  const { length, width: courtWidth, margin } = COURTS[sport]
  const vertical = height > width
  const totalLength = length + margin * 2
  const totalWidth = courtWidth + margin * 2
  const [viewWidth, viewHeight] = vertical
    ? [totalWidth, totalLength]
    : [totalLength, totalWidth]
  const scale = Math.min(width / viewWidth, height / viewHeight)

  return {
    vertical,
    scale,
    width: viewWidth * scale,
    height: viewHeight * scale,
    // Parada: el grupo gira -90°, así x (el largo) crece hacia arriba desde abajo.
    x: margin * scale,
    y: (vertical ? length + margin : margin) * scale,
    rotation: vertical ? -90 : 0,
  }
}

/** De metros a píxeles del dibujo (según la vista de courtView). */
export function toScreen(view, { x, y }) {
  return view.rotation === 0
    ? { x: view.x + x * view.scale, y: view.y + y * view.scale }
    : { x: view.x + y * view.scale, y: view.y - x * view.scale }
}

/** De píxeles del dibujo a metros (inversa de toScreen). */
export function toWorld(view, { x, y }) {
  return view.rotation === 0
    ? { x: (x - view.x) / view.scale, y: (y - view.y) / view.scale }
    : { x: (view.y - y) / view.scale, y: (x - view.x) / view.scale }
}
