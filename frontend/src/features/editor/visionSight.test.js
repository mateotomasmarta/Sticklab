import { describe, expect, it } from 'vitest'
import { addElement, createAnimation, toggleVision } from './animation'
import { rivalGoal, visionBlockers, visionSight } from './visionSight'

/** Tirador del equipo A frente al arco de la derecha (césped), con cono de 70° y 20 m. */
function shooter(others = []) {
  let animation = addElement(
    createAnimation(),
    { id: 's', type: 'player', team: 'A', number: 9 },
    { x: 80, y: 27.5 },
  )
  for (const [id, team, x, y, type = 'player'] of others)
    animation = addElement(animation, { id, type, team }, { x, y })
  animation = toggleVision(animation, 's', 'FIELD')
  animation = {
    ...animation,
    elements: animation.elements.map((element) =>
      element.id === 's'
        ? { ...element, vision: { angle: 70, length: 20 } }
        : element,
    ),
  }
  const element = animation.elements.find((item) => item.id === 's')
  return { animation, element, positions: animation.steps[0].positions }
}

describe('visión: sombras y arco', () => {
  it('el arco rival del equipo A es el de la derecha', () => {
    expect(rivalGoal('FIELD', 'A').a.x).toBe(91.4)
    expect(rivalGoal('ROLLER', 'B').a.x).toBe(3)
  })

  it('sin nadie adelante ve todo el arco', () => {
    const { animation, element, positions } = shooter()
    const { goal, shadows } = visionSight(
      animation,
      positions,
      element,
      'FIELD',
    )
    expect(shadows).toHaveLength(0)
    expect(goal.percent).toBe(100)
    expect(goal.segments).toHaveLength(1)
  })

  it('un defensor rival adelante tapa la parte del medio del arco', () => {
    const { animation, element, positions } = shooter([['d', 'B', 84, 27.5]])
    const { goal, shadows } = visionSight(
      animation,
      positions,
      element,
      'FIELD',
    )
    expect(shadows).toHaveLength(1)
    expect(goal.percent).toBeGreaterThan(25)
    expect(goal.percent).toBeLessThan(50)
    expect(goal.segments.map((segment) => segment.visible)).toEqual([
      true,
      false,
      true,
    ])
  })

  it('un compañero no tapa y un rival detrás del arco tampoco', () => {
    const { animation, element, positions } = shooter([
      ['c', 'A', 84, 27.5],
      ['r', 'B', 95, 27.5],
    ])
    expect(visionBlockers(animation, positions, element)).toHaveLength(1)
    expect(
      visionSight(animation, positions, element, 'FIELD').goal.percent,
    ).toBe(100)
  })

  it('el arquero rival tapa más que un jugador', () => {
    const player = shooter([['d', 'B', 88, 27.5]])
    const keeper = shooter([['k', 'B', 88, 27.5, 'goalkeeper']])
    const percent = ({ animation, element, positions }) =>
      visionSight(animation, positions, element, 'FIELD').goal.percent
    expect(percent(keeper)).toBeLessThan(percent(player))
  })

  it('mirando para el otro lado no llega al arco', () => {
    const { animation, element, positions } = shooter()
    positions.s = { ...positions.s, rotation: 180 }
    expect(visionSight(animation, positions, element, 'FIELD').goal).toBe(null)
  })
})
