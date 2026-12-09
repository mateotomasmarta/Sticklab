import { describe, expect, it } from 'vitest'
import {
  addElement,
  addStep,
  createAnimation,
  placeElement,
  updateStep,
} from './animation'
import {
  easeInOut,
  frameAt,
  lerpRotation,
  pointOnPath,
  stepStartTime,
} from './playback'

/**
 * Jugador que va de (0, 0) en el paso 1 a (10, 0) en el paso 2 (2 s de movimiento, 1 s de pausa).
 * El paso 1 tiene una flecha.
 */
function twoSteps() {
  let animation = addElement(
    createAnimation(),
    { id: 'p1', type: 'player', team: 'A', number: 1 },
    { x: 0, y: 0 },
  )
  animation = addStep(animation)
  const [first, second] = animation.steps.map((step) => step.id)
  animation = placeElement(animation, second, 'p1', { x: 10 })
  animation = updateStep(animation, second, {
    pauseSeconds: 1,
    instruction: 'Recibe y pasa',
  })
  animation.steps[0].arrows.push({ id: 'a1', kind: 'run' })
  return { animation, first, second }
}

describe('curvas y giros', () => {
  it('easeInOut arranca y termina suave y pasa por la mitad', () => {
    expect(easeInOut(0)).toBe(0)
    expect(easeInOut(0.5)).toBe(0.5)
    expect(easeInOut(1)).toBe(1)
    expect(easeInOut(0.1)).toBeLessThan(0.1)
  })

  it('el recorrido curvo pasa por via en la mitad', () => {
    const from = { x: 0, y: 0 }
    const to = { x: 10, y: 0 }
    const via = { x: 5, y: 4 }
    expect(pointOnPath(from, to, via, 0.5)).toEqual({ x: 5, y: 4 })
    expect(pointOnPath(from, to, via, 1)).toEqual(to)
    expect(pointOnPath(from, to, null, 0.25)).toEqual({ x: 2.5, y: 0 })
  })

  it('gira por el lado corto', () => {
    expect(lerpRotation(350, 10, 0.5)).toBe(0)
    expect(lerpRotation(10, 350, 0.5)).toBe(0)
    expect(lerpRotation(0, 90, 0.5)).toBe(45)
  })
})

describe('frameAt', () => {
  it('el segundo 0 es el paso 1 quieto, con sus flechas', () => {
    const { animation } = twoSteps()
    const frame = frameAt(animation, 0)
    expect(frame).toMatchObject({ stepIndex: 0, moving: false, duration: 3 })
    expect(frame.positions.p1).toEqual({ x: 0, y: 0, rotation: 0 })
    expect(frame.arrows).toEqual([
      { arrow: animation.steps[0].arrows[0], opacity: 1 },
    ])
  })

  it('a mitad del movimiento está a mitad de camino y las flechas ya se fueron', () => {
    const { animation } = twoSteps()
    const frame = frameAt(animation, 1)
    expect(frame).toMatchObject({ stepIndex: 1, moving: true, progress: 0.5 })
    expect(frame.positions.p1.x).toBeCloseTo(5)
    expect(frame.arrows).toEqual([])
  })

  it('al principio del movimiento las flechas se desvanecen', () => {
    const { animation } = twoSteps()
    const frame = frameAt(animation, 0.4)
    expect(frame.arrows[0].opacity).toBeCloseTo(0.5)
  })

  it('al llegar queda en pausa con la consigna; después del final, quieto al final', () => {
    const { animation } = twoSteps()
    expect(frameAt(animation, 2.5)).toMatchObject({
      stepIndex: 1,
      moving: false,
      paused: true,
    })
    const end = frameAt(animation, 99)
    expect(end).toMatchObject({ stepIndex: 1, time: 3 })
    expect(end.positions.p1.x).toBe(10)
  })

  it('cada paso empieza cuando termina el anterior', () => {
    const { animation } = twoSteps()
    expect(stepStartTime(animation, 0)).toBe(0)
    expect(stepStartTime(animation, 1)).toBe(0)
    expect(stepStartTime(animation, 5)).toBe(0)
  })
})
