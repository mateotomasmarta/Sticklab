// Formato de la animación de un ejercicio (lo que se guarda en `animation`, JSONB).
// Está documentado en CLAUDE.md ("Formato de la animación"). Resumen:
//
// {
//   version: 1,
//   framing: 'full',                                  // cancha que se ve: 'full', 'half' o 'line23' (césped)
//   elementSize: 'medium',                            // tamaño de jugadores y bocha: 'small', 'medium', 'large' o un número (personalizado)
//   teams: { A: { color: 'green' }, B: { color: 'blue' } },
//   elements: [{ id, type, team?, number?, vision? }], // existen en todos los pasos; vision: { angle, length }
//   zones: [{ id, shape, color, x, y, width, height }], // fijas: se ven en todos los pasos
//   steps: [{
//     id, name, instruction, speed, pauseSeconds,       // pauseSeconds null = sin pausa
//     positions: { [elementId]: { x, y, rotation, via? } }, // "foto" completa; via: curva del recorrido;
//                                                        // en jugadores y arqueros, rotation es hacia dónde miran
//     texts: { [elementId]: 'texto' },                  // contenido de los textos en este paso
//     holders: { [ballId]: elementId },                 // quién tiene cada bocha en este paso (jugador o arquero)
//     arrows: [{ id, kind, team?, from: { x, y }, to: { x, y }, via? }],  // solo dibujo, de este paso
//   }],
// }
//
// Coordenadas en metros, con (0, 0) en la esquina de arriba a la izquierda de la cancha acostada:
// x va de 0 al largo y y de 0 al ancho. Giro en grados.
// Las funciones no modifican lo que reciben: devuelven una animación nueva (sirve para Zustand y deshacer).

export const ANIMATION_VERSION = 1

/**
 * Medidas de cada cancha en metros (largo × ancho) y el margen alrededor donde también se pueden
 * poner elementos (suplentes, alguien que entra, detrás del arco).
 */
export const COURTS = {
  ROLLER: { length: 40, width: 20, margin: 2 },
  FIELD: { length: 91.4, width: 55, margin: 3 },
}

/**
 * Qué parte de la cancha se ve (se guarda con el ejercicio): entera, la mitad derecha (donde ataca el
 * Equipo A) o, en césped, de la línea de 23 m de la derecha al fondo. Siempre con el margen alrededor.
 */
export const FRAMINGS = {
  full: { label: 'Entera', sports: ['FIELD', 'ROLLER'] },
  half: { label: 'Mitad', sports: ['FIELD', 'ROLLER'] },
  line23: { label: 'Línea de 23', sports: ['FIELD'] },
}

/** Distancia de la línea de 23 m al fondo, en metros (22,9 m reglamentarios). */
export const LINE_23 = 22.9

/**
 * Tamaños de jugadores y bocha: `factor` sobre el tamaño de base. Se guarda la clave o, si es
 * personalizado, el factor como número (de CUSTOM_SIZE.min a CUSTOM_SIZE.max, de a CUSTOM_SIZE.step).
 */
export const ELEMENT_SIZES = {
  small: { label: 'Chico', factor: 0.4 },
  medium: { label: 'Mediano', factor: 0.55 },
  large: { label: 'Grande', factor: 0.75 },
}

export const CUSTOM_SIZE = { min: 0.3, max: 1, step: 0.05 }

/** Factor de un tamaño guardado (clave o número). */
export function elementSizeFactor(elementSize) {
  if (typeof elementSize === 'number') return elementSize
  return (ELEMENT_SIZES[elementSize] ?? ELEMENT_SIZES.medium).factor
}

/** Un tamaño válido: la clave o un número dentro del rango (redondeado al paso); si no, Mediano. */
function cleanElementSize(elementSize) {
  if (ELEMENT_SIZES[elementSize]) return elementSize
  if (!Number.isFinite(elementSize)) return 'medium'
  const steps = Math.round(
    clamp(elementSize, CUSTOM_SIZE.min, CUSTOM_SIZE.max) / CUSTOM_SIZE.step,
  )
  return Math.round(steps * CUSTOM_SIZE.step * 100) / 100
}

/** El encuadre válido para el deporte (en patines no hay línea de 23: queda la mitad). */
export function framingFor(sport, framing) {
  if (!FRAMINGS[framing]) return 'full'
  return FRAMINGS[framing].sports.includes(sport) ? framing : 'half'
}

/**
 * Rectángulo visible de la cancha en metros ({ x0, y0, x1, y1 }) según el encuadre, con el margen.
 * Afuera de esto no se ve nada ni se puede poner nada.
 */
export function courtBounds(sport, framing = 'full') {
  const { length, width, margin } = COURTS[sport] ?? COURTS.FIELD
  const bounds = {
    x0: -margin,
    y0: -margin,
    x1: length + margin,
    y1: width + margin,
  }
  switch (framingFor(sport, framing)) {
    case 'half':
      return { ...bounds, x0: length / 2 - margin }
    case 'line23':
      return { ...bounds, x0: length - LINE_23 - margin }
    default:
      return bounds
  }
}

/** true si el punto (metros) está dentro de lo visible con ese encuadre. */
export function insideBounds(bounds, { x, y }) {
  return x >= bounds.x0 && x <= bounds.x1 && y >= bounds.y0 && y <= bounds.y1
}

/** Cuántos elementos quedan fuera de lo visible en algún paso con ese encuadre. */
export function countOutside(animation, sport, framing) {
  const bounds = courtBounds(sport, framing)
  return animation.elements.filter((element) =>
    animation.steps.some((step) => {
      const position = step.positions[element.id]
      return position && !insideBounds(bounds, position)
    }),
  ).length
}

/** Cambia el encuadre (clave de FRAMINGS). */
export function setFraming(animation, framing) {
  return FRAMINGS[framing] ? { ...animation, framing } : animation
}

/** Cambia el tamaño de jugadores y bocha (clave de ELEMENT_SIZES o un factor personalizado). */
export function setElementSize(animation, elementSize) {
  return { ...animation, elementSize: cleanElementSize(elementSize) }
}

/** Cuánto dura el movimiento de un paso a velocidad 1x, en segundos. */
export const STEP_BASE_SECONDS = 2

