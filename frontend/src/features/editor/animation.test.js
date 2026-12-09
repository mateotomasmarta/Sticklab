import { describe, expect, it } from 'vitest'
import {
  MAX_STEPS,
  addElement,
  addStep,
  createAnimation,
  duplicateStep,
  moveStep,
  nextNumber,
  parseAnimation,
  placeElement,
  removeStep,
  scaleToSport,
  setElementText,
  stepTimings,
  totalDuration,
  updateStep,
} from './animation'

/** Animación con un jugador del equipo A y `count` pasos (copiados del primero). */
function withPlayer(count = 3) {
  let animation = addElement(
    createAnimation(),
    { id: 'p1', type: 'player', team: 'A', number: 1 },
    { x: 10, y: 5 },
  )
  for (let i = 1; i < count; i++) animation = addStep(animation)
  return animation
}

describe('pasos', () => {
  it('un paso nuevo copia posiciones del anterior pero no sus flechas', () => {
    const animation = withPlayer(1)
    animation.steps[0].arrows.push({ id: 'a1', kind: 'pass' })
    const next = addStep(animation)
    expect(next.steps).toHaveLength(2)
    expect(next.steps[1].positions.p1).toEqual({ x: 10, y: 5, rotation: 0 })
    expect(next.steps[1].arrows).toEqual([])
  })

  it('duplicar copia las flechas con ids nuevos', () => {
    const animation = withPlayer(1)
    animation.steps[0].arrows.push({ id: 'a1', kind: 'pass' })
    const next = duplicateStep(animation, 0)
    expect(next.steps[1].arrows).toHaveLength(1)
    expect(next.steps[1].arrows[0].id).not.toBe('a1')
    expect(next.steps[1].id).not.toBe(next.steps[0].id)
  })

  it(`no pasa de ${MAX_STEPS} pasos y siempre queda uno`, () => {
    let animation = createAnimation()
    for (let i = 0; i < MAX_STEPS + 5; i++) animation = addStep(animation)
    expect(animation.steps).toHaveLength(MAX_STEPS)

    const single = createAnimation()
    expect(removeStep(single, single.steps[0].id)).toBe(single)
  })

  it('mover un paso no cambia el original', () => {
    const animation = withPlayer(3)
    const ids = animation.steps.map((step) => step.id)
    const moved = moveStep(animation, 0, 2)
    expect(moved.steps.map((step) => step.id)).toEqual([ids[1], ids[2], ids[0]])
    expect(animation.steps.map((step) => step.id)).toEqual(ids)
  })
})

describe('elementos', () => {
  it('el número siguiente es el más chico libre del equipo', () => {
    let animation = withPlayer(1)
    animation = addElement(
      animation,
      { type: 'player', team: 'A', number: 3 },
      { x: 0, y: 0 },
    )
    expect(nextNumber(animation, 'A')).toBe(2)
    expect(nextNumber(animation, 'B')).toBe(1)
  })

  it('mover en un paso sigue en los siguientes que estaban igual', () => {
    let animation = withPlayer(4)
    const [s1, s2, , s4] = animation.steps.map((step) => step.id)
    // En el paso 4 el jugador ya estaba en otro lado.
    animation = placeElement(animation, s4, 'p1', { x: 30, y: 15 })
    animation = placeElement(animation, s2, 'p1', { x: 20, y: 10 })

    const xs = animation.steps.map((step) => step.positions.p1.x)
    expect(xs).toEqual([10, 20, 20, 30])
    expect(animation.steps.find((step) => step.id === s1).positions.p1.y).toBe(
      5,
    )
  })

  it('cambiar un texto sigue en los pasos que decían lo mismo', () => {
    let animation = addElement(
      createAnimation(),
      { id: 't1', type: 'text' },
      { x: 0, y: 0, text: 'Hola' },
    )
    animation = addStep(addStep(animation))
    animation = setElementText(animation, animation.steps[1].id, 't1', 'Chau')
    expect(animation.steps.map((step) => step.texts.t1)).toEqual([
      'Hola',
      'Chau',
      'Chau',
    ])
  })
})

describe('duraciones', () => {
  it('el primer paso no se mueve; los demás duran 2 s divididos la velocidad, más la pausa', () => {
    let animation = withPlayer(3)
    const [first, second, third] = animation.steps.map((step) => step.id)
    animation = updateStep(animation, first, { pauseSeconds: 3 })
    animation = updateStep(animation, second, { speed: 2 })
    animation = updateStep(animation, third, { speed: 0.5, pauseSeconds: 1.5 })

    expect(stepTimings(animation)).toEqual([
      { stepId: first, start: 0, arrive: 0, end: 3 },
      { stepId: second, start: 3, arrive: 4, end: 4 },
      { stepId: third, start: 4, arrive: 8, end: 9.5 },
    ])
    expect(totalDuration(animation)).toBe(9.5)
  })
})

describe('scaleToSport', () => {
  it('escala proporcionalmente: el centro sigue en el centro', () => {
    let animation = addElement(
      createAnimation(),
      { id: 'b', type: 'ball' },
      { x: 20, y: 10 },
    )
    animation.steps[0].arrows.push({
      id: 'a1',
      kind: 'pass',
      from: { x: 0, y: 0 },
      to: { x: 40, y: 20 },
    })
    const scaled = scaleToSport(animation, 'ROLLER', 'FIELD')
    expect(scaled.steps[0].positions.b).toMatchObject({ x: 45.7, y: 27.5 })
    expect(scaled.steps[0].arrows[0].to).toEqual({ x: 91.4, y: 55 })
    expect(scaleToSport(animation, 'ROLLER', 'ROLLER')).toBe(animation)
  })
})

describe('parseAnimation', () => {
  it('lo vacío o roto da una animación nueva', () => {
    for (const data of [null, {}, { steps: 'no' }, []]) {
      const parsed = parseAnimation(data, 'FIELD')
      expect(parsed.steps).toHaveLength(1)
      expect(parsed.elements).toEqual([])
    }
  })

  it('descarta lo desconocido y completa lo que falta', () => {
    const parsed = parseAnimation(
      {
        teams: { A: { color: 'no-existe' } },
        elements: [
          { id: 'p1', type: 'player', team: 'Z', number: 150 },
          { id: 'p1', type: 'player' },
          { id: 'x', type: 'nave-espacial' },
        ],
        steps: [
          { id: 's1', speed: 7, positions: { p1: { x: 500, y: -50 } } },
          { id: 's2', pauseSeconds: 99, positions: {} },
        ],
      },
      'ROLLER',
    )
    expect(parsed.elements).toEqual([
      { id: 'p1', type: 'player', team: 'A', number: 99 },
    ])
    expect(parsed.teams.A.color).toBe(createAnimation().teams.A.color)
    // Dentro de la pista de patines y su margen de 2 m.
    expect(parsed.steps[0].positions.p1).toEqual({ x: 42, y: -2, rotation: 0 })
    expect(parsed.steps[0].speed).toBe(1)
    // El paso sin posición usa la del anterior.
    expect(parsed.steps[1].positions.p1).toEqual({ x: 42, y: -2, rotation: 0 })
    expect(parsed.steps[1].pauseSeconds).toBe(30)
  })

  it('lo que crea el editor se lee igual', () => {
    const animation = withPlayer(2)
    const parsed = parseAnimation(
      JSON.parse(JSON.stringify(animation)),
      'FIELD',
    )
    expect(parsed).toEqual(animation)
  })
})
