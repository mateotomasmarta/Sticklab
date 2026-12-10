// Cambios sobre varios elementos y flechas del paso actual a la vez (selección múltiple del editor).
// Como animation.js, no modifican lo que reciben. `group` es { elementIds, arrowIds } (ids del paso).
// Los elementos se mueven con moveWithBall: siguen en los pasos siguientes donde estaban igual y la bocha
// que tiene alguno va con él (si esa bocha también está elegida, no se mueve dos veces).

import {
  addArrow,
  addElement,
  HOLDER_TYPES,
  moveWithBall,
  newId,
  nextNumber,
  removeArrow,
  removeElement,
  updateArrow,
  updateElement,
} from './animation'

const round = (value) => Math.round(value * 100) / 100
const point = ({ x, y }) => ({ x: round(x), y: round(y) })

function stepOf(animation, stepId) {
  return animation.steps.find((step) => step.id === stepId)
}

/** Ids de los elementos que se mueven por su cuenta: sin la bocha que lleva otro elemento elegido. */
function movingIds(step, elementIds) {
  const holders = step.holders ?? {}
  return elementIds.filter(
    (id) =>
      step.positions[id] && !(holders[id] && elementIds.includes(holders[id])),
  )
}

/**
 * Mueve el grupo `delta` metros desde como estaba en `start` (el paso al empezar a arrastrar), así se
 * puede llamar en cada movimiento del arrastre. `clamp(punto)` lo deja dentro de lo visible.
 */
export function moveGroup(animation, stepId, group, start, delta, clamp) {
  let result = animation
  for (const id of movingIds(start, group.elementIds)) {
    const from = start.positions[id]
    result = moveWithBall(
      result,
      stepId,
      id,
      point(clamp({ x: from.x + delta.x, y: from.y + delta.y })),
    )
  }
  const shift = (at) =>
    at && point(clamp({ x: at.x + delta.x, y: at.y + delta.y }))
  for (const arrow of start.arrows) {
    if (!group.arrowIds.includes(arrow.id)) continue
    result = updateArrow(result, stepId, arrow.id, {
      from: shift(arrow.from),
      to: shift(arrow.to),
      ...(arrow.via && { via: shift(arrow.via) }),
    })
  }
  return result
}

/** Borra los elementos (de todos los pasos) y las flechas (del paso) del grupo. */
export function removeGroup(animation, stepId, group) {
  let result = animation
  for (const id of group.elementIds) result = removeElement(result, id)
  for (const id of group.arrowIds) result = removeArrow(result, stepId, id)
  return result
}

/**
 * Copia el grupo corrido `offset` metros (los elementos nuevos están en todos los pasos, en el lugar de la
 * copia; los jugadores con el siguiente número libre). Devuelve la animación y los ids nuevos.
 */
export function duplicateGroup(animation, stepId, group, offset, clamp) {
  const step = stepOf(animation, stepId)
  let result = animation
  const elementIds = []
  const arrowIds = []
  for (const element of animation.elements) {
    if (!group.elementIds.includes(element.id)) continue
    const position = step.positions[element.id]
    if (!position) continue
    const id = newId('e')
    const at = clamp({ x: position.x + offset.x, y: position.y + offset.y })
    result = addElement(
      result,
      {
        id,
        type: element.type,
        team: element.team,
        number:
          element.type === 'player'
            ? nextNumber(result, element.team)
            : undefined,
      },
      {
        ...point(at),
        rotation: position.rotation ?? 0,
        text: step.texts[element.id] ?? '',
      },
    )
    if (element.vision)
      result = {
        ...result,
        elements: result.elements.map((item) =>
          item.id === id ? { ...item, vision: { ...element.vision } } : item,
        ),
      }
    elementIds.push(id)
  }
  const shift = (at) =>
    at && point(clamp({ x: at.x + offset.x, y: at.y + offset.y }))
  for (const arrow of step.arrows) {
    if (!group.arrowIds.includes(arrow.id)) continue
    const id = newId('a')
    result = addArrow(result, stepId, {
      ...arrow,
      id,
      from: shift(arrow.from),
      to: shift(arrow.to),
      via: shift(arrow.via),
    })
    arrowIds.push(id)
  }
  return { animation: result, elementIds, arrowIds }
}