export const SPEEDS = [0.5, 1, 1.5, 2]

export const DEFAULT_PAUSE_SECONDS = 3
export const MAX_PAUSE_SECONDS = 30

/** Cantidad máxima de pasos de un ejercicio. */
export const MAX_STEPS = 30

export const MAX_TEXT_LENGTH = 60
export const MAX_STEP_NAME_LENGTH = 40
export const MAX_INSTRUCTION_LENGTH = 500

/**
 * Colores para los equipos (se guarda el id). `fill` es el círculo y `text` el número.
 * Sin naranja: está reservado para la bocha, los conos y el tiro.
 */
export const TEAM_COLORS = {
  maroon: { label: 'Granate', fill: '#7A1F2B', text: '#FFFFFF' },
  green: { label: 'Verde', fill: '#1F9D55', text: '#FFFFFF' },
  blue: { label: 'Azul', fill: '#2563EB', text: '#FFFFFF' },
  red: { label: 'Rojo', fill: '#DC2626', text: '#FFFFFF' },
  violet: { label: 'Violeta', fill: '#7C3AED', text: '#FFFFFF' },
  yellow: { label: 'Amarillo', fill: '#FACC15', text: '#1C1A00' },
  white: { label: 'Blanco', fill: '#F1F5F9', text: '#0F1510' },
}

export const TEAMS = ['A', 'B']

/**
 * Por defecto granate contra blanco: muy distinta luminosidad, así se distinguen también con
 * daltonismo, en blanco y negro y al sol.
 */
const DEFAULT_TEAMS = { A: { color: 'maroon' }, B: { color: 'white' } }

/**
 * Pares de colores de equipo que se confunden con daltonismo (rojo-verde, el más común) o por
 * parecerse en luminosidad (azul-violeta, amarillo-blanco).
 */
const CONFUSABLE_COLORS = [
  ['green', 'red'],
  ['blue', 'violet'],
  ['yellow', 'white'],
]

/** Si los colores de los dos equipos son iguales o difíciles de distinguir. */
export function teamColorsConfusable(a, b) {
  return (
    a === b ||
    CONFUSABLE_COLORS.some(
      ([x, y]) => (a === x && b === y) || (a === y && b === x),
    )
  )
}

/** Tipos de elemento. `team`: si pertenece a un equipo; `number`: si lleva número. */
export const ELEMENT_TYPES = {
  player: { team: true, number: true },
  goalkeeper: { team: true, number: false },
  ball: { team: false, number: false },
  cone: { team: false, number: false },
  hurdle: { team: false, number: false }, // valla
  miniGoal: { team: false, number: false }, // mini arco
  text: { team: false, number: false },
}

/** Tipos de flecha: pase, conducción, desplazamiento sin bocha y tiro. */
export const ARROW_KINDS = ['pass', 'dribble', 'run', 'shot']

// Flechas: `team` (opcional) es el equipo de quien la hace, para su color (el tiro siempre es naranja);
// sin equipo es una flecha libre. `via` (opcional) es el punto por donde pasa si es curva
// (la mitad de la curva); sin `via` es recta.

/** Formas de zona: rectángulo o elipse (la elipse ocupa el rectángulo x, y, width, height). */
export const ZONE_SHAPES = ['rect', 'ellipse']

/** Colores de zona (se guarda el id). Se dibujan sombreadas y con borde punteado. */
export const ZONE_COLORS = {
  orange: { label: 'Naranja', fill: '#F97316' },
  green: { label: 'Verde', fill: '#6ADD8D' },
  blue: { label: 'Azul', fill: '#60A5FA' },
  red: { label: 'Rojo', fill: '#F87171' },
  white: { label: 'Blanco', fill: '#F1F5F9' },
}

/** Lado mínimo de una zona, en metros. */
export const MIN_ZONE_SIZE = 0.5

/**
 * Elementos que pueden estar en un solo paso (`step` del elemento: el id del paso). Fuera de ese paso no
 * tienen posición ni texto, así no se ven ni se pueden tocar.
 */
export const STEP_ONLY_TYPES = new Set(['text'])

// Líneas: marcas sin punta (carriles, límites, recorridos) que se dibujan sobre la cancha.
// `kind` 'straight' (recta, dos puntos) o 'curve' (curva suave que pasa por todos sus puntos).
// `step` (opcional): el id del paso en el que se ven; sin él se ven en todo el ejercicio.

/** Tipos de línea. */
export const LINE_KINDS = ['straight', 'curve']

/** Trazos de línea: lisa o punteada. */
export const LINE_STYLES = {
  solid: { label: 'Lisa' },
  dashed: { label: 'Punteada' },
}

/** Grosores de línea, en píxeles de la pantalla (como las flechas, no dependen del zoom). */
export const LINE_WIDTHS = {
  thin: { label: 'Fina', pixels: 2 },
  medium: { label: 'Media', pixels: 3.5 },
  thick: { label: 'Gruesa', pixels: 6 },
}

/** Cuántos puntos puede tener una línea curva. */
export const MAX_LINE_POINTS = 40

/** Id corto al azar ("e_k3j9x2…"); el prefijo dice qué es: e elemento, s paso, a flecha, z zona. */
export function newId(prefix) {
  const bytes = crypto.getRandomValues(new Uint8Array(8))
  const random = Array.from(bytes, (byte) => byte.toString(36).padStart(2, '0'))
    .join('')
    .slice(0, 10)
  return `${prefix}_${random}`
}

/** Animación vacía: sin elementos y con un solo paso. */
export function createAnimation() {
  return {
    version: ANIMATION_VERSION,
    framing: 'full',
    elementSize: 'medium',
    teams: structuredClone(DEFAULT_TEAMS),
    elements: [],
    zones: [],
    lines: [],
    steps: [createStep()],
  }
}

/**
 * Paso nuevo. Si recibe el anterior, arranca con sus posiciones y textos
 * (así el entrenador solo mueve lo que cambia); las flechas no se copian.
 */
