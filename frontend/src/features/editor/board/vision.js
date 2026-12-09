import { toScreen } from './courtView'

/** Amarillo del cono de visión (no se confunde con equipos, zonas ni bocha). */
export const VISION_COLOR = '#FACC15'
export const VISION_FILL = 'rgba(250, 204, 21, 0.18)'
export const VISION_STROKE = 'rgba(250, 204, 21, 0.75)'

/**
 * Pantalla del cono de visión de un elemento: centro, largo en píxeles, hacia dónde mira en pantalla
 * (el giro de la posición más el de la cancha, si está parada) y apertura.
 */
export function visionGeometry(view, vision, position) {
  return {
    center: toScreen(view, position),
    radius: vision.length * view.scale,
    direction: (position.rotation ?? 0) + view.rotation,
    angle: vision.angle,
  }
}
