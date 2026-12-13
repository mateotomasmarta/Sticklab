import { describe, expect, it } from 'vitest'
import {
  MAX_STEPS,
  addElement,
  addMoveStep,
  clampToCourt,
  moveInStep,
  moveWithBall,
  removeElement,
  setHolder,
  countOutside,
  zoneTarget,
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
  teamColorsConfusable,
  totalDuration,
  updateStep,
  elementSizeFactor,
  setElementSize,
  setFacing,
  toggleVision,
  updateVision,
  addLine,
  insertLinePoint,
  linesInStep,
  removeLinePoint,
  setElementStep,
  updateLine,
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

describe('encuadre y tamaño', () => {
  it('se leen, y en patines la línea de 23 pasa a mitad', () => {
    expect(parseAnimation({ steps: [{}] }, 'FIELD')).toMatchObject({
      framing: 'full',
      elementSize: 'medium',
    })
    const data = { steps: [{}], framing: 'line23', elementSize: 'small' }
    expect(parseAnimation(data, 'FIELD').framing).toBe('line23')
    expect(parseAnimation(data, 'ROLLER').framing).toBe('half')
    expect(parseAnimation(data, 'ROLLER').elementSize).toBe('small')
    expect(
      scaleToSport(parseAnimation(data, 'FIELD'), 'FIELD', 'ROLLER').framing,
    ).toBe('half')
  })

  it('con media cancha no se puede poner nada del otro lado', () => {
    expect(clampToCourt({ x: 5, y: 10 }, 'ROLLER', 'half')).toEqual({
      x: 18,
      y: 10,
    })
    expect(clampToCourt({ x: 5, y: 10 }, 'ROLLER')).toEqual({ x: 5, y: 10 })
    // Un jugador en x = 10: fuera de la mitad.
    expect(countOutside(withPlayer(2), 'ROLLER', 'half')).toBe(1)
    expect(countOutside(withPlayer(2), 'ROLLER', 'full')).toBe(0)
  })
})

describe('movimientos armados', () => {
  const zone = { x: 10, y: 4, width: 10, height: 6, shape: 'rect' }

  it('principio y final según hacia dónde ataca el equipo', () => {
    expect(zoneTarget(zone, 'start', 'A', 5)).toEqual({ x: 11.5, y: 5 })
    expect(zoneTarget(zone, 'end', 'A', 5)).toEqual({ x: 18.5, y: 5 })
    expect(zoneTarget(zone, 'start', 'B', 5)).toEqual({ x: 18.5, y: 5 })
    expect(zoneTarget(zone, 'middle', 'A', 50)).toEqual({ x: 15, y: 9.1 })
  })

  it('agrega un paso con la flecha en el actual y el elemento en el destino', () => {
    const animation = withPlayer(2)
    const result = addMoveStep(
      animation,
      0,
      {
        id: 'a1',
        kind: 'run',
        team: 'A',
        from: { x: 10, y: 5 },
        to: { x: 20, y: 8 },
      },
      [{ elementId: 'p1', x: 20, y: 8 }],
    )
    expect(result.steps).toHaveLength(3)
    expect(result.steps[0].arrows).toHaveLength(1)
    expect(result.steps[1].positions.p1).toMatchObject({ x: 20, y: 8 })
    // Sigue en el paso de después, donde estaba igual.
    expect(result.steps[2].positions.p1).toMatchObject({ x: 20, y: 8 })
  })
})

describe('posesión de la bocha', () => {
  /** El jugador p1 con la bocha b1 pegada, en `count` pasos. */
  function withBall(count = 3) {
    let animation = addElement(
      withPlayer(1),
      { id: 'b1', type: 'ball' },
      { x: 11, y: 5 },
    )
    animation = setHolder(animation, animation.steps[0].id, 'b1', 'p1')
    for (let i = 1; i < count; i++) animation = addStep(animation)
    return animation
  }

  it('se copia en los pasos nuevos y se lee al guardar', () => {
    const animation = withBall(2)
    expect(animation.steps[1].holders).toEqual({ b1: 'p1' })
    const parsed = parseAnimation(
      JSON.parse(JSON.stringify(animation)),
      'FIELD',
    )
    expect(parsed.steps[1].holders).toEqual({ b1: 'p1' })
  })

  it('al mover al que la tiene, la bocha va con él', () => {
    const animation = withBall(2)
    const moved = moveWithBall(animation, animation.steps[1].id, 'p1', {
      x: 20,
      y: 8,
    })
    expect(moved.steps[1].positions.b1).toMatchObject({ x: 21, y: 8 })
    // En el paso anterior no cambia.
    expect(moved.steps[0].positions.b1).toMatchObject({ x: 11, y: 5 })
  })

  it('suelta, no la arrastra', () => {
    let animation = withBall(2)
    animation = setHolder(animation, animation.steps[1].id, 'b1', null)
    const moved = moveWithBall(animation, animation.steps[1].id, 'p1', {
      x: 20,
      y: 8,
    })
    expect(moved.steps[1].positions.b1).toMatchObject({ x: 11, y: 5 })
    expect(moved.steps[0].holders).toEqual({ b1: 'p1' })
  })

  it('un pase en el mismo paso cambia quién la tiene desde ahí', () => {
    let animation = addElement(
      withBall(2),
      { id: 'p2', type: 'player', team: 'A', number: 2 },
      { x: 30, y: 5 },
    )
    animation = moveInStep(
      animation,
      1,
      { id: 'a1', kind: 'pass', from: { x: 11, y: 5 }, to: { x: 30, y: 5 } },
      [{ elementId: 'b1', x: 31, y: 5 }],
      [{ ballId: 'b1', holderId: 'p2' }],
    )
    expect(animation.steps).toHaveLength(2)
    expect(animation.steps[0].arrows).toHaveLength(1)
    expect(animation.steps[1].holders).toEqual({ b1: 'p2' })
    expect(animation.steps[0].holders).toEqual({ b1: 'p1' })
  })

  it('al borrar al jugador la bocha queda suelta', () => {
    const animation = removeElement(withBall(2), 'p1')
    expect(animation.steps[0].holders).toEqual({})
  })
})

describe('visión del jugador', () => {
  it('al prenderla mira hacia el arco rival en todos los pasos', () => {
    let animation = addElement(
      withPlayer(2),
      { id: 'p2', type: 'player', team: 'B', number: 1 },
      { x: 20, y: 5 },
    )
    animation = toggleVision(animation, 'p2', 'ROLLER')
    const p2 = animation.elements.find((element) => element.id === 'p2')
    expect(p2.vision).toEqual({ angle: 70, length: 6 })
    expect(animation.steps.map((step) => step.positions.p2.rotation)).toEqual([
      180, 180,
    ])
    expect(toggleVision(animation, 'p2', 'ROLLER').elements[1].vision).toBe(
      undefined,
    )
  })

  it('apertura y largo quedan dentro de los límites y se leen al cargar', () => {
    let animation = toggleVision(withPlayer(1), 'p1', 'FIELD')
    animation = updateVision(animation, 'p1', { angle: 400, length: 1 })
    expect(animation.elements[0].vision).toEqual({ angle: 180, length: 2 })
    const parsed = parseAnimation(
      JSON.parse(JSON.stringify(animation)),
      'FIELD',
    )
    expect(parsed.elements[0].vision).toEqual({ angle: 180, length: 2 })
  })

  it('hacia dónde mira sigue en los pasos siguientes aunque se haya movido', () => {
    let animation = toggleVision(withPlayer(4), 'p1', 'FIELD')
    animation = placeElement(animation, animation.steps[2].id, 'p1', { x: 20 })
    animation = placeElement(animation, animation.steps[3].id, 'p1', {
      rotation: 90,
    })
    animation = setFacing(animation, animation.steps[0].id, 'p1', 300)
    expect(animation.steps.map((step) => step.positions.p1.rotation)).toEqual([
      300, 300, 300, 90,
    ])
  })
})

describe('tamaño de jugadores y bocha', () => {
  it('chico, mediano y grande, o un número personalizado dentro del rango', () => {
    expect(['small', 'medium', 'large'].map(elementSizeFactor)).toEqual([
      0.4, 0.55, 0.75,
    ])
    const animation = createAnimation()
    expect(setElementSize(animation, 0.62).elementSize).toBe(0.6)
    expect(setElementSize(animation, 3).elementSize).toBe(1)
    expect(setElementSize(animation, 'large').elementSize).toBe('large')
    expect(
      parseAnimation({ ...animation, elementSize: 'raro' }).elementSize,
    ).toBe('medium')
  })
})

describe('colores de los equipos', () => {
  it('por defecto granate contra blanco', () => {
    expect(createAnimation().teams).toEqual({
      A: { color: 'maroon' },
      B: { color: 'white' },
    })
  })

  it('avisa los pares difíciles de distinguir, en cualquier orden', () => {
    expect(teamColorsConfusable('green', 'red')).toBe(true)
    expect(teamColorsConfusable('red', 'green')).toBe(true)
    expect(teamColorsConfusable('violet', 'blue')).toBe(true)
    expect(teamColorsConfusable('white', 'yellow')).toBe(true)
    expect(teamColorsConfusable('blue', 'blue')).toBe(true)
    expect(teamColorsConfusable('maroon', 'white')).toBe(false)
    expect(teamColorsConfusable('green', 'blue')).toBe(false)
  })
})

describe('textos de un solo paso', () => {
  /** Tres pasos y un texto solo en el segundo. */
  function withStepText() {
    let animation = withPlayer(3)
    const [, second] = animation.steps.map((step) => step.id)
    animation = addElement(
      animation,
      { id: 't1', type: 'text', step: second },
      { x: 5, y: 5, text: 'Ojo acá' },
    )
    return { animation, second }
  }

  it('solo está en su paso', () => {
    const { animation } = withStepText()
    expect(animation.elements.at(-1).step).toBe(animation.steps[1].id)
    expect(animation.steps.map((step) => Boolean(step.positions.t1))).toEqual([
      false,
      true,
      false,
    ])
    expect(animation.steps[1].texts.t1).toBe('Ojo acá')
  })

  it('un paso nuevo copiado de ese no lo lleva; duplicarlo, sí (con otro id)', () => {
    const { animation } = withStepText()
    const added = addStep(animation, 1)
    expect(added.steps[2].positions.t1).toBeUndefined()
    const duplicated = duplicateStep(animation, 1)
    const copy = duplicated.elements.find(
      (element) => element.step === duplicated.steps[2].id,
    )
    expect(copy.id).not.toBe('t1')
    expect(duplicated.steps[2].texts[copy.id]).toBe('Ojo acá')
    expect(duplicated.steps[2].positions.t1).toBeUndefined()
  })

  it('al borrar su paso, se borra', () => {
    const { animation, second } = withStepText()
    const removed = removeStep(animation, second)
    expect(removed.elements.some((element) => element.id === 't1')).toBe(false)
  })

  it('pasa a todos los pasos y vuelve a uno', () => {
    const { animation, second } = withStepText()
    const everywhere = setElementStep(animation, 't1', null)
    expect(everywhere.elements.at(-1).step).toBeUndefined()
    for (const step of everywhere.steps) {
      expect(step.positions.t1).toEqual({ x: 5, y: 5, rotation: 0 })
      expect(step.texts.t1).toBe('Ojo acá')
    }
    const back = setElementStep(everywhere, 't1', second)
    expect(back.steps[0].positions.t1).toBeUndefined()
    expect(back.steps[1].texts.t1).toBe('Ojo acá')
  })

  it('se guarda y se lee igual; si su paso no existe, pasa a todos', () => {
    const { animation } = withStepText()
    const parsed = parseAnimation(
      JSON.parse(JSON.stringify(animation)),
      'ROLLER',
    )
    expect(parsed.steps[0].positions.t1).toBeUndefined()
    expect(parsed.steps[1].texts.t1).toBe('Ojo acá')
    const orphan = parseAnimation(
      {
        ...JSON.parse(JSON.stringify(animation)),
        elements: [{ id: 't1', type: 'text', step: 'no-existe' }],
      },
      'ROLLER',
    )
    expect(orphan.elements[0].step).toBeUndefined()
    expect(orphan.steps.every((step) => step.positions.t1)).toBe(true)
  })
})

describe('líneas', () => {
  const points = [
    { x: 1, y: 1 },
    { x: 5, y: 3 },
    { x: 9, y: 1 },
  ]

  it('por defecto lisa, blanca, media y en todo el ejercicio; la recta queda con dos puntos', () => {
    const animation = addLine(withPlayer(2), {
      id: 'l1',
      kind: 'straight',
      points,
    })
    expect(animation.lines[0]).toEqual({
      id: 'l1',
      kind: 'straight',
      points: [points[0], points[2]],
      style: 'solid',
      color: 'white',
      width: 'medium',
    })
    expect(
      addLine(withPlayer(1), { kind: 'curve', points: [points[0]] }).lines,
    ).toEqual([])
  })

  it('una de un solo paso se ve solo ahí y se va con el paso', () => {
    let animation = withPlayer(2)
    const [first, second] = animation.steps.map((step) => step.id)
    animation = addLine(animation, { id: 'l1', kind: 'curve', points })
    animation = updateLine(animation, 'l1', { step: second })
    expect(linesInStep(animation, first)).toEqual([])
    expect(linesInStep(animation, second)).toHaveLength(1)
    expect(removeStep(animation, second).lines).toEqual([])
    expect(
      updateLine(animation, 'l1', { step: null }).lines[0].step,
    ).toBeUndefined()
  })

  it('a la curva se le agregan y quitan puntos (siempre le quedan dos)', () => {
    let animation = addLine(withPlayer(1), { id: 'l1', kind: 'curve', points })
    animation = insertLinePoint(animation, 'l1', 1, { x: 3, y: 4 })
    expect(animation.lines[0].points).toHaveLength(4)
    expect(animation.lines[0].points[1]).toEqual({ x: 3, y: 4 })
    animation = removeLinePoint(animation, 'l1', 0)
    animation = removeLinePoint(animation, 'l1', 0)
    animation = removeLinePoint(animation, 'l1', 0)
    expect(animation.lines[0].points).toHaveLength(2)
  })

  it('se escalan al cambiar de cancha y se leen de lo guardado', () => {
    const animation = addLine(withPlayer(1), {
      id: 'l1',
      kind: 'straight',
      points: [
        { x: 0, y: 0 },
        { x: 40, y: 20 },
      ],
      color: 'orange',
      style: 'dashed',
    })
    const scaled = scaleToSport(animation, 'ROLLER', 'FIELD')
    expect(scaled.lines[0].points[1]).toEqual({ x: 91.4, y: 55 })
    const parsed = parseAnimation(
      JSON.parse(JSON.stringify(animation)),
      'ROLLER',
    )
    expect(parsed.lines).toEqual(animation.lines)
  })
})