export function createStep(previous = null) {
  return {
    id: newId('s'),
    name: '',
    instruction: '',
    speed: 1,
    pauseSeconds: null,
    positions: previous ? structuredClone(previous.positions) : {},
    texts: previous ? { ...previous.texts } : {},
    holders: previous ? { ...previous.holders } : {},
    arrows: [],
  }
}

/** Agrega un paso después de `afterIndex` (por defecto, al final), copiando ese paso. */
export function addStep(animation, afterIndex = animation.steps.length - 1) {
  if (animation.steps.length >= MAX_STEPS) return animation
  const steps = [...animation.steps]
  const step = createStep(animation.steps[afterIndex])
  steps.splice(afterIndex + 1, 0, withoutOtherSteps(animation, step))
  return { ...animation, steps }
}

/** Saca del paso los elementos que son de un solo paso y no de este (después de copiar otro paso). */
function withoutOtherSteps(animation, step) {
  const foreign = animation.elements.filter(
    (element) => element.step && element.step !== step.id,
  )
  if (foreign.length === 0) return step
  const positions = { ...step.positions }
  const texts = { ...step.texts }
  for (const element of foreign) {
    delete positions[element.id]
    delete texts[element.id]
  }
  return { ...step, positions, texts }
}

/** Duplica un paso completo (con sus flechas y datos) y lo pone justo después. */
export function duplicateStep(animation, index) {
  const original = animation.steps[index]
  if (!original || animation.steps.length >= MAX_STEPS) return animation
  const copy = {
    ...structuredClone(original),
    id: newId('s'),
    arrows: original.arrows.map((arrow) => ({
      ...structuredClone(arrow),
      id: newId('a'),
    })),
  }
  // Lo que es solo de ese paso (textos y líneas) se copia para el paso nuevo.
  const elements = [...animation.elements]
  const lines = [...(animation.lines ?? [])]
  const cleaned = withoutOtherSteps(animation, copy)
  for (const element of animation.elements) {
    if (element.step !== original.id) continue
    const id = newId('e')
    elements.push({ ...element, id, step: copy.id })
    cleaned.positions[id] = { ...original.positions[element.id] }
    if (element.id in original.texts)
      cleaned.texts[id] = original.texts[element.id]
  }
  for (const line of animation.lines ?? [])
    if (line.step === original.id)
      lines.push({ ...structuredClone(line), id: newId('l'), step: copy.id })
  const steps = [...animation.steps]
  steps.splice(index + 1, 0, cleaned)
  return { ...animation, elements, lines, steps }
}

/** Mueve el paso de la posición `from` a la posición `to`. */
export function moveStep(animation, from, to) {
  const count = animation.steps.length
  if (from === to || from < 0 || to < 0 || from >= count || to >= count)
    return animation
  const steps = [...animation.steps]
  const [moved] = steps.splice(from, 1)
  steps.splice(to, 0, moved)
  return { ...animation, steps }
}

/** Quita un paso (siempre queda al menos uno). */
export function removeStep(animation, stepId) {
  if (animation.steps.length <= 1) return animation
  return {
    ...animation,
    // Lo que era solo de ese paso se va con él.
    elements: animation.elements.filter((element) => element.step !== stepId),
    lines: (animation.lines ?? []).filter((line) => line.step !== stepId),
    steps: animation.steps.filter((step) => step.id !== stepId),
  }
}

/** Cambia datos de un paso: `changes` con name, instruction, speed o pauseSeconds. */
export function updateStep(animation, stepId, changes) {
  return {
    ...animation,
    steps: animation.steps.map((step) =>
      step.id === stepId ? { ...step, ...changes } : step,
    ),
  }
}

/**
 * Agrega un elemento en todos los pasos, en la misma posición.
 * `element`: { type, team?, number?, id?, step? } (sin id se genera uno); `text` para los textos.
 * Con `step` (solo textos) queda únicamente en ese paso.
 */
export function addElement(
  animation,
  element,
  { x, y, rotation = 0, text = '' },
) {
  const id = element.id ?? newId('e')
  const kind = ELEMENT_TYPES[element.type]
  const created = { id, type: element.type }
  if (kind.team) created.team = element.team ?? 'A'
  if (kind.number && element.number != null) created.number = element.number
  const only =
    STEP_ONLY_TYPES.has(element.type) &&
    animation.steps.some((step) => step.id === element.step)
      ? element.step
      : null
  if (only) created.step = only

  return {
    ...animation,
    elements: [...animation.elements, created],
    steps: animation.steps.map((step) =>
      only && step.id !== only
        ? step
        : {
            ...step,
            positions: { ...step.positions, [id]: { x, y, rotation } },
            texts:
              element.type === 'text'
                ? { ...step.texts, [id]: text }
                : step.texts,
          },
    ),
  }
}

/**
 * Un texto pasa a estar solo en el paso `stepId` (sale de los demás) o, con null, en todos los pasos:
 * en los que no estaba aparece donde estaba y con lo que decía en su paso.
 */
export function setElementStep(animation, elementId, stepId) {
  const element = animation.elements.find((item) => item.id === elementId)
  if (!element || !STEP_ONLY_TYPES.has(element.type)) return animation
  if (stepId) {
    if (!animation.steps.some((step) => step.id === stepId)) return animation
    return {
      ...animation,
      elements: animation.elements.map((item) =>
        item.id === elementId ? { ...item, step: stepId } : item,
      ),
      steps: animation.steps.map((step) => {
        if (step.id === stepId) return step
        const { [elementId]: _position, ...positions } = step.positions
        const { [elementId]: _text, ...texts } = step.texts
        return { ...step, positions, texts }
      }),
    }
  }
  const source =
    animation.steps.find((step) => step.id === element.step) ??
    animation.steps.find((step) => step.positions[elementId])
  const { step: _step, ...rest } = element
  if (!source) return animation
  const { x, y, rotation } = source.positions[elementId]
  return {
    ...animation,
    elements: animation.elements.map((item) =>
      item.id === elementId ? rest : item,
    ),
    steps: animation.steps.map((step) =>
      step.positions[elementId]
        ? step
        : {
            ...step,
            positions: { ...step.positions, [elementId]: { x, y, rotation } },
            texts: {
              ...step.texts,
              [elementId]: source.texts[elementId] ?? '',
            },
          },
    ),
  }
}