/** Pasa los jugadores y arqueros del grupo al equipo `team`. */
export function setGroupTeam(animation, group, team) {
  let result = animation
  for (const element of animation.elements)
    if (group.elementIds.includes(element.id) && HOLDER_TYPES.has(element.type))
      result = updateElement(result, element.id, { team })
  return result
}

/**
 * Alinea los elementos del grupo en una línea recta, en el promedio: 'across' a lo ancho de la cancha
 * (todos a la misma distancia de los arcos, como una línea de defensa) o 'along' a lo largo (todos a la
 * misma distancia de una banda).
 */
export function alignGroup(animation, stepId, group, axis) {
  const step = stepOf(animation, stepId)
  const ids = movingIds(step, group.elementIds)
  if (ids.length < 2) return animation
  const key = axis === 'across' ? 'x' : 'y'
  const average =
    ids.reduce((sum, id) => sum + step.positions[id][key], 0) / ids.length
  let result = animation
  for (const id of ids)
    result = moveWithBall(result, stepId, id, { [key]: round(average) })
  return result
}

/**
 * Reparte los elementos del grupo a la misma distancia entre los dos de las puntas, sobre el eje en que
 * están más separados (el otro no cambia). Hacen falta 3 o más.
 */
export function distributeGroup(animation, stepId, group) {
  const step = stepOf(animation, stepId)
  const ids = movingIds(step, group.elementIds)
  if (ids.length < 3) return animation
  const spread = (key) => {
    const values = ids.map((id) => step.positions[id][key])
    return Math.max(...values) - Math.min(...values)
  }
  const key = spread('x') >= spread('y') ? 'x' : 'y'
  const sorted = [...ids].sort(
    (a, b) => step.positions[a][key] - step.positions[b][key],
  )
  const first = step.positions[sorted[0]][key]
  const last = step.positions[sorted.at(-1)][key]
  let result = animation
  sorted.forEach((id, index) => {
    const value = first + ((last - first) * index) / (sorted.length - 1)
    result = moveWithBall(result, stepId, id, { [key]: round(value) })
  })
  return result
}

/**
 * Da vuelta el grupo sobre su propio centro: 'sides' de banda a banda (arriba/abajo de la cancha
 * acostada) o 'ends' de arco a arco (izquierda/derecha). También los giros (vallas, textos, hacia dónde
 * mira un jugador) y las flechas elegidas.
 */
export function mirrorGroup(animation, stepId, group, axis) {
  const step = stepOf(animation, stepId)
  const ids = movingIds(step, group.elementIds)
  const arrows = step.arrows.filter((arrow) =>
    group.arrowIds.includes(arrow.id),
  )
  const key = axis === 'sides' ? 'y' : 'x'
  const values = [
    ...ids.map((id) => step.positions[id][key]),
    ...arrows.flatMap((arrow) =>
      [arrow.from, arrow.to, arrow.via].filter(Boolean).map((at) => at[key]),
    ),
  ]
  if (values.length === 0) return animation
  const center = (Math.min(...values) + Math.max(...values)) / 2
  const flip = (at) => at && { ...at, [key]: round(2 * center - at[key]) }
  const turn = (rotation = 0) => {
    const mirrored = axis === 'sides' ? -rotation : 180 - rotation
    return ((Math.round(mirrored) % 360) + 360) % 360
  }

  let result = animation
  for (const id of ids) {
    const position = step.positions[id]
    result = moveWithBall(result, stepId, id, {
      [key]: round(2 * center - position[key]),
      rotation: turn(position.rotation),
    })
  }
  for (const arrow of arrows)
    result = updateArrow(result, stepId, arrow.id, {
      from: flip(arrow.from),
      to: flip(arrow.to),
      ...(arrow.via && { via: flip(arrow.via) }),
    })
  return result
}
