import { stepTimings } from './animation'

// Motor de la animación: cómo se ve la pizarra en cualquier momento (en segundos desde el inicio).
// Lo usan la vista previa del editor, el reproductor y la exportación a video.
//
// Línea de tiempo de cada paso (ver stepTimings): se mueve de `start` a `arrive` (desde el paso
// anterior) y queda quieto de `arrive` a `end` (su pausa). El primer paso no se mueve.
// - Movimiento: arranca y frena suave (ease-in-out). Recto, o curvo si la posición tiene `via`
//   (curva cuadrática que pasa por `via` en la mitad, como las flechas). El giro va por el lado corto.
// - Flechas: las de un paso anuncian lo que va a pasar. Se ven mientras está quieto y se desvanecen
//   en la primera parte del movimiento hacia el siguiente.
// - Textos: cambian al llegar al paso. Los de un solo paso se ven desde que se llega a ese paso hasta
//   que se arranca hacia el siguiente.
// - Líneas: las de todo el ejercicio se ven siempre; las de un solo paso, como las flechas.

/** Qué parte del movimiento tardan en desvanecerse las flechas del paso que se deja. */
const ARROW_FADE = 0.4

/** Arranque y frenada suaves (cúbica ease-in-out) para un avance lineal de 0 a 1. */
export function easeInOut(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2
}

/** Punto de un recorrido en el avance `t` (0 a 1), con la curva por `via` si la hay. */
export function pointOnPath(from, to, via, t) {
  if (!via) return { x: lerp(from.x, to.x, t), y: lerp(from.y, to.y, t) }
  // Control de la curva cuadrática que pasa por `via` en t = 0,5.
  const cx = 2 * via.x - (from.x + to.x) / 2
  const cy = 2 * via.y - (from.y + to.y) / 2
  const u = 1 - t
  return {
    x: u * u * from.x + 2 * u * t * cx + t * t * to.x,
    y: u * u * from.y + 2 * u * t * cy + t * t * to.y,
  }
}

/** Giro intermedio por el lado más corto (en grados, de 0 a 360). */
export function lerpRotation(from, to, t) {
  const delta = ((((to - from) % 360) + 540) % 360) - 180
  return (((from + delta * t) % 360) + 360) % 360
}

/**
 * Cómo se ve la animación en el segundo `time`. Devuelve:
 * - `stepIndex`: el paso hacia el que se mueve, o en el que está quieto.
 * - `moving`: true mientras se mueve; `progress`: avance del movimiento (0 a 1, sin suavizar).
 * - `paused`: true si está quieto en la pausa del paso (ahí se muestra su consigna).
 * - `positions`: { [id]: { x, y, rotation } } de cada elemento, en metros.
 * - `texts`: { [id]: texto } de los textos.
 * - `arrows`: [{ arrow, opacity }] a dibujar (las del paso que se ve, o las que se están desvaneciendo).
 * - `lines`: [{ line, opacity }] a dibujar (las de todo el ejercicio y las del paso, como las flechas).
 * - `time` y `duration`: el momento (limitado a la animación) y lo que dura en total.
 */
export function frameAt(animation, time, timings = stepTimings(animation)) {
  const { steps } = animation
  const duration = timings.at(-1).end
  const clamped = Math.min(Math.max(time, 0), duration)

  // El paso en curso: el primero que todavía no terminó (el último si ya terminó todo).
  // Justo en el final de un paso cuenta ese paso, quieto: así el segundo 0 es el paso 1
  // aunque no tenga pausa, y llegar a un paso sin pausa muestra ese paso.
  let index = timings.findIndex((timing) => clamped <= timing.end)
  if (index < 0) index = steps.length - 1
  const timing = timings[index]
  const step = steps[index]
  const moving = index > 0 && clamped < timing.arrive
  const progress = moving
    ? (clamped - timing.start) / (timing.arrive - timing.start)
    : 1

  const fixedLines = (animation.lines ?? [])
    .filter((line) => !line.step)
    .map((line) => ({ line, opacity: 1 }))
  const stepLines = (stepId, opacity) =>
    (animation.lines ?? [])
      .filter((line) => line.step === stepId)
      .map((line) => ({ line, opacity }))

  if (!moving) {
    return {
      lines: [...fixedLines, ...stepLines(step.id, 1)],
      stepIndex: index,
      moving: false,
      progress: 1,
      paused: step.pauseSeconds != null && clamped >= timing.arrive,
      positions: restingPositions(animation, step),
      texts: step.texts,
      arrows: step.arrows.map((arrow) => ({ arrow, opacity: 1 })),
      time: clamped,
      duration,
    }
  }

  const previous = steps[index - 1]
  const eased = easeInOut(progress)
  const positions = {}
  for (const element of animation.elements) {
    const from = previous.positions[element.id]
    const to = step.positions[element.id]
    if (!from || !to) continue
    const point = pointOnPath(from, to, to.via, eased)
    positions[element.id] = {
      ...point,
      rotation: lerpRotation(from.rotation ?? 0, to.rotation ?? 0, eased),
    }
  }
  const fade = Math.max(0, 1 - progress / ARROW_FADE)

  return {
    stepIndex: index,
    moving: true,
    progress,
    paused: false,
    positions,
    texts: previous.texts,
    lines: [...fixedLines, ...(fade > 0 ? stepLines(previous.id, fade) : [])],
    arrows:
      fade > 0
        ? previous.arrows.map((arrow) => ({ arrow, opacity: fade }))
        : [],
    time: clamped,
    duration,
  }
}

/** Momento en que empieza el paso `index` (para arrancar a reproducir desde ahí). */
export function stepStartTime(animation, index) {
  return stepTimings(animation)[index]?.start ?? 0
}

function restingPositions(animation, step) {
  const positions = {}
  for (const element of animation.elements) {
    const position = step.positions[element.id]
    if (position)
      positions[element.id] = {
        x: position.x,
        y: position.y,
        rotation: position.rotation ?? 0,
      }
  }
  return positions
}

function lerp(a, b, t) {
  return a + (b - a) * t
}