/**
 * Cono de visión de jugadores y arqueros: `vision` del elemento ({ angle: apertura en grados, length: largo
 * en metros }) es igual en todos los pasos; hacia dónde mira es el `rotation` de su posición en cada paso
 * (0 = hacia la derecha, donde ataca el Equipo A; se interpola como el giro).
 */
export const VISION = {
  angle: { min: 20, max: 180, default: 70 },
  length: { min: 2, max: 40 },
  defaultLength: { FIELD: 10, ROLLER: 6 },
}

function cleanVision(vision) {
  return {
    angle: Math.round(clamp(vision.angle, VISION.angle.min, VISION.angle.max)),
    length: round(clamp(vision.length, VISION.length.min, VISION.length.max)),
  }
}

/**
 * Prende o apaga el cono de visión de un jugador o arquero. Al prenderlo mira hacia el arco rival en todos
 * los pasos (A a la derecha, B a la izquierda).
 */
export function toggleVision(animation, elementId, sport) {
  const element = animation.elements.find((item) => item.id === elementId)
  if (!element || !HOLDER_TYPES.has(element.type)) return animation
  if (element.vision) {
    const rest = { ...element }
    delete rest.vision
    return {
      ...animation,
      elements: animation.elements.map((item) =>
        item.id === elementId ? rest : item,
      ),
    }
  }
  const facing = element.team === 'B' ? 180 : 0
  return {
    ...animation,
    elements: animation.elements.map((item) =>
      item.id === elementId
        ? {
            ...item,
            vision: {
              angle: VISION.angle.default,
              length: VISION.defaultLength[sport] ?? VISION.defaultLength.FIELD,
            },
          }
        : item,
    ),
    steps: animation.steps.map((step) =>
      step.positions[elementId]
        ? {
            ...step,
            positions: {
              ...step.positions,
              [elementId]: { ...step.positions[elementId], rotation: facing },
            },
          }
        : step,
    ),
  }
}

/**
 * Hacia dónde mira un jugador o arquero en un paso (grados). Sigue en los pasos siguientes donde miraba
 * igual, aunque se haya movido (a diferencia de placeElement, no mira la posición).
 */
export function setFacing(animation, stepId, elementId, rotation) {
  const index = animation.steps.findIndex((step) => step.id === stepId)
  const before = animation.steps[index]?.positions[elementId]
  if (!before) return animation
  const old = before.rotation ?? 0
  const value = ((Math.round(rotation) % 360) + 360) % 360
  let last = index
  while (
    last + 1 < animation.steps.length &&
    (animation.steps[last + 1].positions[elementId]?.rotation ?? 0) === old
  )
    last++
  return {
    ...animation,
    steps: animation.steps.map((step, stepIndex) =>
      stepIndex < index || stepIndex > last || !step.positions[elementId]
        ? step
        : {
            ...step,
            positions: {
              ...step.positions,
              [elementId]: { ...step.positions[elementId], rotation: value },
            },
          },
    ),
  }
}

/** Cambia la apertura o el largo del cono de visión: `changes` con angle o length. */
export function updateVision(animation, elementId, changes) {
  return {
    ...animation,
    elements: animation.elements.map((element) =>
      element.id === elementId && element.vision
        ? { ...element, vision: cleanVision({ ...element.vision, ...changes }) }
        : element,
    ),
  }
}

/** Cambia datos fijos de un elemento: `changes` con team o number (null quita el número). */
export function updateElement(animation, elementId, changes) {
  return {
    ...animation,
    elements: animation.elements.map((element) => {
      if (element.id !== elementId) return element
      const kind = ELEMENT_TYPES[element.type]
      const updated = { ...element }
      if (kind.team && TEAMS.includes(changes.team)) updated.team = changes.team
      if (kind.number && 'number' in changes) {
        if (Number.isInteger(changes.number))
          updated.number = clamp(changes.number, 0, 99)
        else delete updated.number
      }
      return updated
    }),
  }
}

/** El número más chico (desde 1) que no usa ningún jugador del equipo. */
export function nextNumber(animation, team) {
  const used = new Set(
    animation.elements
      .filter((element) => element.type === 'player' && element.team === team)
      .map((element) => element.number),
  )
  let number = 1
  while (used.has(number)) number++
  return number
}

/** Cambia el color de un equipo (id de TEAM_COLORS). */
export function setTeamColor(animation, team, color) {
  if (!TEAMS.includes(team) || !TEAM_COLORS[color]) return animation
  return {
    ...animation,
    teams: { ...animation.teams, [team]: { color } },
  }
}

/** Quita un elemento de todo el ejercicio. */
export function removeElement(animation, elementId) {
  return {
    ...animation,
    elements: animation.elements.filter((element) => element.id !== elementId),
    steps: animation.steps.map((step) => {
      const { [elementId]: _position, ...positions } = step.positions
      const { [elementId]: _text, ...texts } = step.texts
      const holders = Object.fromEntries(
        Object.entries(step.holders ?? {}).filter(
          ([ball, holder]) => ball !== elementId && holder !== elementId,
        ),
      )
      return { ...step, positions, texts, holders }
    }),
  }
}

/** Tipos que pueden tener la bocha. */
export const HOLDER_TYPES = new Set(['player', 'goalkeeper'])

/** Las bochas que tiene un elemento en un paso (ids). */
export function ballsHeldBy(step, elementId) {
  return Object.entries(step.holders ?? {})
    .filter(([, holder]) => holder === elementId)
    .map(([ball]) => ball)
}

/**
 * Asigna la bocha `ballId` a `holderId` (o la deja suelta con null) en un paso y en los siguientes donde la
 * tenía el mismo de antes (hasta el primero donde ya era distinto, como al mover).
 */
export function setHolder(animation, stepId, ballId, holderId) {
  return forward(
    animation,
    stepId,
    (step) => step.holders?.[ballId] ?? null,
    (a, b) => a === b,
    (step) => {
      const { [ballId]: _old, ...holders } = step.holders ?? {}
      return {
        ...step,
        holders: holderId ? { ...holders, [ballId]: holderId } : holders,
      }
    },
  )
}

