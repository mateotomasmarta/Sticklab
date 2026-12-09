import { courtBounds, ELEMENT_SIZES } from '../animation'

/**
 * Cómo se ve la cancha en un espacio de `width × height` píxeles, con el encuadre `framing`
 * ('full', 'half' o 'line23'; ver FRAMINGS en animation.js).
 * - Acostada, o parada si así se ve más grande (en la cancha entera: si el espacio es más alto que ancho).
 *   Parada, el arco de la izquierda queda abajo: se ataca hacia arriba.
 * - Entra la parte visible, con su margen, lo más grande posible.
 * Devuelve el tamaño del dibujo, cómo ubicar el grupo en metros (`x`, `y`, `rotation`, `scale`),
 * `bounds` (lo visible en metros) y `zoom` (cuánto más grande se ve que la cancha entera en ese espacio).
 */
export function courtView(sport, width, height, framing = 'full') {
  const bounds = courtBounds(sport, framing)
  const view = fit(bounds, width, height)
  const full =
    framing === 'full' ? view : fit(courtBounds(sport), width, height)
  return { ...view, framing, bounds, zoom: view.scale / full.scale }
}

function fit(bounds, width, height) {
  const length = bounds.x1 - bounds.x0
  const across = bounds.y1 - bounds.y0
  const lying = Math.min(width / length, height / across)
  const standing = Math.min(width / across, height / length)
  const vertical = standing > lying
  const scale = vertical ? standing : lying
  const [viewWidth, viewHeight] = vertical ? [across, length] : [length, across]

  return {
    vertical,
    scale,
    width: viewWidth * scale,
    height: viewHeight * scale,
    // Parada: el grupo gira -90°, así x (el largo) crece hacia arriba desde abajo.
    x: -(vertical ? bounds.y0 : bounds.x0) * scale,
    y: (vertical ? bounds.x1 : -bounds.y0) * scale,
    rotation: vertical ? -90 : 0,
  }
}

/**
 * Radio en píxeles de un jugador: `base` (el tamaño de siempre para ese espacio) por el tamaño elegido y,
 * con un encuadre más chico que la cancha entera, un poco más grande (hasta 1,4 veces).
 */
export function elementRadius(base, view, elementSize = 'medium') {
  const factor =
    ELEMENT_SIZES[elementSize]?.factor ?? ELEMENT_SIZES.medium.factor
  const zoom = Math.min(Math.sqrt(view.zoom ?? 1), 1.4)
  return base * factor * zoom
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
