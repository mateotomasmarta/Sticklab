import { TEAM_COLORS } from '../animation'
import { sunStroke } from './sunPalette'

// Geometría y estilo de las flechas, en píxeles de la pantalla.
// Una flecha curva es una curva cuadrática que pasa por `via` en su mitad.

/** Estilo de cada tipo (colores de Stitch). Pase, conducción y desplazamiento toman el color del equipo. */
const STYLES = {
  pass: { color: '#DEE4DB', width: 3 },
  dribble: { color: '#6ADD8D', width: 3, wavy: true },
  run: { color: '#BDCABC', width: 3, dash: [9, 7] },
  shot: { color: '#F97316', width: 4.5, head: 13 },
}

/** `sun`: modo sol (cancha clara): los colores claros pasan a oscuros para que se vean. */
export function arrowStyle(arrow, teams, sun = false) {
  const style = STYLES[arrow.kind]
  const team = arrow.kind !== 'shot' && arrow.team && teams[arrow.team]
  const color = team ? TEAM_COLORS[team.color].fill : style.color
  return {
    head: 11,
    ...style,
    color: sun ? sunStroke(color) : color,
  }
}

/** Elementos a los que se pegan las puntas de las flechas, con su radio en pantalla. */
export function snapRadius(type, size) {
  switch (type) {
    case 'player':
    case 'goalkeeper':
      return size
    case 'ball':
      return size * 0.42 + 1
    case 'cone':
      return size * 0.55
    case 'miniGoal':
      return size * 0.6
    default:
      return null
  }
}

/** Punto de control de la curva (o null si es recta). */
export function controlPoint(from, to, via) {
  if (!via) return null
  return {
    x: 2 * via.x - (from.x + to.x) / 2,
    y: 2 * via.y - (from.y + to.y) / 2,
  }
}

/** Punto en la mitad de la flecha (donde va la manija para curvarla). */
export function midPoint(from, to, via) {
  return via ?? { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 }
}

/**
 * Puntos para dibujar la flecha (lista plana x, y, … para Konva) y su punta.
 * `trimStart` / `trimEnd`: píxeles que se acortan en cada extremo (para no tapar al jugador).
 */
export function arrowPath(
  from,
  to,
  via,
  { trimStart = 0, trimEnd = 0, wavy = false, head = 11 },
) {
  const control = controlPoint(from, to, via)
  const samples = sampleCurve(from, to, control)
  const total = samples.at(-1).distance
  const start = Math.min(trimStart, total / 3)
  const end = Math.max(total - trimEnd, start + 1)
  let line = slice(samples, start, end)
  if (line.length < 2) return null

  // Dirección de la punta: los últimos píxeles del trazo.
  const tip = line.at(-1)
  const back = pointAt(samples, Math.max(start, end - 8))
  const angle = Math.atan2(tip.y - back.y, tip.x - back.x)

  if (wavy) line = wave(line, head + 4)

  const wing = (side) => ({
    x: tip.x - head * Math.cos(angle) + side * head * 0.6 * Math.sin(angle),
    y: tip.y - head * Math.sin(angle) - side * head * 0.6 * Math.cos(angle),
  })
  const left = wing(1)
  const right = wing(-1)

  return {
    points: line.flatMap((point) => [point.x, point.y]),
    head: [left.x, left.y, tip.x, tip.y, right.x, right.y],
    length: end - start,
  }
}

/** Puntos a lo largo de la curva con la distancia recorrida hasta cada uno. */
function sampleCurve(from, to, control) {
  const count = control ? 40 : 1
  const samples = []
  let distance = 0
  for (let index = 0; index <= count; index++) {
    const t = index / count
    const point = control
      ? {
          x:
            (1 - t) ** 2 * from.x + 2 * (1 - t) * t * control.x + t ** 2 * to.x,
          y:
            (1 - t) ** 2 * from.y + 2 * (1 - t) * t * control.y + t ** 2 * to.y,
        }
      : { x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t }
    if (samples.length > 0) {
      const previous = samples.at(-1)
      distance += Math.hypot(point.x - previous.x, point.y - previous.y)
    }
    samples.push({ ...point, distance })
  }
  return samples
}

function pointAt(samples, distance) {
  const index = samples.findIndex((sample) => sample.distance >= distance)
  if (index <= 0) return samples[Math.max(index, 0)]
  const a = samples[index - 1]
  const b = samples[index]
  const t =
    b.distance === a.distance
      ? 0
      : (distance - a.distance) / (b.distance - a.distance)
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, distance }
}

/** Tramo de la curva entre dos distancias. */
function slice(samples, start, end) {
  return [
    pointAt(samples, start),
    ...samples.filter(
      (sample) => sample.distance > start && sample.distance < end,
    ),
    pointAt(samples, end),
  ]
}

/** Línea ondulada sobre el trazo (conducción); los últimos píxeles quedan rectos para la punta. */
function wave(line, straightEnd) {
  let distance = 0
  const samples = line.map((point, index) => {
    if (index > 0)
      distance += Math.hypot(
        point.x - line[index - 1].x,
        point.y - line[index - 1].y,
      )
    return { ...point, distance }
  })
  const total = distance
  const wavelength = 14
  const amplitude = 3.5
  const waveEnd = Math.max(total - straightEnd, 0)
  const result = []
  for (let d = 0; d < waveEnd; d += 2) {
    const point = pointAt(samples, d)
    const ahead = pointAt(samples, Math.min(d + 1, total))
    const behind = pointAt(samples, Math.max(d - 1, 0))
    const angle = Math.atan2(ahead.y - behind.y, ahead.x - behind.x)
    // La onda se achica al final para empalmar con el tramo recto.
    const fade = Math.min(1, (waveEnd - d) / wavelength)
    const offset = amplitude * fade * Math.sin((2 * Math.PI * d) / wavelength)
    result.push({
      x: point.x - offset * Math.sin(angle),
      y: point.y + offset * Math.cos(angle),
    })
  }
  return [
    ...result,
    pointAt(samples, waveEnd),
    ...samples.filter((sample) => sample.distance > waveEnd),
  ]
}