/**
 * Mueve un elemento en un paso como placeElement y, si tiene la bocha en ese paso, la bocha va con él
 * (corrida lo mismo).
 */
export function moveWithBall(animation, stepId, elementId, changes) {
  const step = animation.steps.find((item) => item.id === stepId)
  const before = step?.positions[elementId]
  let result = placeElement(animation, stepId, elementId, changes)
  if (!before || !('x' in changes || 'y' in changes)) return result
  const dx = ('x' in changes ? changes.x : before.x) - before.x
  const dy = ('y' in changes ? changes.y : before.y) - before.y
  for (const ballId of ballsHeldBy(step, elementId)) {
    const ball = step.positions[ballId]
    if (ball)
      result = placeElement(result, stepId, ballId, {
        x: round(ball.x + dx),
        y: round(ball.y + dy),
      })
  }
  return result
}

/**
 * Agrega una flecha a un paso. `arrow`: { kind, from, to, team?, via?, id? } (sin id se genera uno).
 */
export function addArrow(animation, stepId, arrow) {
  const created = cleanArrow({ ...arrow, id: arrow.id ?? newId('a') })
  if (!created) return animation
  return mapStep(animation, stepId, (step) => ({
    ...step,
    arrows: [...step.arrows, created],
  }))
}

/**
 * Cambia una flecha de un paso: `changes` con kind, team, from, to o via.
 * `team: null` la deja libre y `via: null` la vuelve recta.
 */
export function updateArrow(animation, stepId, arrowId, changes) {
  return mapStep(animation, stepId, (step) => ({
    ...step,
    arrows: step.arrows.map((arrow) =>
      arrow.id === arrowId
        ? (cleanArrow({ ...arrow, ...changes }) ?? arrow)
        : arrow,
    ),
  }))
}

/** Quita una flecha de un paso. */
export function removeArrow(animation, stepId, arrowId) {
  return mapStep(animation, stepId, (step) => ({
    ...step,
    arrows: step.arrows.filter((arrow) => arrow.id !== arrowId),
  }))
}

/** Flecha con solo los campos válidos (o null si no tiene tipo, inicio y fin). */
function cleanArrow(arrow) {
  if (
    !ARROW_KINDS.includes(arrow.kind) ||
    !isPoint(arrow.from) ||
    !isPoint(arrow.to)
  )
    return null
  const cleaned = {
    id: arrow.id,
    kind: arrow.kind,
    from: { x: arrow.from.x, y: arrow.from.y },
    to: { x: arrow.to.x, y: arrow.to.y },
  }
  if (TEAMS.includes(arrow.team)) cleaned.team = arrow.team
  if (isPoint(arrow.via)) cleaned.via = { x: arrow.via.x, y: arrow.via.y }
  return cleaned
}

function mapStep(animation, stepId, fn) {
  return {
    ...animation,
    steps: animation.steps.map((step) =>
      step.id === stepId ? fn(step) : step,
    ),
  }
}

/**
 * Agrega una zona (fija, de todo el ejercicio).
 * `zone`: { x, y, width, height, shape?, color?, id? } en metros; x, y es la esquina de arriba a la izquierda.
 */
export function addZone(animation, zone) {
  const created = cleanZone({ ...zone, id: zone.id ?? newId('z') })
  if (!created) return animation
  return { ...animation, zones: [...animation.zones, created] }
}

/** Cambia una zona: `changes` con x, y, width, height, shape o color. */
export function updateZone(animation, zoneId, changes) {
  return {
    ...animation,
    zones: animation.zones.map((zone) =>
      zone.id === zoneId ? (cleanZone({ ...zone, ...changes }) ?? zone) : zone,
    ),
  }
}

/** Quita una zona. */
export function removeZone(animation, zoneId) {
  return {
    ...animation,
    zones: animation.zones.filter((zone) => zone.id !== zoneId),
  }
}

/**
 * Agrega una línea. `line`: { kind, points: [{ x, y }…], style?, color?, width?, step?, id? } en metros.
 * Por defecto: lisa, blanca, media y en todo el ejercicio.
 */
export function addLine(animation, line) {
  const created = cleanLine(
    { ...line, id: line.id ?? newId('l') },
    animation.steps,
  )
  if (!created) return animation
  return { ...animation, lines: [...(animation.lines ?? []), created] }
}

/** Cambia una línea: `changes` con points, style, color, width o step (null: todo el ejercicio). */
export function updateLine(animation, lineId, changes) {
  return {
    ...animation,
    lines: (animation.lines ?? []).map((line) =>
      line.id === lineId
        ? (cleanLine({ ...line, ...changes }, animation.steps) ?? line)
        : line,
    ),
  }
}

/** Quita una línea. */
export function removeLine(animation, lineId) {
  return {
    ...animation,
    lines: (animation.lines ?? []).filter((line) => line.id !== lineId),
  }
}

/** Agrega un punto a una curva en la posición `index` de sus puntos. */
export function insertLinePoint(animation, lineId, index, point) {
  const line = (animation.lines ?? []).find((item) => item.id === lineId)
  if (!line || line.kind !== 'curve' || line.points.length >= MAX_LINE_POINTS)
    return animation
  const points = [...line.points]
  points.splice(index, 0, { x: round(point.x), y: round(point.y) })
  return updateLine(animation, lineId, { points })
}

/** Quita el punto `index` de una curva (siempre le quedan dos). */
export function removeLinePoint(animation, lineId, index) {
  const line = (animation.lines ?? []).find((item) => item.id === lineId)
  if (!line || line.kind !== 'curve' || line.points.length <= 2)
    return animation
  return updateLine(animation, lineId, {
    points: line.points.filter((_, position) => position !== index),
  })
}

/** Líneas que se ven en un paso: las de todo el ejercicio y las de ese paso. */
export function linesInStep(animation, stepId) {
  return (animation.lines ?? []).filter(
    (line) => !line.step || line.step === stepId,
  )
}

