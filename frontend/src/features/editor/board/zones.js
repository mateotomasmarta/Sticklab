import { COURTS } from '../animation'
import { toScreen, toWorld } from './courtView'

// Cuentas de las zonas: pasar de metros a la pantalla y vuelta (la cancha puede estar parada).

/** Rectángulo { x, y, width, height } entre dos puntos cualesquiera. */
export function rectFromPoints(a, b) {
  return {
    x: Math.min(a.x, b.x),
    y: Math.min(a.y, b.y),
    width: Math.abs(a.x - b.x),
    height: Math.abs(a.y - b.y),
  }
}

/** Rectángulo de una zona en la pantalla. */
export function screenRect(view, zone) {
  return rectFromPoints(
    toScreen(view, { x: zone.x, y: zone.y }),
    toScreen(view, { x: zone.x + zone.width, y: zone.y + zone.height }),
  )
}

/** Zona en metros a partir de su rectángulo en la pantalla. */
export function worldRect(view, rect) {
  return roundRect(
    rectFromPoints(
      toWorld(view, { x: rect.x, y: rect.y }),
      toWorld(view, { x: rect.x + rect.width, y: rect.y + rect.height }),
    ),
  )
}

/** Mueve la zona (sin cambiar su tamaño) para que quede dentro de la cancha o su margen. */
export function keepInside(zone, sport) {
  const court = COURTS[sport] ?? COURTS.FIELD
  return {
    ...zone,
    x: clamp(zone.x, -court.margin, court.length + court.margin - zone.width),
    y: clamp(zone.y, -court.margin, court.width + court.margin - zone.height),
  }
}

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), Math.max(min, max))
}

function roundRect(rect) {
  const round = (value) => Math.round(value * 100) / 100
  return {
    x: round(rect.x),
    y: round(rect.y),
    width: round(rect.width),
    height: round(rect.height),
  }
}
