// Qué ve un jugador con cono de visión (en metros, sobre la cancha acostada): los rivales que tiene adelante
// hacen sombra (lo de atrás no se ve) y, si el cono llega al arco rival, qué parte del arco ve.
// Lo usan VisionShape (dibujo) y los tests.

import { COURTS, HOLDER_TYPES } from './animation'

/** Cuánto tapa cada uno de ancho, en metros (medida real, no la del dibujo): cuerpo y palo, arquero con equipo. */
export const BLOCK_WIDTH = { player: 0.8, goalkeeper: 1.4 }

/** Muestras sobre la boca del arco para calcular cuánto se ve. */
const GOAL_SAMPLES = 60

/** Ancho de la boca del arco en metros y distancia de la línea de gol al fondo. */
const GOALS = {
  FIELD: { width: 3.66, line: 0 },
  ROLLER: { width: 1.7, line: 3 },
}

/** Diferencia entre dos ángulos en grados, de -180 a 180. */
export function angleDiff(a, b) {
  return ((((a - b + 540) % 360) + 360) % 360) - 180
}

function angleTo(from, to) {
  return (Math.atan2(to.y - from.y, to.x - from.x) * 180) / Math.PI
}

/** Boca del arco rival de un equipo (A ataca a la derecha): sus dos palos. */
export function rivalGoal(sport, team) {
  const court = COURTS[sport] ?? COURTS.FIELD
  const goal = GOALS[sport] ?? GOALS.FIELD
  const x = team === 'B' ? goal.line : court.length - goal.line
  const middle = court.width / 2
  return {
    a: { x, y: middle - goal.width / 2 },
    b: { x, y: middle + goal.width / 2 },
  }
}

/**
 * Rivales (jugadores y arquero del otro equipo) que tapan parte del cono: para cada uno, hacia dónde está
 * (`center`, grados), cuánto tapa a cada lado (`half`, grados) y a qué distancia (`distance`, metros).
 */
export function visionBlockers(animation, positions, element) {
  const viewer = positions[element.id]
  const { angle, length } = element.vision
  const facing = viewer.rotation ?? 0
  const blockers = []
  for (const other of animation.elements) {
    if (!HOLDER_TYPES.has(other.type) || other.team === element.team) continue
    const position = positions[other.id]
    if (!position) continue
    const distance = Math.hypot(position.x - viewer.x, position.y - viewer.y)
    const radius = BLOCK_WIDTH[other.type] / 2
    if (distance <= radius || distance - radius >= length) continue
    const center = angleTo(viewer, position)
    const half = (Math.asin(Math.min(1, radius / distance)) * 180) / Math.PI
    if (Math.abs(angleDiff(center, facing)) >= angle / 2 + half) continue
    blockers.push({ id: other.id, center, half, distance })
  }
  return blockers
}

/** Hasta dónde se ve en la dirección `direction` (grados): el largo del cono o el primer rival. */
function reach(blockers, direction, length) {
  let visible = length
  for (const blocker of blockers)
    if (Math.abs(angleDiff(direction, blocker.center)) <= blocker.half)
      visible = Math.min(visible, blocker.distance)
  return visible
}

/**
 * Lo que ve un jugador con cono de visión en un cuadro:
 * - `visible`: puntos del cono sin las sombras (polígono desde el jugador, en metros).
 * - `shadows`: un polígono por rival con lo que tapa (desde el rival hasta el largo del cono).
 * - `goal`: si el cono llega al arco rival, sus tramos (`segments`: { from, to, visible }) y `percent`
 *   (cuánto de la boca se ve); si no, null.
 */
export function visionSight(animation, positions, element, sport) {
  const viewer = positions[element.id]
  const { angle, length } = element.vision
  const facing = viewer.rotation ?? 0
  const blockers = visionBlockers(animation, positions, element)
  const start = facing - angle / 2
  const samples = Math.max(8, Math.ceil(angle))
  const point = (direction, distance) => ({
    x: viewer.x + Math.cos((direction * Math.PI) / 180) * distance,
    y: viewer.y + Math.sin((direction * Math.PI) / 180) * distance,
  })

  const visible = [{ x: viewer.x, y: viewer.y }]
  for (let i = 0; i <= samples; i++) {
    const direction = start + (angle * i) / samples
    visible.push(point(direction, reach(blockers, direction, length)))
  }

  const shadows = blockers.map((blocker) => {
    // Lo que tapa, recortado a los bordes del cono.
    const from = Math.max(
      angleDiff(blocker.center - blocker.half, facing),
      -angle / 2,
    )
    const to = Math.min(
      angleDiff(blocker.center + blocker.half, facing),
      angle / 2,
    )
    const steps = Math.max(2, Math.ceil(to - from))
    const outer = []
    const inner = []
    for (let i = 0; i <= steps; i++) {
      const direction = facing + from + ((to - from) * i) / steps
      outer.push(point(direction, length))
      inner.push(point(direction, Math.min(blocker.distance, length)))
    }
    return [...inner, ...outer.reverse()]
  })

  return { visible, shadows, goal: goalSight(viewer, element, blockers, sport) }
}

function goalSight(viewer, element, blockers, sport) {
  const { angle, length } = element.vision
  const facing = viewer.rotation ?? 0
  const { a, b } = rivalGoal(sport, element.team)
  const seen = []
  let reaches = false
  for (let i = 0; i < GOAL_SAMPLES; i++) {
    const t = (i + 0.5) / GOAL_SAMPLES
    const target = { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }
    const distance = Math.hypot(target.x - viewer.x, target.y - viewer.y)
    const direction = angleTo(viewer, target)
    const inCone =
      distance <= length && Math.abs(angleDiff(direction, facing)) <= angle / 2
    reaches ||= inCone
    seen.push(inCone && reach(blockers, direction, distance) >= distance)
  }
  if (!reaches) return null

  // Tramos seguidos con la misma visibilidad.
  const segments = []
  seen.forEach((visible, i) => {
    const at = (t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t })
    const last = segments.at(-1)
    if (last?.visible === visible) last.to = at((i + 1) / GOAL_SAMPLES)
    else
      segments.push({
        from: at(i / GOAL_SAMPLES),
        to: at((i + 1) / GOAL_SAMPLES),
        visible,
      })
  })
  const percent = Math.round((100 * seen.filter(Boolean).length) / GOAL_SAMPLES)
  return { segments, percent }
}