/** Línea con solo los campos válidos (o null si no tiene al menos dos puntos). */
function cleanLine(line, steps) {
  if (!LINE_KINDS.includes(line.kind) || !Array.isArray(line.points))
    return null
  let points = line.points
    .filter(isPoint)
    .map((point) => ({ x: round(point.x), y: round(point.y) }))
  if (line.kind === 'straight' && points.length > 2)
    points = [points[0], points.at(-1)]
  if (points.length < 2) return null
  const cleaned = {
    id: line.id,
    kind: line.kind,
    points: points.slice(0, MAX_LINE_POINTS),
    style: LINE_STYLES[line.style] ? line.style : 'solid',
    color: ZONE_COLORS[line.color] ? line.color : 'white',
    width: LINE_WIDTHS[line.width] ? line.width : 'medium',
  }
  if (line.step && steps.some((step) => step.id === line.step))
    cleaned.step = line.step
  return cleaned
}

/** Zona con solo los campos válidos (o null si le faltan medidas); forma y color por defecto. */
function cleanZone(zone) {
  if (![zone.x, zone.y, zone.width, zone.height].every(Number.isFinite))
    return null
  return {
    id: zone.id,
    shape: ZONE_SHAPES.includes(zone.shape) ? zone.shape : 'rect',
    color: ZONE_COLORS[zone.color] ? zone.color : 'orange',
    x: zone.x,
    y: zone.y,
    width: Math.max(zone.width, MIN_ZONE_SIZE),
    height: Math.max(zone.height, MIN_ZONE_SIZE),
  }
}

/**
 * Mueve o gira un elemento en un paso: `changes` con x, y o rotation.
 * El cambio sigue en los pasos siguientes donde el elemento estaba igual (hasta el primero donde
 * ya era distinto), así corregir una posición no lo deja "saltando" en los pasos de después.
 * Las curvas de los recorridos (`via`) se corren para acompañar: entera si se mueven las dos
 * puntas del recorrido y a la mitad si se mueve una sola.
 */
export function placeElement(animation, stepId, elementId, changes) {
  const index = animation.steps.findIndex((step) => step.id === stepId)
  if (index < 0) return animation
  const before = animation.steps[index].positions[elementId]
  const dx = 'x' in changes && before ? changes.x - before.x : 0
  const dy = 'y' in changes && before ? changes.y - before.y : 0

  // Último paso al que llega el cambio.
  let last = index
  while (
    last + 1 < animation.steps.length &&
    samePosition(animation.steps[last + 1].positions[elementId], before)
  )
    last++

  return {
    ...animation,
    steps: animation.steps.map((step, stepIndex) => {
      if (stepIndex < index || stepIndex > last + 1) return step
      const position = step.positions[elementId]
      if (!position) return step
      const moved =
        stepIndex <= last ? { ...position, ...changes } : { ...position }
      // Recorrido que llega a este paso: desde el anterior.
      const share = stepIndex === index || stepIndex === last + 1 ? 0.5 : 1
      if (moved.via && (dx || dy))
        moved.via = {
          x: round(moved.via.x + dx * share),
          y: round(moved.via.y + dy * share),
        }
      if (stepIndex > last && !(moved.via && (dx || dy))) return step
      return { ...step, positions: { ...step.positions, [elementId]: moved } }
    }),
  }
}

/**
 * Curva del recorrido de un elemento al llegar a un paso: `via` es el punto por donde pasa en la
 * mitad (o null para que vaya recto).
 */
export function setElementVia(animation, stepId, elementId, via) {
  return mapStep(animation, stepId, (step) => {
    const position = step.positions[elementId]
    if (!position) return step
    const { via: _old, ...rest } = position
    return {
      ...step,
      positions: {
        ...step.positions,
        [elementId]: isPoint(via)
          ? { ...rest, via: { x: via.x, y: via.y } }
          : rest,
      },
    }
  })
}

/**
 * Punto de una zona adonde va un jugador del equipo `team` que está a la altura `fromY`:
 * `choice` 'start' (el borde más cerca de su arco), 'middle' o 'end' (el más cerca del arco rival).
 * El Equipo A ataca hacia la derecha y el B hacia la izquierda. Queda un poco adentro de la zona y,
 * a lo ancho, a la altura del jugador si entra.
 */
export function zoneTarget(zone, choice, team, fromY) {
  const forward = team === 'B' ? -1 : 1
  const insetX = Math.min(zone.width * 0.15, 2)
  const insetY = Math.min(zone.height * 0.15, 2)
  const left = zone.x + insetX
  const right = zone.x + zone.width - insetX
  const centerX = zone.x + zone.width / 2
  const centerY = zone.y + zone.height / 2
  const x =
    choice === 'middle'
      ? centerX
      : (choice === 'start') === (forward === 1)
        ? left
        : right
  // Alto disponible a esa x (en la elipse se angosta hacia los costados).
  let half = zone.height / 2 - insetY
  if (zone.shape === 'ellipse') {
    const t = (x - centerX) / (zone.width / 2)
    half = (zone.height / 2) * Math.sqrt(Math.max(0, 1 - t * t)) * 0.85
  }
  return {
    x: round(x),
    y: round(clamp(fromY, centerY - half, centerY + half)),
  }
}

/** true si el punto (metros) cae dentro de la zona (rectángulo o elipse). */
export function insideZone(zone, { x, y }) {
  if (zone.shape === 'ellipse') {
    const dx = (x - (zone.x + zone.width / 2)) / (zone.width / 2)
    const dy = (y - (zone.y + zone.height / 2)) / (zone.height / 2)
    return dx * dx + dy * dy <= 1
  }
  return (
    x >= zone.x &&
    x <= zone.x + zone.width &&
    y >= zone.y &&
    y <= zone.y + zone.height
  )
}

/**
 * Agrega un paso con un movimiento después del paso `index`: la flecha `arrow` en ese paso (anuncia lo que
 * viene) y, en el paso nuevo, cada elemento de `moves` ([{ elementId, x, y }]) en su destino. Como al mover
 * a mano, el destino sigue en los pasos siguientes donde el elemento estaba igual.
 * Devuelve la animación sin cambios si ya hay MAX_STEPS pasos.
 */
export function addMoveStep(animation, index, arrow, moves, holders = []) {
  if (animation.steps.length >= MAX_STEPS) return animation
  const result = addStep(animation, index)
  return moveInStep(result, index + 1, arrow, moves, holders)
}

