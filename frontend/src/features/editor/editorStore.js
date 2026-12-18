import { create } from 'zustand'
import {
  emptySheet,
  sheetFromExercise,
  sheetToRequest,
} from '../exercises/sheet'
import {
  addArrow,
  addElement,
  addMoveStep,
  ballsHeldBy,
  clampToCourt,
  HOLDER_TYPES,
  moveInStep,
  moveWithBall,
  setHolder,
  MAX_STEPS,
  MAX_LINE_POINTS,
  addStep,
  duplicateStep,
  moveStep,
  addZone,
  newId,
  nextNumber,
  parseAnimation,
  removeArrow,
  removeElement,
  removeStep,
  removeZone,
  scaleToSport,
  zoneTarget,
  setElementSize,
  setElementVia,
  setElementText,
  setFraming,
  setTeamColor,
  toggleVision,
  updateArrow,
  updateElement,
  updateVision,
  setFacing,
  updateStep,
  updateZone,
  addLine,
  insertLinePoint,
  linesInStep,
  removeLine,
  removeLinePoint,
  setElementStep,
  updateLine,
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
import { TOOLS } from './tools'

/** Cuántos cambios se pueden deshacer. */
export const HISTORY_LIMIT = 100

// Estado del editor de un ejercicio. Hay uno solo: `load` lo reinicia al abrir un ejercicio.
//
// Deshacer/rehacer guarda "fotos" de { sport, animation } (las funciones de animation.js no modifican
// la animación anterior, así que guardarla es solo guardar una referencia). La ficha no entra en el
// historial: en sus campos el navegador ya deshace con Ctrl+Z.
//
// Para que un arrastre sea un solo cambio: `beginChange()` al empezar, `changeLive(fn)` mientras se
// mueve (sin historial) y `endChange()` al soltar.

export const useEditorStore = create((set, get) => ({
  /** Id del ejercicio guardado, o null si todavía no se guardó nunca. */
  exerciseId: null,
  sheet: emptySheet(),
  animation: parseAnimation(null, 'FIELD'),
  thumbnail: null,
  /** Lo último guardado (texto JSON), para saber si hay cambios. */
  saved: '',
  past: [],
  future: [],
  /** Foto de antes de un cambio en curso (arrastre), o null. */
  pending: null,
  /** Paso que se está editando (índice en animation.steps). */
  stepIndex: 0,
  /** Trayectorias en la pizarra: 'off' (ocultas), 'step' (de dónde viene en este paso) o 'all' (todo el recorrido). No se guarda. */
  trails: 'step',
  /** Herramienta elegida (clave de TOOLS): 'move' para seleccionar y arrastrar. */
  tool: 'move',
  /** Elemento, zona o flecha del paso actual seleccionado (id), o null. */
  selectedId: null,
  /** Selección múltiple: 2 o más elementos y flechas del paso actual (con ella, selectedId es null). */
  selectedIds: [],
  groupStart: null, // el paso al empezar a arrastrar un grupo
  /**
   * Vista previa: segundo de la animación que se está reproduciendo en la pizarra, o null si se
   * está editando. Cualquier cambio, elegir un paso o una herramienta, o seleccionar la corta.
   */
  previewTime: null,
  /**
   * Eligiendo el destino de un movimiento armado desde la barra flotante, o null:
   * `{ kind: 'pass', elementId }` (la bocha: a qué jugador o punto pasa) o `{ kind: 'move', elementId }`
   * (un jugador: adónde va). Al tocar una zona se suma `zone` ({ zoneId, point }) hasta elegir
   * principio, medio o final.
   */
  picking: null,
  /** Paso que armó el último "Pasar a…" o "Mover a…" (id): los siguientes movimientos van en ese mismo paso. */
  moveStepId: null,
  /** Radio de un jugador en metros, según cómo se ve la pizarra (lo actualiza Board). */
  playerRadius: 1,
  /** Línea curva que se está dibujando: { points: [{ x, y }…] } en metros, o null. */
  lineDraft: null,
  /** Punto elegido de la línea seleccionada (su índice), para "Quitar punto"; o null. */
  linePoint: null,
  /** Charla con el asistente de IA: [{ role: 'user' | 'assistant', text, applied?, error? }]. Se borra al salir. */
  assistantChat: [],

  /** Abre un ejercicio de la API (o uno nuevo con `null`): reinicia todo, incluido el historial. */
  load(exercise) {
    const sheet = exercise ? sheetFromExercise(exercise) : emptySheet()
    const animation = parseAnimation(exercise?.animation, sheet.sport)
    set({
      exerciseId: exercise?.id ?? null,
      sheet,
      animation,
      thumbnail: exercise?.thumbnail ?? null,
      saved: snapshot(sheet, animation),
      past: [],
      future: [],
      pending: null,
      stepIndex: 0,
      tool: 'move',
      selectedIds: [],
      selectedId: null,
      previewTime: null,
      picking: null,
      moveStepId: null,
      lineDraft: null,
      linePoint: null,
      assistantChat: [],
    })
  },

  setAssistantChat(update) {
    set((state) => ({ assistantChat: update(state.assistantChat) }))
  },

  /**
   * Aplica lo que armó el asistente ({ sheet, animation }) en un solo paso de deshacer, ficha incluida
   * (la foto del historial guarda la ficha anterior, así Deshacer la vuelve atrás).
   */
  applyAssistant({ sheet, animation }) {
    const current = get()
    set({
      sheet,
      animation,
      past: [
        ...current.past,
        {
          sport: current.sheet.sport,
          animation: current.animation,
          sheet: current.sheet,
        },
      ].slice(-HISTORY_LIMIT),
      future: [],
      previewTime: null,
      picking: null,
      selectedId: null,
      selectedIds: [],
      lineDraft: null,
      linePoint: null,
      stepIndex: 0,
    })
  },

  /** Board avisa el radio de un jugador en metros (para pegar la bocha al soltarla). */
  setPlayerRadius(radius) {
    if (Math.abs(get().playerRadius - radius) > 0.001)
      set({ playerRadius: radius })
  },

  /**
   * Después de soltar o agregar la bocha en el paso actual: si quedó cerca de un jugador o arquero (hasta
   * 1,6 veces su radio desde el centro), queda asignada al más cercano; si no, queda suelta. La bocha no se
   * mueve: queda donde se soltó. Sin historial: va dentro del cambio que la movió o la agregó.
   */
  attachBall(ballId) {
    const state = get()
    const step = selectStep(state)
    const ball = step.positions[ballId]
    if (!ball) return
    const radius = state.playerRadius
    let best = null
    for (const element of state.animation.elements) {
      const position = step.positions[element.id]
      if (!position || !HOLDER_TYPES.has(element.type)) continue
      const distance = Math.hypot(position.x - ball.x, position.y - ball.y)
      if (distance <= radius * 1.6 && (!best || distance < best.distance))
        best = { element, position, distance }
    }
    // Queda justo donde se soltó: solo cambia quién la tiene.
    get().changeLive((animation) =>
      setHolder(animation, step.id, ballId, best?.element.id),
    )
  },

  /** "Soltar bocha": el elemento deja de tener la bocha desde el paso actual (un paso de historial). */
  releaseBall(elementId) {
    const step = selectStep(get())
    get().change((animation) =>
      ballsHeldBy(step, elementId).reduce(
        (result, ballId) => setHolder(result, step.id, ballId, null),
        animation,
      ),
    )
  },

  /** Empieza a elegir el destino del elemento seleccionado: `kind` 'pass' (bocha) o 'move' (jugador). */
  startPicking(kind) {
    const { selectedId } = get()
    if (selectedId)
      set({
        picking: { kind, elementId: selectedId },
        tool: 'move',
        previewTime: null,
      })
  },

  /** Al tocar una zona eligiendo adónde va un jugador: falta elegir principio, medio o final. */
  pickZone(zone) {
    const { picking } = get()
    if (picking) set({ picking: { ...picking, zone } })
  },

  cancelPicking() {
    set({ picking: null })
  },

  /**
   * Arma el movimiento: la flecha en el paso actual y un paso nuevo con `moves` en su destino, y pasa a ese
   * paso con el elemento movido seleccionado. Devuelve false si ya hay demasiados pasos.
   */
  playMove(arrow, moves, holders = []) {
    const { stepIndex, animation, moveStepId } = get()
    set({ picking: null })
    const step = animation.steps[stepIndex]
    const previous = animation.steps[stepIndex - 1]
    // En el paso que armó el movimiento anterior, si lo que se mueve todavía no se movió en él: ahí mismo.
    const alreadyMoved = moves.some(({ elementId }) => {
      const before = previous?.positions[elementId]
      const now = step.positions[elementId]
      return before && now && (before.x !== now.x || before.y !== now.y)
    })
    const withId = { ...arrow, id: newId('a') }
    if (previous && step.id === moveStepId && !alreadyMoved) {
      get().change((current) =>
        moveInStep(current, stepIndex, withId, moves, holders),
      )
      set({ selectedIds: [], selectedId: moves[0].elementId })
      return true
    }
    if (animation.steps.length >= MAX_STEPS) return false
    get().change((current) =>
      addMoveStep(current, stepIndex, withId, moves, holders),
    )
    set({
      stepIndex: stepIndex + 1,
      selectedIds: [],
      selectedId: moves[0].elementId,
      moveStepId: get().animation.steps[stepIndex + 1].id,
    })
    return true
  },

  /**
   * Mueve un elemento (jugador o arquero) a `target` con flecha de desplazamiento; si tiene la bocha, de
   * conducción y la bocha va con él (a la misma distancia). En un paso nuevo, o en el que armó el
   * movimiento anterior (ver playMove).
   */
  moveElementTo(elementId, target) {
    const state = get()
    const element = state.animation.elements.find(
      (item) => item.id === elementId,
    )
    const step = selectStep(state)
    const from = step.positions[elementId]
    if (!element || !from) return true
    const { sport } = state.sheet
    const { framing } = state.animation
    const to = clampToCourt(target, sport, framing)
    const balls = ballsHeldBy(step, elementId).filter(
      (ballId) => step.positions[ballId],
    )
    const moves = [
      { elementId, ...to },
      ...balls.map((ballId) => ({
        elementId: ballId,
        ...clampToCourt(
          {
            x: to.x + step.positions[ballId].x - from.x,
            y: to.y + step.positions[ballId].y - from.y,
          },
          sport,
          framing,
        ),
      })),
    ]
    const arrow = {
      kind: balls.length > 0 ? 'dribble' : 'run',
      team: element.team,
      from: { x: from.x, y: from.y },
      to,
    }
    return get().playMove(arrow, moves)
  },

  /** Termina un movimiento a una zona: `choice` 'start', 'middle', 'end' o 'point' (donde se tocó). */
  finishZoneMove(choice) {
    const state = get()
    const { picking, animation } = state
    if (!picking?.zone) return true
    const zone = animation.zones.find((item) => item.id === picking.zone.zoneId)
    const element = animation.elements.find(
      (item) => item.id === picking.elementId,
    )
    const from = selectStep(state).positions[picking.elementId]
    if (!zone || !element || !from) {
      set({ picking: null })
      return true
    }
    const target =
      choice === 'point'
        ? picking.zone.point
        : zoneTarget(zone, choice, element.team, from.y)
    return get().moveElementTo(element.id, target)
  },

  /** Empieza la vista previa desde el segundo `time` (sin selección y con "Mover"). */
  startPreview(time) {
    set({
      previewTime: time,
      selectedIds: [],
      selectedId: null,
      tool: 'move',
      picking: null,
    })
  },

  /** Avanza la vista previa (lo llama el bucle de reproducción en cada cuadro). */
  setPreviewTime(time) {
    if (get().previewTime !== null) set({ previewTime: time })
  },

  /** Termina la vista previa y vuelve a editar el paso `stepIndex` (el que se estaba viendo). */
  stopPreview(stepIndex = get().stepIndex) {
    set({ previewTime: null, stepIndex })
  },

  /** Pasa a editar otro paso (índice). Las flechas seleccionadas son de cada paso: se deseleccionan. */
  setStepIndex(index) {
    const { animation, selectedId } = get()
    const clamped = Math.min(Math.max(index, 0), animation.steps.length - 1)
    const next = animation.steps[clamped]
    // La selección sigue solo si lo elegido también se ve en el otro paso.
    const visible =
      Boolean(next.positions[selectedId]) ||
      next.arrows.some((arrow) => arrow.id === selectedId) ||
      animation.zones.some((zone) => zone.id === selectedId) ||
      linesInStep(animation, next.id).some((line) => line.id === selectedId)
    set({
      stepIndex: clamped,
      selectedIds: [],
      selectedId: visible ? selectedId : null,
      linePoint: null,
      previewTime: null,
      picking: null,
    })
  },

  /** Agrega un paso después del actual (copia sus posiciones y textos) y lo deja como actual. */
  addStep() {
    const { stepIndex, animation } = get()
    const before = animation
    get().change((current) => addStep(current, stepIndex))
    if (get().animation !== before) get().setStepIndex(stepIndex + 1)
  },

  /** Duplica el paso actual (con sus flechas) y pasa a la copia. */
  duplicateStep() {
    const { stepIndex, animation } = get()
    const before = animation
    get().change((current) => duplicateStep(current, stepIndex))
    if (get().animation !== before) get().setStepIndex(stepIndex + 1)
  },

  /** Elimina el paso actual (siempre queda uno) y queda en el anterior. */
  removeStep() {
    const { stepIndex, animation } = get()
    if (animation.steps.length <= 1) return
    const stepId = animation.steps[stepIndex].id
    get().change((current) => removeStep(current, stepId))
    get().setStepIndex(Math.max(stepIndex - 1, 0))
  },

  /** Mueve un paso de lugar; el paso actual sigue siendo el mismo paso. */
  moveStep(from, to) {
    const { stepIndex, animation } = get()
    const currentId = animation.steps[stepIndex].id
    get().change((current) => moveStep(current, from, to))
    const index = get().animation.steps.findIndex(
      (step) => step.id === currentId,
    )
    set({ stepIndex: index })
  },

  /** Cambia datos del paso actual (velocidad, pausa…) en un paso de historial. */
  updateStep(changes) {
    const stepId = selectStep(get()).id
    get().change((animation) => updateStep(animation, stepId, changes))
  },

  /** Cambia datos del paso actual sin historial (al escribir nombre o consigna, entre beginChange y endChange). */
  updateStepLive(changes) {
    const stepId = selectStep(get()).id
    get().changeLive((animation) => updateStep(animation, stepId, changes))
  },

  setTrails(trails) {
    set({ trails })
  },

  /** Curva del recorrido de un elemento al llegar al paso actual (null: recto), sin historial. */
  setViaLive(elementId, via) {
    const stepId = selectStep(get()).id
    get().changeLive((animation) =>
      setElementVia(animation, stepId, elementId, via),
    )
  },

  /** Endereza el recorrido de un elemento en el paso actual (un paso de historial). */
  straightenPath(elementId) {
    const stepId = selectStep(get()).id
    get().change((animation) =>
      setElementVia(animation, stepId, elementId, null),
    )
  },

  /** Elige herramienta. No entra en el historial. */
  setTool(tool) {
    set({ tool, previewTime: null, picking: null, lineDraft: null })
  },

  /**
   * Selección múltiple: elige varios elementos y flechas del paso actual (con uno solo, es una selección
   * común; con ninguno, limpia). `add` suma a lo que ya estaba elegido (Shift o Ctrl).
   */
  selectMany(ids, add = false) {
    const current = add ? selectGroupIds(get()) : []
    const all = [...new Set([...current, ...ids])]
    if (all.length <= 1)
      set({ selectedIds: [], selectedId: all[0] ?? null, picking: null })
    else
      set({
        selectedIds: all,
        selectedId: null,
        previewTime: null,
        picking: null,
      })
  },

  /** Shift o Ctrl + clic: suma o saca un elemento o flecha de la selección. */
  toggleSelected(id) {
    const current = selectGroupIds(get())
    const next = current.includes(id)
      ? current.filter((item) => item !== id)
      : [...current, id]
    get().selectMany(next)
  },

  /** Empieza a arrastrar el grupo: guarda el paso como estaba (cada movimiento parte de ahí). */
  beginGroupMove() {
    get().beginChange()
    set({ groupStart: selectStep(get()) })
  },

  /** Mientras se arrastra el grupo: `delta` en metros desde el principio; `clamp` lo deja en la cancha. */
  moveGroupLive(delta, clamp) {
    const { groupStart } = get()
    if (!groupStart) return
    get().changeLive((animation) =>
      moveGroup(
        animation,
        groupStart.id,
        selectGroup(get()),
        groupStart,
        delta,
        clamp,
      ),
    )
  },

  endGroupMove() {
    set({ groupStart: null })
    get().endChange()
  },

  removeGroup() {
    const stepId = selectStep(get()).id
    const group = selectGroup(get())
    get().change((animation) => removeGroup(animation, stepId, group))
    set({ selectedIds: [], selectedId: null, picking: null })
  },

  /** Copia el grupo un poco corrido y elige la copia. */
  duplicateGroup() {
    const { sheet, animation } = get()
    const clamp = (point) => clampToCourt(point, sheet.sport, animation.framing)
    const stepId = selectStep(get()).id
    const copy = duplicateGroup(
      get().animation,
      stepId,
      selectGroup(get()),
      { x: 3, y: 3 },
      clamp,
    )
    get().change(() => copy.animation)
    get().selectMany([...copy.elementIds, ...copy.arrowIds])
  },

  setGroupTeam(team) {
    const group = selectGroup(get())
    get().change((animation) => setGroupTeam(animation, group, team))
  },

  /** 'across' (línea a lo ancho) o 'along' (a lo largo). */
  alignGroup(axis) {
    const stepId = selectStep(get()).id
    const group = selectGroup(get())
    get().change((animation) => alignGroup(animation, stepId, group, axis))
  },

  distributeGroup() {
    const stepId = selectStep(get()).id
    const group = selectGroup(get())
    get().change((animation) => distributeGroup(animation, stepId, group))
  },

  /** 'sides' (de banda a banda) o 'ends' (de arco a arco). */
  mirrorGroup(axis) {
    const stepId = selectStep(get()).id
    const group = selectGroup(get())
    get().change((animation) => mirrorGroup(animation, stepId, group, axis))
  },

  /**
   * Teclado: corre la selección (un elemento o el grupo) `delta` metros; `clamp` la deja en la cancha.
   * Cada toque es un paso de deshacer. Devuelve si había algo para mover.
   */
  nudgeSelected(delta, clamp) {
    const state = get()
    const step = selectStep(state)
    if (state.selectedIds.length) {
      const group = selectGroup(state)
      get().change((animation) =>
        moveGroup(animation, step.id, group, step, delta, clamp),
      )
      return true
    }
    const line = selectSelectedLine(state)
    if (line) {
      get().change((animation) =>
        updateLine(animation, line.id, {
          points: line.points.map((point) =>
            clamp({ x: point.x + delta.x, y: point.y + delta.y }),
          ),
        }),
      )
      return true
    }
    const position = step.positions[state.selectedId]
    if (!position) return false
    const to = clamp({ x: position.x + delta.x, y: position.y + delta.y })
    get().change((animation) =>
      moveWithBall(animation, step.id, state.selectedId, {
        x: Math.round(to.x * 100) / 100,
        y: Math.round(to.y * 100) / 100,
      }),
    )
    return true
  },

  /** Selecciona un elemento (o ninguno con null). */
  select(elementId) {
    set({
      selectedIds: [],
      selectedId: elementId,
      linePoint: null,
      previewTime: null,
      picking: null,
    })
  },

  /**
   * Agrega el elemento de una herramienta en una posición (metros) y lo selecciona.
   * Los jugadores llevan el siguiente número libre de su equipo.
   */
  /**
   * Pone los elementos de una plantilla (de templates.js) en todos los pasos, en un solo paso de
   * historial. `replace` quita antes los elementos que había (flechas y zonas quedan). Al agregar,
   * un número de jugador que ya se usa pasa al siguiente libre.
   */
  applyTemplate(elements, { replace = false } = {}) {
    get().change((animation) => {
      let result = animation
      if (replace)
        for (const element of animation.elements)
          result = removeElement(result, element.id)
      for (const { x, y, ...element } of elements) {
        const taken =
          element.type === 'player' &&
          result.elements.some(
            (other) =>
              other.type === 'player' &&
              other.team === element.team &&
              other.number === element.number,
          )
        result = addElement(
          result,
          taken
            ? { ...element, number: nextNumber(result, element.team) }
            : element,
          { x, y },
        )
      }
      return result
    })
    set({ selectedIds: [], selectedId: null, tool: 'move' })
  },

  addFromTool(toolKey, position) {
    const spec = TOOLS[toolKey]?.element
    if (!spec) return
    const id = newId('e')
    get().change((animation) =>
      addElement(
        animation,
        {
          ...spec,
          id,
          number:
            spec.type === 'player' ? nextNumber(animation, spec.team) : null,
          // Un texto nuevo va solo en el paso actual (después se puede pasar a todos).
          step: spec.type === 'text' ? selectStep(get()).id : undefined,
        },
        position,
      ),
    )
    // La bocha puesta sobre un jugador queda asignada a él.
    if (spec.type === 'ball') get().attachBall(id)
    set({ selectedIds: [], selectedId: id })
  },

  /** Agrega una flecha al paso actual ({ kind, from, to, team? }) y la selecciona. */
  addArrow(arrow) {
    const id = newId('a')
    const stepId = selectStep(get()).id
    get().change((animation) => addArrow(animation, stepId, { ...arrow, id }))
    set({ selectedIds: [], selectedId: id })
  },

  /** Cambia una flecha del paso actual (un paso de historial). */
  updateArrow(arrowId, changes) {
    const stepId = selectStep(get()).id
    get().change((animation) =>
      updateArrow(animation, stepId, arrowId, changes),
    )
  },

  /** Cambia una flecha sin historial (usar entre beginChange y endChange, al arrastrar sus manijas). */
  /** Prende o apaga el cono de visión de un jugador o arquero (un paso de historial). */
  toggleVision(elementId) {
    const { sport } = get().sheet
    get().change((animation) => toggleVision(animation, elementId, sport))
  },

  /**
   * Durante el arrastre de una manija del cono de visión (entre beginChange y endChange): `changes` con
   * rotation (hacia dónde mira en el paso actual; sigue en los siguientes donde era igual), length o angle.
   */
  updateVisionLive(elementId, { rotation, ...shape }) {
    const stepId = selectStep(get()).id
    get().changeLive((animation) => {
      let result = updateVision(animation, elementId, shape)
      if (rotation != null)
        result = setFacing(result, stepId, elementId, rotation)
      return result
    })
  },

  updateArrowLive(arrowId, changes) {
    const stepId = selectStep(get()).id
    get().changeLive((animation) =>
      updateArrow(animation, stepId, arrowId, changes),
    )
  },

  /** Un texto pasa a verse solo en el paso actual (`onlyThis`) o en todos los pasos. */
  setTextStep(elementId, onlyThis) {
    const stepId = onlyThis ? selectStep(get()).id : null
    get().change((animation) => setElementStep(animation, elementId, stepId))
  },

  /** Dibujando una curva: suma un punto (metros). */
  addLineDraftPoint(point) {
    const points = get().lineDraft?.points ?? []
    if (points.length >= MAX_LINE_POINTS) return
    set({
      lineDraft: { points: [...points, point] },
      selectedIds: [],
      selectedId: null,
      previewTime: null,
    })
  },

  /** Termina la curva que se dibuja (con dos puntos o más la agrega y la selecciona). */
  finishLineDraft() {
    const points = get().lineDraft?.points ?? []
    set({ lineDraft: null })
    if (points.length >= 2) get().addLine({ kind: 'curve', points })
  },

  /** Descarta la curva que se dibujaba y vuelve a Mover. */
  cancelLineDraft() {
    set({ lineDraft: null, tool: 'move' })
  },

  /** Agrega una línea ({ kind, points }) en todo el ejercicio y la selecciona. */
  addLine(line) {
    const id = newId('l')
    get().change((animation) => addLine(animation, { ...line, id }))
    set({ selectedIds: [], selectedId: id, linePoint: null })
  },

  /** Cambia una línea (un paso de historial). `onlyThis` en changes la pasa al paso actual o a todos. */
  updateLine(lineId, { onlyThis, ...changes }) {
    if (onlyThis !== undefined)
      changes.step = onlyThis ? selectStep(get()).id : null
    get().change((animation) => updateLine(animation, lineId, changes))
  },

  /** Cambia una línea sin historial (entre beginChange y endChange, al arrastrarla o mover sus puntos). */
  updateLineLive(lineId, changes) {
    get().changeLive((animation) => updateLine(animation, lineId, changes))
  },

  /** Elige un punto de la línea seleccionada (para quitarlo). */
  setLinePoint(index) {
    set({ linePoint: index })
  },

  /** Agrega un punto a la curva seleccionada (en la posición `index`) y lo deja elegido. */
  insertLinePoint(lineId, index, point) {
    get().change((animation) =>
      insertLinePoint(animation, lineId, index, point),
    )
    set({ linePoint: index })
  },

  /** Quita el punto elegido de la curva seleccionada. */
  removeLinePoint() {
    const { selectedId, linePoint } = get()
    if (linePoint === null) return
    get().change((animation) =>
      removeLinePoint(animation, selectedId, linePoint),
    )
    set({ linePoint: null })
  },

  /** Agrega una zona ({ x, y, width, height } en metros) y la selecciona. */
  addZone(zone) {
    const id = newId('z')
    get().change((animation) => addZone(animation, { ...zone, id }))
    set({ selectedIds: [], selectedId: id })
  },

  /** Cambia una zona (un paso de historial). */
  updateZone(zoneId, changes) {
    get().change((animation) => updateZone(animation, zoneId, changes))
  },

  /** Cambia una zona sin historial (usar entre beginChange y endChange, al moverla o cambiar su tamaño). */
  updateZoneLive(zoneId, changes) {
    get().changeLive((animation) => updateZone(animation, zoneId, changes))
  },

  /** Quita el elemento, la zona o la flecha seleccionada (o todo el grupo elegido). */
  removeSelected() {
    const state = get()
    if (state.selectedIds.length) {
      get().removeGroup()
      return
    }
    const { selectedId } = state
    if (!selectedId) return
    if (selectSelectedArrow(state)) {
      const stepId = selectStep(state).id
      get().change((animation) => removeArrow(animation, stepId, selectedId))
    } else if (selectSelectedZone(state)) {
      get().change((animation) => removeZone(animation, selectedId))
    } else if (selectSelectedLine(state)) {
      get().change((animation) => removeLine(animation, selectedId))
    } else {
      get().change((animation) => removeElement(animation, selectedId))
    }
    set({ selectedIds: [], selectedId: null, picking: null })
  },

  /** Cambia equipo o número de un elemento (un paso de historial). */
  updateElement(elementId, changes) {
    get().change((animation) => updateElement(animation, elementId, changes))
  },

  /** Cambia el color de un equipo. */
  setTeamColor(team, color) {
    get().change((animation) => setTeamColor(animation, team, color))
  },

  /** Escribe el texto de un elemento en el paso actual, sin historial (usar entre beginChange y endChange). */
  setTextLive(elementId, text) {
    const { animation, stepIndex } = get()
    const step = animation.steps[stepIndex]
    get().changeLive((current) =>
      setElementText(current, step.id, elementId, text),
    )
  },

  /** Cambia un campo de la ficha (no el deporte). No entra en el historial. */
  setField(field, value) {
    set((state) => ({ sheet: { ...state.sheet, [field]: value } }))
  },

  /** Cambia qué parte de la cancha se ve (clave de FRAMINGS). Se puede deshacer. */
  setFraming(framing) {
    get().change((animation) => setFraming(animation, framing))
    set({ selectedIds: [], selectedId: null })
  },

  /** Cambia el tamaño de jugadores y bocha (clave de ELEMENT_SIZES o un número). Se puede deshacer. */
  setElementSize(elementSize) {
    get().change((animation) => setElementSize(animation, elementSize))
  },

  /** Igual, mientras se desliza la barra de Personalizado (entre beginChange y endChange). */
  setElementSizeLive(elementSize) {
    get().changeLive((animation) => setElementSize(animation, elementSize))
  },

  /** Cambia el deporte y escala todo a la cancha nueva. Se puede deshacer. */
  setSport(sport) {
    const { sheet, animation } = get()
    if (sport === sheet.sport) return
    record(set, get, {
      sheet: { ...sheet, sport },
      animation: scaleToSport(animation, sheet.sport, sport),
    })
  },

  /** Cambio de la pizarra en un solo paso de historial: `change((animation) => addElement(animation, …))`. */
  change(update) {
    const animation = update(get().animation)
    if (animation !== get().animation) record(set, get, { animation })
  },

  /** Empieza un cambio largo (arrastre): guarda cómo estaba antes. */
  beginChange() {
    const { sheet, animation } = get()
    set({ pending: { sport: sheet.sport, animation }, previewTime: null })
  },

  /** Durante un cambio largo: actualiza la pizarra sin sumar al historial. */
  changeLive(update) {
    set((state) => ({ animation: update(state.animation) }))
  },

  /** Termina un cambio largo: si algo cambió, queda como un solo paso de historial. */
  endChange() {
    const { pending, animation, past } = get()
    if (!pending) return
    if (pending.animation === animation) {
      set({ pending: null })
      return
    }
    set({
      pending: null,
      past: [...past, pending].slice(-HISTORY_LIMIT),
      future: [],
    })
  },

  undo() {
    const { past, future, sheet, animation } = get()
    if (past.length === 0) return
    const previous = past.at(-1)
    set({
      past: past.slice(0, -1),
      future: [
        { sport: sheet.sport, animation, sheet: previous.sheet && sheet },
        ...future,
      ],
      sheet: previous.sheet ?? { ...sheet, sport: previous.sport },
      animation: previous.animation,
      stepIndex: followStep(get(), previous.animation),
      previewTime: null,
      picking: null,
    })
  },

  redo() {
    const { past, future, sheet, animation } = get()
    if (future.length === 0) return
    const next = future[0]
    set({
      past: [
        ...past,
        { sport: sheet.sport, animation, sheet: next.sheet && sheet },
      ],
      future: future.slice(1),
      sheet: next.sheet ?? { ...sheet, sport: next.sport },
      animation: next.animation,
      stepIndex: followStep(get(), next.animation),
      previewTime: null,
      picking: null,
    })
  },

  /**
   * Después de guardar: `sent` es lo que se mandó ({ sheet, animation, thumbnail }),
   * `id` el del ejercicio.
   */
  markSaved(id, sent) {
    set({
      exerciseId: id,
      saved: snapshot(sent.sheet, sent.animation),
      thumbnail: sent.thumbnail,
    })
  },
}))

/** true si hay cambios sin guardar (en la ficha o en la pizarra). */
export function selectDirty(state) {
  return snapshot(state.sheet, state.animation) !== state.saved
}

/** El paso que se está editando. */
export function selectStep(state) {
  return state.animation.steps[state.stepIndex] ?? state.animation.steps[0]
}

/** El elemento seleccionado, o null (si se deshizo su creación, ya no existe). */
/** Ids elegidos ahora: los del grupo o el seleccionado solo (sin zonas). */
function selectGroupIds(state) {
  if (state.selectedIds.length) return state.selectedIds
  if (
    !state.selectedId ||
    selectSelectedZone(state) ||
    selectSelectedLine(state)
  )
    return []
  return [state.selectedId]
}

/**
 * El grupo elegido, con lo que existe en el paso actual: { elementIds, arrowIds } (vacío sin selección
 * múltiple). Después de deshacer pueden quedar ids que ya no están: se ignoran.
 */
export function selectGroup(state) {
  const step = selectStep(state)
  const ids = new Set(state.selectedIds)
  return {
    elementIds: state.animation.elements
      .filter((element) => ids.has(element.id) && step.positions[element.id])
      .map((element) => element.id),
    arrowIds: step.arrows
      .filter((arrow) => ids.has(arrow.id))
      .map((arrow) => arrow.id),
  }
}

export function selectSelected(state) {
  // Un texto de otro paso no se ve en este: no cuenta como seleccionado.
  if (!selectStep(state).positions[state.selectedId]) return null
  return (
    state.animation.elements.find(
      (element) => element.id === state.selectedId,
    ) ?? null
  )
}

/** La flecha seleccionada (del paso actual), o null. */
export function selectSelectedArrow(state) {
  return (
    selectStep(state).arrows.find((arrow) => arrow.id === state.selectedId) ??
    null
  )
}

/** La zona seleccionada, o null. */
export function selectSelectedZone(state) {
  return (
    state.animation.zones.find((zone) => zone.id === state.selectedId) ?? null
  )
}

/** La línea seleccionada (si se ve en el paso actual), o null. */
export function selectSelectedLine(state) {
  return (
    linesInStep(state.animation, selectStep(state).id).find(
      (line) => line.id === state.selectedId,
    ) ?? null
  )
}

export const selectCanUndo = (state) => state.past.length > 0
export const selectCanRedo = (state) => state.future.length > 0

/** Al deshacer o rehacer: el índice del mismo paso en la otra animación (o el más cercano). */
function followStep(state, animation) {
  const currentId = selectStep(state).id
  const index = animation.steps.findIndex((step) => step.id === currentId)
  if (index >= 0) return index
  return Math.min(state.stepIndex, animation.steps.length - 1)
}

/** Suma la foto actual al historial y aplica el cambio. */
function record(set, get, changes) {
  const { sheet, animation, past } = get()
  set({
    ...changes,
    past: [...past, { sport: sheet.sport, animation }].slice(-HISTORY_LIMIT),
    future: [],
    previewTime: null,
  })
}

function snapshot(sheet, animation) {
  return JSON.stringify([sheetToRequest(sheet), animation])
}
