import { describe, expect, it } from 'vitest'
import {
  addArrow,
  addElement,
  addStep,
  createAnimation,
  setHolder,
} from './animation'
import {
  alignGroup,
  distributeGroup,
  duplicateGroup,
  mirrorGroup,
  moveGroup,
  removeGroup,
  setGroupTeam,
} from './group'

const free = (at) => at

/** Tres jugadores del A, una bocha que tiene el primero y una flecha, en 2 pasos. */
function setup() {
  let animation = createAnimation()
  const add = (id, type, x, y, team) =>
    (animation = addElement(
      animation,
      { id, type, team, number: type === 'player' ? Number(id[1]) : undefined },
      { x, y },
    ))
  add('p1', 'player', 10, 5, 'A')
  add('p2', 'player', 20, 9, 'A')
  add('p3', 'player', 14, 15, 'A')
  add('b1', 'ball', 11, 5)
  animation = addStep(animation)
  const stepId = animation.steps[0].id
  animation = setHolder(animation, stepId, 'b1', 'p1')
  animation = addArrow(animation, stepId, {
    id: 'a1',
    kind: 'pass',
    from: { x: 10, y: 5 },
    to: { x: 20, y: 9 },
  })
  return { animation, stepId }
}

const at = (animation, id, index = 0) => animation.steps[index].positions[id]

describe('selección múltiple', () => {
  it('mover el grupo lleva la bocha una sola vez, la flecha y sigue en el paso siguiente', () => {
    const { animation, stepId } = setup()
    const group = { elementIds: ['p1', 'p2', 'b1'], arrowIds: ['a1'] }
    const moved = moveGroup(
      animation,
      stepId,
      group,
      animation.steps[0],
      { x: 2, y: 1 },
      free,
    )
    expect(at(moved, 'p1')).toMatchObject({ x: 12, y: 6 })
    expect(at(moved, 'b1')).toMatchObject({ x: 13, y: 6 })
    expect(at(moved, 'p3')).toMatchObject({ x: 14, y: 15 })
    expect(at(moved, 'p2', 1)).toMatchObject({ x: 22, y: 10 })
    expect(moved.steps[0].arrows[0].to).toEqual({ x: 22, y: 10 })
  })

  it('borrar, duplicar y cambiar de equipo', () => {
    const { animation, stepId } = setup()
    const group = { elementIds: ['p1', 'p2'], arrowIds: ['a1'] }
    const removed = removeGroup(animation, stepId, group)
    expect(removed.elements.map((element) => element.id)).toEqual(['p3', 'b1'])
    expect(removed.steps[0].arrows).toHaveLength(0)

    const copy = duplicateGroup(animation, stepId, group, { x: 1, y: 1 }, free)
    expect(copy.elementIds).toHaveLength(2)
    expect(copy.arrowIds).toHaveLength(1)
    const numbers = copy.animation.elements
      .filter((element) => copy.elementIds.includes(element.id))
      .map((element) => element.number)
    expect(numbers).toEqual([4, 5])
    expect(at(copy.animation, copy.elementIds[0])).toMatchObject({
      x: 11,
      y: 6,
    })

    const switched = setGroupTeam(animation, group, 'B')
    expect(switched.elements.map((element) => element.team)).toEqual([
      'B',
      'B',
      'A',
      undefined,
    ])
  })

  it('alinear a lo ancho y repartir a la misma distancia', () => {
    const { animation, stepId } = setup()
    const group = { elementIds: ['p1', 'p2', 'p3'], arrowIds: [] }
    const aligned = alignGroup(animation, stepId, group, 'across')
    expect(['p1', 'p2', 'p3'].map((id) => at(aligned, id).x)).toEqual([
      14.67, 14.67, 14.67,
    ])
    expect(at(aligned, 'b1').x).toBe(15.67)

    const spread = distributeGroup(animation, stepId, group)
    expect(['p1', 'p3', 'p2'].map((id) => at(spread, id).x)).toEqual([
      10, 15, 20,
    ])
  })

  it('espejar de banda a banda da vuelta posiciones, giros y flechas', () => {
    const { animation, stepId } = setup()
    const group = { elementIds: ['p1', 'p2'], arrowIds: ['a1'] }
    const mirrored = mirrorGroup(animation, stepId, group, 'sides')
    expect(at(mirrored, 'p1').y).toBe(9)
    expect(at(mirrored, 'p2').y).toBe(5)
    expect(mirrored.steps[0].arrows[0].from).toEqual({ x: 10, y: 9 })
    const ends = mirrorGroup(animation, stepId, group, 'ends')
    expect(at(ends, 'p1')).toMatchObject({ x: 20, rotation: 180 })
  })
})