/**
 * Lo mismo que addMoveStep pero en el paso `index` que ya existe (no el primero): la flecha va en el
 * paso anterior. Sirve para armar varios movimientos a la vez en un mismo paso.
 * `holders`: [{ ballId, holderId }] quién tiene cada bocha desde ese paso (null: suelta).
 */
export function moveInStep(animation, index, arrow, moves, holders = []) {
  if (index < 1) return animation
  let result = addArrow(animation, animation.steps[index - 1].id, arrow)
  const stepId = result.steps[index].id
  for (const { elementId, x, y } of moves)
    result = placeElement(result, stepId, elementId, {
      x: round(x),
      y: round(y),
    })
  for (const { ballId, holderId } of holders)
    result = setHolder(result, stepId, ballId, holderId)
  return result
}

/** Cambia el contenido de un texto en un paso (y en los siguientes donde decía lo mismo). */
export function setElementText(animation, stepId, elementId, text) {
  return forward(
    animation,
    stepId,
    (step) => step.texts[elementId],
    (a, b) => a === b,
    (step) => ({ ...step, texts: { ...step.texts, [elementId]: text } }),
  )
}

/**
 * Aplica `change` al paso `stepId` y a los siguientes mientras `read(paso)` siga igual que
 * en ese paso antes del cambio.
 */
function forward(animation, stepId, read, same, change) {
  const index = animation.steps.findIndex((step) => step.id === stepId)
  if (index < 0) return animation
  const before = read(animation.steps[index])
  let following = true
  return {
    ...animation,
    steps: animation.steps.map((step, stepIndex) => {
      if (stepIndex < index) return step
      if (stepIndex === index) return change(step)
      following = following && same(read(step), before)
      return following ? change(step) : step
    }),
  }
}

function samePosition(a, b) {
  return (
    a != null &&
    b != null &&
    a.x === b.x &&
    a.y === b.y &&
    (a.rotation ?? 0) === (b.rotation ?? 0)
  )
}

/** Duración de un paso en segundos: el movimiento (salvo el primero, que es la posición inicial) más la pausa. */
export function stepDuration(step, index) {
  const move = index === 0 ? 0 : STEP_BASE_SECONDS / step.speed
  return move + (step.pauseSeconds ?? 0)
}

/**
 * Cuándo pasa cada paso, en segundos desde el inicio.
 * Por paso: `start` (empieza a moverse), `arrive` (llega a su posición) y `end` (termina la pausa).
 */
export function stepTimings(animation) {
  let time = 0
  return animation.steps.map((step, index) => {
    const start = time
    const arrive = start + (index === 0 ? 0 : STEP_BASE_SECONDS / step.speed)
    time = arrive + (step.pauseSeconds ?? 0)
    return { stepId: step.id, start, arrive, end: time }
  })
}

/** Duración total de la animación en segundos. */
export function totalDuration(animation) {
  return animation.steps.reduce(
    (total, step, index) => total + stepDuration(step, index),
    0,
  )
}

/**
 * Pasa todo a otra cancha escalando proporcionalmente: lo que estaba en el centro sigue en el centro.
 * Escala posiciones, flechas y zonas.
 */
export function scaleToSport(animation, fromSport, toSport) {
  const from = COURTS[fromSport]
  const to = COURTS[toSport]
  if (fromSport === toSport || !from || !to) return animation

  const sx = to.length / from.length
  const sy = to.width / from.width
  const point = ({ x, y }) => ({ x: round(x * sx), y: round(y * sy) })

  return {
    ...animation,
    framing: framingFor(toSport, animation.framing),
    elements: animation.elements.map((element) =>
      element.vision
        ? {
            ...element,
            vision: cleanVision({
              ...element.vision,
              length: element.vision.length * sx,
            }),
          }
        : element,
    ),
    zones: animation.zones.map((zone) => ({
      ...zone,
      ...point(zone),
      width: round(zone.width * sx),
      height: round(zone.height * sy),
    })),
    lines: (animation.lines ?? []).map((line) => ({
      ...line,
      points: line.points.map(point),
    })),
    steps: animation.steps.map((step) => ({
      ...step,
      positions: Object.fromEntries(
        Object.entries(step.positions).map(([id, position]) => [
          id,
          {
            ...position,
            ...point(position),
            ...(position.via && { via: point(position.via) }),
          },
        ]),
      ),
      arrows: step.arrows.map((arrow) => ({
        ...arrow,
        from: point(arrow.from),
        to: point(arrow.to),
        ...(arrow.via && { via: point(arrow.via) }),
      })),
    })),
  }
}

/**
 * Lee una animación guardada y la devuelve completa y válida para el editor.
 * - `{}` o `null` (ejercicios sin animación todavía) → animación vacía.
 * - Descarta lo que no se entiende (tipos desconocidos, números rotos) en vez de fallar.
 * - Completa lo que falta: si un paso no tiene la posición de un elemento, usa la del paso anterior
 *   (o el centro de la cancha), y lo mismo con los textos.
 * - Deja todo dentro de la cancha de `sport` (o de su margen).
 */
export function parseAnimation(data, sport) {
  const court = COURTS[sport] ?? COURTS.FIELD
  if (!isObject(data) || !Array.isArray(data.steps)) return createAnimation()

  const teams = structuredClone(DEFAULT_TEAMS)
  for (const team of TEAMS) {
    const color = data.teams?.[team]?.color
    if (TEAM_COLORS[color]) teams[team].color = color
  }

  // Ids de los pasos (los que no tienen, o lo tienen repetido, reciben uno nuevo).
  const stepIds = []
  for (const raw of data.steps.filter(isObject))
    stepIds.push(
      typeof raw.id === 'string' && !stepIds.includes(raw.id)
        ? raw.id
        : newId('s'),
    )

  const seen = new Set()
  const elements = (Array.isArray(data.elements) ? data.elements : [])
    .filter(
      (element) =>
        isObject(element) &&
        typeof element.id === 'string' &&
        !seen.has(element.id) &&
        ELEMENT_TYPES[element.type] &&
        seen.add(element.id),
    )
    .map((element) => {
      const kind = ELEMENT_TYPES[element.type]
      const parsed = { id: element.id, type: element.type }
      if (kind.team)
        parsed.team = TEAMS.includes(element.team) ? element.team : 'A'
      if (kind.number && Number.isInteger(element.number))
        parsed.number = clamp(element.number, 0, 99)
      if (
        HOLDER_TYPES.has(element.type) &&
        isObject(element.vision) &&
        Number.isFinite(element.vision.angle) &&
        Number.isFinite(element.vision.length)
      )
        parsed.vision = cleanVision(element.vision)
      // Un texto de un paso que ya no existe pasa a verse en todos.
      if (STEP_ONLY_TYPES.has(element.type) && stepIds.includes(element.step))
        parsed.step = element.step
      return parsed
    })

  const zones = (Array.isArray(data.zones) ? data.zones : [])
    .filter(
      (zone) =>
        isObject(zone) &&
        typeof zone.id === 'string' &&
        [zone.x, zone.y, zone.width, zone.height].every(Number.isFinite),
    )
    .map((zone) => {
      const x = clampX(zone.x, court)
      const y = clampY(zone.y, court)
      return cleanZone({
        ...zone,
        x,
        y,
        width: clamp(
          zone.width,
          MIN_ZONE_SIZE,
          court.length + court.margin - x,
        ),
        height: clamp(
          zone.height,
          MIN_ZONE_SIZE,
          court.width + court.margin - y,
        ),
      })
    })

  const center = { x: court.length / 2, y: court.width / 2, rotation: 0 }
  let previous = null
  const steps = data.steps.filter(isObject).map((raw, rawIndex) => {
    const stepId = stepIds[rawIndex]
    const positions = {}
    const texts = {}
    for (const element of elements) {
      // Lo que es de un solo paso no se completa en los demás.
      if (element.step && element.step !== stepId) continue
      const onlyHere = element.step === stepId
      const position = raw.positions?.[element.id]
      if (isPoint(position)) {
        positions[element.id] = {
          x: clampX(position.x, court),
          y: clampY(position.y, court),
          rotation: Number.isFinite(position.rotation)
            ? normalizeAngle(position.rotation)
            : 0,
        }
        if (previous && !onlyHere && isPoint(position.via))
          positions[element.id].via = clampPoint(position.via, court)
      } else {
        const { x, y, rotation } =
          (!onlyHere && previous?.positions[element.id]) || center
        positions[element.id] = { x, y, rotation }
      }

      if (element.type === 'text') {
        const text = raw.texts?.[element.id]
        texts[element.id] =
          typeof text === 'string'
            ? text.slice(0, MAX_TEXT_LENGTH)
            : onlyHere
              ? ''
              : (previous?.texts[element.id] ?? '')
      }
    }

    const holders = {}
    const rawHolders = isObject(raw.holders) ? raw.holders : {}
    for (const [ballId, holderId] of Object.entries(rawHolders)) {
      const ball = elements.find((element) => element.id === ballId)
      const holder = elements.find((element) => element.id === holderId)
      if (ball?.type === 'ball' && holder && HOLDER_TYPES.has(holder.type))
        holders[ballId] = holderId
    }

    const step = {
      id: stepId,
      name:
        typeof raw.name === 'string'
          ? raw.name.slice(0, MAX_STEP_NAME_LENGTH)
          : '',
      instruction:
        typeof raw.instruction === 'string'
          ? raw.instruction.slice(0, MAX_INSTRUCTION_LENGTH)
          : '',
      speed: SPEEDS.includes(raw.speed) ? raw.speed : 1,
      pauseSeconds: Number.isFinite(raw.pauseSeconds)
        ? clamp(raw.pauseSeconds, 0.5, MAX_PAUSE_SECONDS)
        : null,
      positions,
      texts,
      holders,
      arrows: (Array.isArray(raw.arrows) ? raw.arrows : [])
        .filter(isObject)
        .map((arrow) =>
          cleanArrow({
            ...arrow,
            id: typeof arrow.id === 'string' ? arrow.id : newId('a'),
            from: isPoint(arrow.from) && clampPoint(arrow.from, court),
            to: isPoint(arrow.to) && clampPoint(arrow.to, court),
            via: isPoint(arrow.via) && clampPoint(arrow.via, court),
          }),
        )
        .filter(Boolean),
    }
    previous = step
    return step
  })

  const lines = (Array.isArray(data.lines) ? data.lines : [])
    .filter((line) => isObject(line) && typeof line.id === 'string')
    .map((line) =>
      cleanLine(
        {
          ...line,
          points: Array.isArray(line.points)
            ? line.points
                .filter(isPoint)
                .map((point) => clampPoint(point, court))
            : [],
        },
        steps,
      ),
    )
    .filter(Boolean)

  return {
    version: ANIMATION_VERSION,
    framing: framingFor(sport, data.framing),
    elementSize: cleanElementSize(data.elementSize),
    teams,
    elements,
    zones,
    lines,
    steps: steps.length > 0 ? steps : [createStep()],
  }
}

function isObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isPoint(value) {
  return isObject(value) && Number.isFinite(value.x) && Number.isFinite(value.y)
}

function clampPoint(point, court) {
  return {
    x: clampX(point.x, court),
    y: clampY(point.y, court),
  }
}

/**
 * Lleva una posición a lo visible de la cancha de `sport` (con su margen y el encuadre), para arrastrar y
 * soltar.
 */
export function clampToCourt({ x, y }, sport, framing = 'full') {
  const bounds = courtBounds(sport, framing)
  return {
    x: round(clamp(x, bounds.x0, bounds.x1)),
    y: round(clamp(y, bounds.y0, bounds.y1)),
  }
}

/** Dentro de la cancha o de su margen. */
function clampX(x, court) {
  return clamp(x, -court.margin, court.length + court.margin)
}

function clampY(y, court) {
  return clamp(y, -court.margin, court.width + court.margin)
}

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max)
}

function normalizeAngle(degrees) {
  return ((degrees % 360) + 360) % 360
}

/** Redondea a centímetros (para que el JSON no se llene de decimales). */
function round(value) {
  return Math.round(value * 100) / 100
}
