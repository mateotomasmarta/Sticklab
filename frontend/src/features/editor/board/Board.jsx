import { useEffect, useId, useImperativeHandle, useRef, useState } from 'react'
import { Circle, Group, Layer, Rect, Stage, Transformer } from 'react-konva'
import { toast } from '../../../lib/toast'
import {
  clampToCourt,
  courtBounds,
  linesInStep,
  VISION,
  insideZone,
  MAX_STEPS,
  MIN_ZONE_SIZE,
  moveWithBall,
  placeElement,
} from '../animation'
import { selectGroup, selectStep, useEditorStore } from '../editorStore'
import { frameAt } from '../playback'
import {
  elementLabel,
  isArrowTool,
  isLineTool,
  ROTATABLE,
  TRAIL_TYPES,
} from '../tools'
import { ArrowShape } from './ArrowShape'
import { controlPoint, midPoint, snapRadius } from './arrows'
import { Court } from './Court'
import { Trails } from './Trails'
import { visionGeometry, VISION_COLOR } from './vision'
import { VisionShape } from './VisionShape'
import { courtView, elementRadius, toScreen, toWorld } from './courtView'
import { ElementShape } from './ElementShape'
import { FrameContent } from './FrameContent'
import { LineShape } from './LineShape'
import { keepInside, rectFromPoints, screenRect, worldRect } from './zones'
import { ZoneShape } from './ZoneShape'

const MARGIN_COLOR = '#0A100A'
const SELECTED_COLOR = '#6ADD8D'
/** Píxeles que hay que arrastrar para que sea un rectángulo de selección (menos es un toque). */
const MARQUEE_MIN = 6
/** Metros que mueve una flecha del teclado (con Shift, KEY_STEP_FAR). */
const KEY_STEP = 0.5
const KEY_STEP_FAR = 2
/** Margen del recuadro de la selección múltiple alrededor de los elementos (píxeles). */
const GROUP_BOX_GAP = 8
const ROTATION_SNAPS = Array.from({ length: 24 }, (_, index) => index * 15)
/** Una flecha más corta que esto (en píxeles) no se crea: fue un toque. */
const MIN_ARROW_LENGTH = 16
/** Una zona más chica que esto (en píxeles, de cada lado) no se crea. */
const MIN_ZONE_PIXELS = 12
/** Distancia (en píxeles) a la que la manija del medio vuelve a dejar la flecha recta. */
const STRAIGHTEN_DISTANCE = 8
/** Aro del jugador que tiene la bocha. */
const HOLDER_COLOR = '#F97316'
/** Radio mínimo (en píxeles) de la zona para tocar un elemento. */
const TOUCH_RADIUS = 16
/** Un toque más cerca que esto (píxeles) del último punto de la curva no suma otro (doble toque). */
const CURVE_POINT_GAP = 8

/**
 * Pizarra: la cancha del deporte escalada al espacio disponible, con los elementos del paso actual.
 * - Ocupa todo su contenedor (que tiene que tener tamaño propio) y se adapta al cambiar.
 * - Con "Mover": tocar un elemento lo selecciona, arrastrarlo lo mueve (un solo paso de deshacer)
 *   y tocar la cancha quita la selección. Con otra herramienta, cada toque agrega ese elemento.
 * - Vallas, mini arcos y textos seleccionados muestran una manija para girarlos (imán cada 15°).
 * - Con una herramienta de flecha, se dibuja arrastrando. Las puntas se pegan a jugadores, arqueros,
 *   bocha, conos y mini arcos (imán), y la flecha que sale de un jugador toma su equipo.
 *   Una flecha seleccionada tiene manijas en el inicio, el final y el medio (para curvarla).
 * - Con "Zona", se dibuja arrastrando de una esquina a la otra. Con "Mover", una zona se arrastra
 *   y la seleccionada tiene manijas en las esquinas para cambiar el tamaño. Van debajo de todo.
 * - Con "Línea recta", se dibuja arrastrando; con "Línea curva", tocando sus puntos (termina con Listo,
 *   doble toque o Enter). Con "Mover", una línea se arrastra entera y la seleccionada tiene una manija en
 *   cada punto; tocar una curva ya seleccionada le agrega un punto ahí.
 * `ref.current.clientToWorld(clientX, clientY)` pasa un punto de la pantalla a metros
 * (o null si está fuera de la pizarra): lo usan las herramientas para soltar elementos arrastrados.
 */
export function Board({ sport, ref }) {
  const containerRef = useRef(null)
  const stageRef = useRef(null)
  const transformerRef = useRef(null)
  const nodes = useRef(new Map())
  const [size, setSize] = useState(null)
  const hintId = useId()
  /** Flecha que se está dibujando ({ kind, from, to, team }, en metros), o null. */
  const [drawing, setDrawing] = useState(null)
  /** Zona que se está dibujando ({ x, y, width, height }, en metros), o null. */
  const [zoneDraft, setZoneDraft] = useState(null)
  /** Rectángulo de selección (en la pantalla) mientras se arrastra en un lugar vacío con Mover. */
  const [marquee, setMarquee] = useState(null)
  /** Para que el clic que termina un rectángulo no limpie la selección recién hecha. */
  const marqueeDone = useRef(false)
  /** Elemento que se arrastra con el grupo y dónde estaba al empezar (metros). */
  const groupDrag = useRef(null)
  /** Esquina opuesta (en la pantalla) mientras se arrastra una manija de zona. */
  const resizing = useRef(null)
  /** Línea recta que se está dibujando ({ points: [inicio, fin] } en metros), o null. */
  const [straightDraft, setStraightDraft] = useState(null)
  /** Línea que se arrastra entera: sus puntos al empezar (metros). */
  const lineDrag = useRef(null)
  /** Toque sobre una línea: si ya estaba seleccionada y si terminó siendo un arrastre. */
  const lineTouch = useRef(null)

  const animation = useEditorStore((state) => state.animation)
  const step = useEditorStore(selectStep)
  const tool = useEditorStore((state) => state.tool)
  const selectedId = useEditorStore((state) => state.selectedId)
  const selectedIds = useEditorStore((state) => state.selectedIds)
  const stepIndex = useEditorStore((state) => state.stepIndex)
  const trails = useEditorStore((state) => state.trails)
  const previewTime = useEditorStore((state) => state.previewTime)
  const picking = useEditorStore((state) => state.picking)
  const lineDraft = useEditorStore((state) => state.lineDraft)
  const linePoint = useEditorStore((state) => state.linePoint)

  useEffect(() => {
    const container = containerRef.current
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect
      setSize({ width: Math.floor(width), height: Math.floor(height) })
    })
    observer.observe(container)
    return () => observer.disconnect()
  }, [])

  // Las fuentes de los números y textos pueden cargar después del primer dibujo.
  const [, setFontsReady] = useState(false)
  useEffect(() => {
    document.fonts?.ready.then(() => setFontsReady(true))
  }, [])

  const framing = animation.framing
  const view = size && courtView(sport, size.width, size.height, framing)
  const viewRef = useRef(view)
  useEffect(() => {
    viewRef.current = view
  })

  // El radio de un jugador en metros, para que el store pegue la bocha al soltarla sobre uno.
  const radiusInMeters =
    view &&
    elementRadius(
      Math.min(view.width, view.height) < 420 ? 15 : 18,
      view,
      animation.elementSize,
    ) / view.scale
  useEffect(() => {
    if (radiusInMeters)
      useEditorStore.getState().setPlayerRadius(radiusInMeters)
  }, [radiusInMeters])

  useImperativeHandle(ref, () => ({
    clientToWorld(clientX, clientY) {
      const stage = stageRef.current
      const current = viewRef.current
      if (!stage || !current) return null
      const rect = stage.container().getBoundingClientRect()
      const x = clientX - rect.left
      const y = clientY - rect.top
      if (x < 0 || y < 0 || x > rect.width || y > rect.height) return null
      return clampToCourt(toWorld(current, { x, y }), sport, current.framing)
    },
  }))

  // Manija de giro sobre el elemento seleccionado, si se puede girar.
  const selected = animation.elements.find(
    (element) => element.id === selectedId,
  )
  const rotatable = Boolean(selected && ROTATABLE.has(selected.type))
  useEffect(() => {
    const transformer = transformerRef.current
    if (!transformer) return
    const node = rotatable ? nodes.current.get(selectedId) : null
    transformer.nodes(node ? [node] : [])
    transformer.getLayer()?.batchDraw()
  })

  if (!view || view.width <= 0 || view.height <= 0) {
    return <div ref={containerRef} className="absolute inset-0" />
  }

  // Radio de un jugador: según el tamaño elegido, un poco más chico si la pizarra es chica.
  const elementSize = elementRadius(
    Math.min(view.width, view.height) < 420 ? 15 : 18,
    view,
    animation.elementSize,
  )
  /**
   * Recuadro de la selección múltiple en la pantalla: abarca los elementos (con su tamaño) y las flechas
   * elegidas, con un margen. null si no hay grupo.
   */
  function groupBox(state) {
    const group = selectGroup(state)
    if (group.elementIds.length + group.arrowIds.length < 2) return null
    const current = selectStep(state)
    const points = [
      ...group.elementIds.map((id) => current.positions[id]),
      ...current.arrows
        .filter((arrow) => group.arrowIds.includes(arrow.id))
        .flatMap((arrow) => [arrow.from, arrow.to, arrow.via].filter(Boolean)),
    ].map((point) => toScreen(view, point))
    const pad = elementSize + GROUP_BOX_GAP
    const xs = points.map((point) => point.x)
    const ys = points.map((point) => point.y)
    const x = Math.min(...xs) - pad
    const y = Math.min(...ys) - pad
    return {
      x,
      y,
      width: Math.max(...xs) + pad - x,
      height: Math.max(...ys) + pad - y,
    }
  }
  const box =
    tool === 'move' && !picking ? groupBox(useEditorStore.getState()) : null

  // Para los lectores de pantalla: qué quedó elegido.
  const selectedElement = animation.elements.find(
    (element) => element.id === selectedId,
  )
  const groupSize = selectedIds.length
    ? Object.values(selectGroup(useEditorStore.getState())).flat().length
    : 0
  const visibleLines = linesInStep(animation, step.id)
  const selectedLine = visibleLines.find((line) => line.id === selectedId)
  const announcement = groupSize
    ? `${groupSize} elegidos`
    : selectedElement
      ? `${elementLabel(selectedElement)} elegido`
      : selectedLine
        ? `Línea ${selectedLine.kind === 'curve' ? 'curva' : 'recta'} elegida`
        : ''

  // Quién tiene la bocha en este paso (llevan un aro naranja).
  const holderIds = new Set(Object.values(step.holders ?? {}))
  // Vista previa: el cuadro de la animación en ese segundo (solo para mirar).
  const frame = previewTime === null ? null : frameAt(animation, previewTime)
  const store = useEditorStore.getState
  const arrowTool = isArrowTool(tool)
  const selectedArrow = step.arrows.find((arrow) => arrow.id === selectedId)
  const selectedZone = animation.zones.find((zone) => zone.id === selectedId)

  // Manija para curvar el recorrido del elemento seleccionado al llegar a este paso.
  const pathHandle = (() => {
    const element = animation.elements.find((item) => item.id === selectedId)
    if (
      tool !== 'move' ||
      trails === 'off' ||
      stepIndex === 0 ||
      !element ||
      !TRAIL_TYPES.has(element.type)
    )
      return null
    const from = animation.steps[stepIndex - 1].positions[element.id]
    const to = step.positions[element.id]
    if (!from || !to || (from.x === to.x && from.y === to.y)) return null
    const a = toScreen(view, from)
    const b = toScreen(view, to)
    return {
      middle: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 },
      position: midPoint(a, b, to.via && toScreen(view, to.via)),
    }
  })()

  /**
   * Giro en pantalla: vallas y mini arcos siguen a la cancha (también cuando está parada);
   * los textos quedan derechos con su giro; jugadores, bocha y conos no giran.
   */
  const screenRotation = (element, rotation) => {
    if (element.type === 'hurdle' || element.type === 'miniGoal')
      return rotation + view.rotation
    if (element.type === 'text') return rotation
    return 0
  }

  /** Elemento al que se pega un punto de la pantalla (imán), o null. */
  function snapAt(screenPoint) {
    let best = null
    for (const element of animation.elements) {
      const radius = snapRadius(element.type, elementSize)
      const position = step.positions[element.id]
      if (radius == null || !position) continue
      const screen = toScreen(view, position)
      const distance = Math.hypot(
        screen.x - screenPoint.x,
        screen.y - screenPoint.y,
      )
      if (distance <= radius + 8 && (!best || distance < best.distance))
        best = { element, point: { x: position.x, y: position.y }, distance }
    }
    return best
  }

  /** Punto en metros para una punta de flecha: el centro del elemento cercano o el punto, dentro de la cancha. */
  function arrowPoint(screenPoint) {
    const snap = snapAt(screenPoint)
    return {
      point:
        snap?.point ?? clampToCourt(toWorld(view, screenPoint), sport, framing),
      element: snap?.element ?? null,
    }
  }

  /** Cuánto acortar una punta que está sobre un elemento, para no taparlo. */
  function trimAt(point, gap) {
    for (const element of animation.elements) {
      const radius = snapRadius(element.type, elementSize)
      const position = step.positions[element.id]
      if (
        radius != null &&
        position &&
        Math.abs(position.x - point.x) < 0.02 &&
        Math.abs(position.y - point.y) < 0.02
      )
        return radius + gap
    }
    return 0
  }

  /** Sigue el puntero hasta que se suelta (aunque salga de la pizarra). */
  function trackPointer(onMove, onEnd) {
    const end = (domEvent) => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', end)
      window.removeEventListener('pointercancel', end)
      onEnd(domEvent.type === 'pointercancel')
    }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', end)
    window.addEventListener('pointercancel', end)
  }

  /**
   * Con Mover, arrastrar en un lugar vacío dibuja un rectángulo y al soltar elige los elementos y flechas
   * del paso que toca (con Shift o Ctrl se suman a los que ya estaban). Un toque sin arrastrar no hace nada
   * acá (el clic limpia la selección).
   */
  function startMarquee(event) {
    const stage = event.target.getStage()
    const rect = stage.container().getBoundingClientRect()
    const toStage = (domEvent) => ({
      x: domEvent.clientX - rect.left,
      y: domEvent.clientY - rect.top,
    })
    const start = toStage(event.evt)
    const add = event.evt.shiftKey || event.evt.ctrlKey || event.evt.metaKey
    let current = null
    trackPointer(
      (domEvent) => {
        current = rectFromPoints(start, toStage(domEvent))
        if (current.width >= MARQUEE_MIN || current.height >= MARQUEE_MIN)
          setMarquee(current)
      },
      (cancelled) => {
        setMarquee(null)
        if (
          cancelled ||
          !current ||
          (current.width < MARQUEE_MIN && current.height < MARQUEE_MIN)
        )
          return
        marqueeDone.current = true
        const inside = (point) => {
          const screen = toScreen(view, point)
          return (
            screen.x >= current.x &&
            screen.x <= current.x + current.width &&
            screen.y >= current.y &&
            screen.y <= current.y + current.height
          )
        }
        const { animation: latest } = store()
        const latestStep = selectStep(store())
        const ids = [
          ...latest.elements
            .filter(
              (element) =>
                latestStep.positions[element.id] &&
                inside(latestStep.positions[element.id]),
            )
            .map((element) => element.id),
          ...latestStep.arrows
            .filter((arrow) =>
              [
                arrow.from,
                arrow.to,
                midPoint(arrow.from, arrow.to, arrow.via),
              ].some(inside),
            )
            .map((arrow) => arrow.id),
        ]
        store().selectMany(ids, add)
      },
    )
  }

  /** Shift, Ctrl o Cmd + clic suma o saca de la selección; devuelve si lo hizo. */
  function toggleWithModifier(event, id) {
    const { shiftKey, ctrlKey, metaKey } = event.evt
    if (!(shiftKey || ctrlKey || metaKey)) return false
    store().toggleSelected(id)
    return true
  }

  /** Con Zona: apretar marca una esquina y soltar crea la zona hasta la esquina opuesta. */
  function startZone(toStage, domEvent) {
    const start = clampToCourt(toWorld(view, toStage(domEvent)), sport, framing)
    let current = rectFromPoints(start, start)
    setZoneDraft(current)
    trackPointer(
      (moveEvent) => {
        const point = clampToCourt(
          toWorld(view, toStage(moveEvent)),
          sport,
          framing,
        )
        current = rectFromPoints(start, point)
        setZoneDraft(current)
      },
      (cancelled) => {
        setZoneDraft(null)
        const rect = screenRect(view, current)
        if (
          !cancelled &&
          rect.width >= MIN_ZONE_PIXELS &&
          rect.height >= MIN_ZONE_PIXELS
        )
          store().addZone(current)
      },
    )
  }

  /** Con "Línea recta": apretar marca un extremo y soltar la crea hasta el otro. */
  function startStraightLine(toStage, domEvent) {
    const start = clampToCourt(toWorld(view, toStage(domEvent)), sport, framing)
    let current = { points: [start, start] }
    setStraightDraft(current)
    trackPointer(
      (moveEvent) => {
        const end = clampToCourt(
          toWorld(view, toStage(moveEvent)),
          sport,
          framing,
        )
        current = { points: [start, end] }
        setStraightDraft(current)
      },
      (cancelled) => {
        setStraightDraft(null)
        if (
          !cancelled &&
          screenDistance(current.points[0], current.points[1]) >=
            MIN_ARROW_LENGTH
        )
          store().addLine({ kind: 'straight', points: current.points })
      },
    )
  }

  /** Con "Línea curva": cada toque suma un punto (salvo que caiga sobre el último, como en un doble toque). */
  function addCurvePoint(screenPoint) {
    const point = clampToCourt(toWorld(view, screenPoint), sport, framing)
    const last = store().lineDraft?.points.at(-1)
    if (last && screenDistance(last, point) < CURVE_POINT_GAP) return
    store().addLineDraftPoint({
      x: Math.round(point.x * 100) / 100,
      y: Math.round(point.y * 100) / 100,
    })
  }

  function finishCurveAtPointer(event) {
    const { tool: current, lineDraft: draft } = store()
    const last = draft?.points.at(-1)
    if (current !== 'lineCurve' || !last) return
    const pointer = event.target.getStage().getPointerPosition()
    const screen = toScreen(view, last)
    if (
      Math.hypot(pointer.x - screen.x, pointer.y - screen.y) <= CURVE_POINT_GAP
    )
      store().finishLineDraft()
  }

  /**
   * Arrastre de una línea entera: corre todos sus puntos lo mismo, sin que ninguno salga de lo visible.
   * Recibe la posición del primer punto en la pantalla y devuelve la corrida en metros.
   */
  function lineShift(position) {
    const { points } = lineDrag.current
    const origin = points[0]
    const world = toWorld(view, position)
    const bounds = courtBounds(sport, framing)
    const xs = points.map((point) => point.x)
    const ys = points.map((point) => point.y)
    return {
      x: clampRange(
        world.x - origin.x,
        bounds.x0 - Math.min(...xs),
        bounds.x1 - Math.max(...xs),
      ),
      y: clampRange(
        world.y - origin.y,
        bounds.y0 - Math.min(...ys),
        bounds.y1 - Math.max(...ys),
      ),
    }
  }

  /** Tocar una curva ya seleccionada le agrega un punto donde se tocó (en el tramo más cercano). */
  function insertCurvePoint(line, screenPoint) {
    const points = line.points.map((point) => toScreen(view, point))
    let best = { index: 1, distance: Infinity }
    for (let index = 1; index < points.length; index++) {
      const distance = segmentDistance(
        screenPoint,
        points[index - 1],
        points[index],
      )
      if (distance < best.distance) best = { index, distance }
    }
    const world = clampToCourt(toWorld(view, screenPoint), sport, framing)
    store().insertLinePoint(line.id, best.index, world)
  }

  /** Con una herramienta de flecha, Zona o Línea recta: apretar empieza a dibujar y soltar lo crea. */
  function handleStagePointerDown(event) {
    const kind = store().tool
    if (event.evt.button > 0) return
    if (
      kind === 'move' &&
      !store().picking &&
      event.target === event.target.getStage()
    ) {
      startMarquee(event)
      return
    }
    if (!isArrowTool(kind) && kind !== 'zone' && kind !== 'lineStraight') return
    const stage = event.target.getStage()
    const rect = stage.container().getBoundingClientRect()
    const toStage = (domEvent) => ({
      x: domEvent.clientX - rect.left,
      y: domEvent.clientY - rect.top,
    })
    if (kind === 'zone') {
      startZone(toStage, event.evt)
      return
    }
    if (kind === 'lineStraight') {
      startStraightLine(toStage, event.evt)
      return
    }
    const start = arrowPoint(toStage(event.evt))
    const startScreen = toScreen(view, start.point)
    const team =
      start.element?.type === 'player' || start.element?.type === 'goalkeeper'
        ? start.element.team
        : null
    let current = { kind, from: start.point, to: start.point, team }
    setDrawing(current)

    trackPointer(
      (domEvent) => {
        current = { ...current, to: arrowPoint(toStage(domEvent)).point }
        setDrawing(current)
      },
      (cancelled) => {
        setDrawing(null)
        if (cancelled) return
        const end = toScreen(view, current.to)
        if (
          Math.hypot(end.x - startScreen.x, end.y - startScreen.y) >=
          MIN_ARROW_LENGTH
        )
          store().addArrow(current)
      },
    )
  }

  /** Arrastre de una zona entera: su esquina en la pantalla → la zona en metros, dentro de la cancha. */
  function zoneAt(zone, position) {
    const rect = screenRect(view, zone)
    const moved = worldRect(view, { ...rect, x: position.x, y: position.y })
    return keepInside(
      { ...moved, width: zone.width, height: zone.height },
      sport,
      framing,
    )
  }

  /** Manija de una esquina de zona: no pasa a la esquina opuesta y no sale de la cancha. */
  function cornerBound(position) {
    const { opposite, signX, signY } = resizing.current
    const min = MIN_ZONE_SIZE * view.scale
    const bounded = {
      x: opposite.x + signX * Math.max(min, signX * (position.x - opposite.x)),
      y: opposite.y + signY * Math.max(min, signY * (position.y - opposite.y)),
    }
    return dragBound(bounded)
  }

  /** Arrastre de una manija de la flecha seleccionada: `end` es 'from', 'to' o 'via'. */
  function handleBound(arrow, end) {
    return (position) => {
      if (end === 'via') {
        const from = toScreen(view, arrow.from)
        const to = toScreen(view, arrow.to)
        const middle = { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 }
        if (
          Math.hypot(position.x - middle.x, position.y - middle.y) <
          STRAIGHTEN_DISTANCE
        )
          return middle
        return dragBound(position)
      }
      return toScreen(view, arrowPoint(position).point)
    }
  }

  function moveHandle(arrow, end, node) {
    const screen = node.position()
    if (end === 'via') {
      const from = toScreen(view, arrow.from)
      const to = toScreen(view, arrow.to)
      const straight =
        Math.hypot(
          screen.x - (from.x + to.x) / 2,
          screen.y - (from.y + to.y) / 2,
        ) < 1
      store().updateArrowLive(arrow.id, {
        via: straight
          ? null
          : clampToCourt(toWorld(view, screen), sport, framing),
      })
      return
    }
    const { point, element } = arrowPoint(screen)
    const changes = { [end]: point }
    // Si el inicio se pega a un jugador, la flecha toma su equipo.
    if (end === 'from' && element?.team) changes.team = element.team
    store().updateArrowLive(arrow.id, changes)
  }

  /**
   * Manijas del cono de visión del elemento seleccionado: 'tip' (punta: hacia dónde mira, con imán cada
   * 15°, y el largo) y 'edge' (borde: la apertura). Devuelven la posición de la manija y los cambios.
   */
  function visionDrag(kind, element, screen) {
    const { center } = visionGeometry(
      view,
      element.vision,
      step.positions[element.id],
    )
    const dx = screen.x - center.x
    const dy = screen.y - center.y
    const pointer = (Math.atan2(dy, dx) * 180) / Math.PI
    const distance = Math.hypot(dx, dy)
    const facing = (step.positions[element.id].rotation ?? 0) + view.rotation
    if (kind === 'tip') {
      const snapped = Math.round(pointer / 15) * 15
      const screenAngle = Math.abs(pointer - snapped) < 6 ? snapped : pointer
      const length = Math.min(
        VISION.length.max,
        Math.max(VISION.length.min, distance / view.scale),
      )
      const rotation =
        ((Math.round(screenAngle - view.rotation) % 360) + 360) % 360
      return {
        position: polar(center, screenAngle, length * view.scale),
        changes: { rotation, length },
      }
    }
    // Apertura: el doble de lo que se separa el puntero de hacia dónde mira, de a 5°.
    const half = Math.abs(((pointer - facing + 540) % 360) - 180)
    const angle = Math.min(
      VISION.angle.max,
      Math.max(VISION.angle.min, Math.round((half * 2) / 5) * 5),
    )
    return {
      position: polar(
        center,
        facing + angle / 2,
        element.vision.length * view.scale,
      ),
      changes: { angle },
    }
  }

  /** Distancia en píxeles de la pantalla entre dos puntos en metros. */
  function screenDistance(a, b) {
    const p = toScreen(view, a)
    const q = toScreen(view, b)
    return Math.hypot(p.x - q.x, p.y - q.y)
  }

  /** El elemento tocado en un punto de la pantalla (el más cercano), que cumpla `accept`, o null. */
  function elementAt(screenPoint, accept) {
    let best = null
    for (const element of animation.elements) {
      const position = step.positions[element.id]
      if (!position || !accept(element)) continue
      const screen = toScreen(view, position)
      const distance = Math.hypot(
        screen.x - screenPoint.x,
        screen.y - screenPoint.y,
      )
      const radius = snapRadius(element.type, elementSize) ?? elementSize
      if (
        distance <= Math.max(radius + 8, TOUCH_RADIUS) &&
        (!best || distance < best.distance)
      )
        best = { element, distance }
    }
    return best?.element ?? null
  }

  /** El elemento de tipo `types` más cerca de `point` (metros) a menos de `pixels`, o null. */
  function nearest(point, types, pixels) {
    let best = null
    for (const element of animation.elements) {
      const position = step.positions[element.id]
      if (!position || !types.includes(element.type)) continue
      const distance = screenDistance(point, position)
      if (distance <= pixels && (!best || distance < best.distance))
        best = { element, distance }
    }
    return best?.element ?? null
  }

  /**
   * Eligiendo el destino de "Pasar a…" o "Mover a…": arma el movimiento según lo tocado.
   * - Pase: a un jugador o arquero (la bocha queda pegada adelante de él) o a un punto.
   * - Mover: al lado de un elemento (cono, valla, otro jugador…), a una zona (falta elegir principio, medio
   *   o final) o a un punto. Si lleva la bocha, la lleva con él.
   */
  function pickAt(screenPoint) {
    const { picking: current } = store()
    const source = animation.elements.find(
      (element) => element.id === current.elementId,
    )
    const from = source && step.positions[source.id]
    if (!from) {
      store().cancelPicking()
      return
    }
    const world = clampToCourt(toWorld(view, screenPoint), sport, framing)
    const ballRadius = elementSize * 0.42
    let done

    if (current.kind === 'pass') {
      const receiver = elementAt(
        screenPoint,
        (element) => element.type === 'player' || element.type === 'goalkeeper',
      )
      const at = receiver ? step.positions[receiver.id] : world
      // Pegada al receptor, del lado hacia donde ataca su equipo.
      const forward = receiver?.team === 'B' ? -1 : 1
      const ballTo = receiver
        ? clampToCourt(
            {
              x: at.x + (forward * (elementSize + ballRadius)) / view.scale,
              y: at.y,
            },
            sport,
            framing,
          )
        : world
      // Quién pasa: el que la tiene asignada o, si no, el jugador pegado a la bocha.
      const holderId = step.holders?.[source.id]
      const passer =
        animation.elements.find((element) => element.id === holderId) ??
        nearest(from, ['player', 'goalkeeper'], elementSize + ballRadius + 10)
      done = store().playMove(
        {
          kind: 'pass',
          team: passer?.team ?? null,
          from: { x: from.x, y: from.y },
          to: { x: at.x, y: at.y },
        },
        [{ elementId: source.id, ...ballTo }],
        // Desde ahí la tiene el que recibe (pasada a un punto, queda suelta).
        [{ ballId: source.id, holderId: receiver?.id ?? null }],
      )
    } else {
      const other = elementAt(
        screenPoint,
        (element) =>
          element.id !== source.id &&
          element.type !== 'ball' &&
          element.type !== 'text',
      )
      if (other) {
        // Al lado del elemento, del lado de donde viene.
        const a = toScreen(view, step.positions[other.id])
        const b = toScreen(view, from)
        const length = Math.hypot(b.x - a.x, b.y - a.y)
        const [ux, uy] =
          length < 1 ? [0, 1] : [(b.x - a.x) / length, (b.y - a.y) / length]
        const gap =
          (snapRadius(other.type, elementSize) ?? elementSize) + elementSize + 2
        done = store().moveElementTo(
          source.id,
          toWorld(view, { x: a.x + ux * gap, y: a.y + uy * gap }),
        )
      } else {
        const zone = animation.zones.findLast((item) => insideZone(item, world))
        if (zone) {
          store().pickZone({ zoneId: zone.id, point: world })
          return
        }
        done = store().moveElementTo(source.id, world)
      }
    }
    if (!done)
      toast.error(`Ya hay ${MAX_STEPS} pasos: no se pueden agregar más.`)
  }

  function handleStageClick(event) {
    if (marqueeDone.current) {
      marqueeDone.current = false
      return
    }
    if (store().picking) {
      if (!store().picking.zone)
        pickAt(event.target.getStage().getPointerPosition())
      return
    }
    const { tool: currentTool, addFromTool, select } = store()
    if (currentTool === 'lineCurve') {
      addCurvePoint(event.target.getStage().getPointerPosition())
      return
    }
    if (
      isArrowTool(currentTool) ||
      currentTool === 'zone' ||
      currentTool === 'lineStraight'
    )
      return
    if (currentTool !== 'move') {
      const pointer = event.target.getStage().getPointerPosition()
      addFromTool(
        currentTool,
        clampToCourt(toWorld(view, pointer), sport, framing),
      )
      return
    }
    if (event.target === event.target.getStage()) select(null)
  }

  function dragBound(position) {
    return toScreen(view, clampToCourt(toWorld(view, position), sport, framing))
  }

  function moveLive(elementId, node) {
    const world = clampToCourt(toWorld(view, node.position()), sport, framing)
    store().changeLive((current) =>
      moveWithBall(current, selectStep(store()).id, elementId, world),
    )
  }

  function rotateLive(element, node) {
    const rotation = Math.round(
      node.rotation() - (element.type === 'text' ? 0 : view.rotation),
    )
    store().changeLive((current) =>
      placeElement(current, selectStep(store()).id, element.id, {
        rotation: ((rotation % 360) + 360) % 360,
      }),
    )
  }

  /**
   * Teclado en la pizarra (con el foco en ella): Tab / Shift+Tab eligen el elemento siguiente o anterior
   * del paso (pasado el último, el Tab sigue a lo que viene después en la página: no queda atrapado) y las
   * flechas mueven lo elegido, en la dirección de la pantalla aunque la cancha esté parada.
   */
  function handleKeyDown(event) {
    if (frame || store().picking) return
    if (event.key === 'Tab') {
      const ids = animation.elements
        .filter((element) => step.positions[element.id])
        .map((element) => element.id)
      const current = ids.indexOf(store().selectedId)
      const next =
        current === -1
          ? event.shiftKey
            ? ids.length - 1
            : 0
          : current + (event.shiftKey ? -1 : 1)
      if (next < 0 || next >= ids.length) {
        store().select(null)
        return
      }
      event.preventDefault()
      store().setTool('move')
      store().select(ids[next])
      return
    }
    const directions = {
      ArrowLeft: { x: -1, y: 0 },
      ArrowRight: { x: 1, y: 0 },
      ArrowUp: { x: 0, y: -1 },
      ArrowDown: { x: 0, y: 1 },
    }
    const direction = directions[event.key]
    if (!direction || event.ctrlKey || event.metaKey || event.altKey) return
    // De la pantalla a la cancha (con la cancha parada, "arriba" es otro eje), en metros.
    const origin = toWorld(view, { x: 0, y: 0 })
    const moved = toWorld(view, direction)
    const length = Math.hypot(moved.x - origin.x, moved.y - origin.y) || 1
    const meters = event.shiftKey ? KEY_STEP_FAR : KEY_STEP
    const delta = {
      x: ((moved.x - origin.x) / length) * meters,
      y: ((moved.y - origin.y) / length) * meters,
    }
    if (
      store().nudgeSelected(delta, (point) =>
        clampToCourt(point, sport, framing),
      )
    )
      event.preventDefault()
  }

  return (
    <div
      ref={containerRef}
      className="absolute inset-0 flex items-center justify-center"
    >
      <div
        role="application"
        tabIndex={0}
        aria-label={`Pizarra: cancha de hockey sobre ${sport === 'ROLLER' ? 'patines' : 'césped'}, ${animation.elements.length} elementos`}
        aria-describedby={hintId}
        onKeyDown={handleKeyDown}
        className="touch-none overflow-hidden rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-dark-primary"
        style={{
          cursor: tool === 'move' && !picking ? 'default' : 'crosshair',
        }}
      >
        <p id={hintId} className="sr-only">
          Tab y Shift más Tab eligen los elementos del paso, las flechas los
          mueven (con Shift, más lejos), Suprimir los borra y Escape quita la
          selección.
        </p>
        <p aria-live="polite" className="sr-only">
          {announcement}
        </p>
        <Stage
          ref={stageRef}
          width={view.width}
          height={view.height}
          onPointerDown={
            frame
              ? () => store().stopPreview(frame.stepIndex)
              : handleStagePointerDown
          }
          onPointerClick={frame ? undefined : handleStageClick}
          // Doble toque o doble clic termina la curva que se dibuja (solo si los dos toques caen en el
          // mismo lugar: dos toques rápidos en lugares distintos son dos puntos).
          onDblClick={finishCurveAtPointer}
          onDblTap={finishCurveAtPointer}
        >
          <Layer listening={false}>
            <Rect width={view.width} height={view.height} fill={MARGIN_COLOR} />
            <Group
              x={view.x}
              y={view.y}
              rotation={view.rotation}
              scaleX={view.scale}
              scaleY={view.scale}
            >
              <Court sport={sport} />
            </Group>
          </Layer>

          {frame ? (
            <Layer listening={false}>
              <FrameContent
                animation={animation}
                frame={frame}
                view={view}
                size={elementSize}
              />
            </Layer>
          ) : (
            <Layer>
              {animation.zones.map((zone) => (
                <ZoneShape
                  key={zone.id}
                  zone={zone}
                  rect={screenRect(view, zone)}
                  selected={zone.id === selectedId}
                  draggable={tool === 'move' && !picking}
                  dragBoundFunc={(position) =>
                    screenRect(view, zoneAt(zone, position))
                  }
                  onPointerDown={() => {
                    if (store().tool === 'move' && !store().picking)
                      store().select(zone.id)
                  }}
                  onDragStart={() => {
                    store().select(zone.id)
                    store().beginChange()
                  }}
                  onDragMove={(event) => {
                    const { x, y } = zoneAt(zone, event.target.position())
                    store().updateZoneLive(zone.id, { x, y })
                  }}
                  onDragEnd={() => store().endChange()}
                />
              ))}
              {visibleLines.map((line) => (
                <LineShape
                  key={line.id}
                  line={line}
                  points={line.points.map((point) => toScreen(view, point))}
                  selected={line.id === selectedId}
                  draggable={tool === 'move' && !picking}
                  dragBoundFunc={(position) => {
                    if (!lineDrag.current) return position
                    const shift = lineShift(position)
                    const origin = lineDrag.current.points[0]
                    return toScreen(view, {
                      x: origin.x + shift.x,
                      y: origin.y + shift.y,
                    })
                  }}
                  onPointerDown={() => {
                    if (store().tool !== 'move' || store().picking) return
                    lineTouch.current = {
                      id: line.id,
                      wasSelected: store().selectedId === line.id,
                      dragged: false,
                    }
                    if (store().selectedId !== line.id) store().select(line.id)
                  }}
                  onPointerClick={(event) => {
                    const touch = lineTouch.current
                    lineTouch.current = null
                    if (
                      !touch ||
                      touch.id !== line.id ||
                      touch.dragged ||
                      !touch.wasSelected ||
                      line.kind !== 'curve'
                    )
                      return
                    insertCurvePoint(
                      line,
                      event.target.getStage().getPointerPosition(),
                    )
                  }}
                  onDragStart={() => {
                    if (lineTouch.current) lineTouch.current.dragged = true
                    lineDrag.current = { points: line.points }
                    store().select(line.id)
                    store().beginChange()
                  }}
                  onDragMove={(event) => {
                    if (!lineDrag.current) return
                    const shift = lineShift(event.target.position())
                    store().updateLineLive(line.id, {
                      points: lineDrag.current.points.map((point) => ({
                        x: point.x + shift.x,
                        y: point.y + shift.y,
                      })),
                    })
                  }}
                  onDragEnd={() => {
                    lineDrag.current = null
                    store().endChange()
                  }}
                />
              ))}
              {straightDraft && (
                <LineShape
                  line={{ kind: 'straight', color: 'white', width: 'medium' }}
                  points={straightDraft.points.map((point) =>
                    toScreen(view, point),
                  )}
                  opacity={0.75}
                  listening={false}
                />
              )}
              {tool === 'lineCurve' && lineDraft && (
                <Group listening={false}>
                  {lineDraft.points.length >= 2 && (
                    <LineShape
                      line={{ kind: 'curve', color: 'white', width: 'medium' }}
                      points={lineDraft.points.map((point) =>
                        toScreen(view, point),
                      )}
                      opacity={0.75}
                    />
                  )}
                  {lineDraft.points.map((point, index) => {
                    const screen = toScreen(view, point)
                    return (
                      <Circle
                        key={index}
                        x={screen.x}
                        y={screen.y}
                        radius={5}
                        fill={SELECTED_COLOR}
                        stroke="#0F1510"
                        strokeWidth={2}
                      />
                    )
                  })}
                </Group>
              )}
              {marquee && (
                <Rect
                  {...marquee}
                  fill="rgba(106, 221, 141, 0.08)"
                  stroke={SELECTED_COLOR}
                  strokeWidth={1.5}
                  dash={[6, 4]}
                  listening={false}
                />
              )}
              {zoneDraft && (
                <ZoneShape
                  zone={{ shape: 'rect', color: 'orange' }}
                  rect={screenRect(view, zoneDraft)}
                  listening={false}
                />
              )}

              {animation.elements.map(
                (element) =>
                  element.vision &&
                  step.positions[element.id] && (
                    <VisionShape
                      key={element.id}
                      animation={animation}
                      positions={step.positions}
                      element={element}
                      view={view}
                    />
                  ),
              )}

              <Trails
                animation={animation}
                stepIndex={stepIndex}
                mode={trails}
                view={view}
                size={elementSize}
              />

              {step.arrows.map((arrow) => (
                <ArrowShape
                  key={arrow.id}
                  arrow={arrow}
                  teams={animation.teams}
                  from={toScreen(view, arrow.from)}
                  to={toScreen(view, arrow.to)}
                  via={arrow.via && toScreen(view, arrow.via)}
                  trimStart={trimAt(arrow.from, 3)}
                  trimEnd={trimAt(arrow.to, 2)}
                  selected={
                    arrow.id === selectedId || selectedIds.includes(arrow.id)
                  }
                  onPointerDown={(event) => {
                    if (store().tool !== 'move' || store().picking) return
                    if (toggleWithModifier(event, arrow.id)) return
                    if (!store().selectedIds.includes(arrow.id))
                      store().select(arrow.id)
                  }}
                />
              ))}
              {drawing && (
                <ArrowShape
                  arrow={drawing}
                  teams={animation.teams}
                  from={toScreen(view, drawing.from)}
                  to={toScreen(view, drawing.to)}
                  trimStart={trimAt(drawing.from, 3)}
                  trimEnd={trimAt(drawing.to, 2)}
                  opacity={0.75}
                />
              )}

              {/* Recuadro de la selección múltiple: arrastrándolo desde cualquier parte de adentro (también un
                  lugar vacío) se mueve todo el grupo. Va debajo de los elementos: tocarlos sigue andando. */}
              {box && (
                <Rect
                  {...box}
                  fill="rgba(106, 221, 141, 0.06)"
                  stroke={SELECTED_COLOR}
                  strokeWidth={1.5}
                  dash={[6, 4]}
                  cornerRadius={6}
                  draggable
                  onMouseEnter={(event) => {
                    event.target.getStage().container().style.cursor = 'move'
                  }}
                  onMouseLeave={(event) => {
                    event.target.getStage().container().style.cursor = ''
                  }}
                  onDragStart={(event) => {
                    groupDrag.current = {
                      start: toWorld(view, event.target.position()),
                    }
                    store().beginGroupMove()
                  }}
                  onDragMove={(event) => {
                    const { start } = groupDrag.current ?? {}
                    if (!start) return
                    const world = toWorld(view, event.target.position())
                    store().moveGroupLive(
                      { x: world.x - start.x, y: world.y - start.y },
                      (point) => clampToCourt(point, sport, framing),
                    )
                  }}
                  onDragEnd={(event) => {
                    groupDrag.current = null
                    store().endGroupMove()
                    // Si algo quedó frenado en el borde, el recuadro vuelve a abarcar el grupo.
                    const latest = groupBox(store())
                    if (latest) event.target.position(latest)
                  }}
                />
              )}

              {animation.elements.map((element) => {
                const position = step.positions[element.id]
                if (!position) return null
                const screen = toScreen(view, position)
                const inGroup = selectedIds.includes(element.id)
                const isSelected = element.id === selectedId || inGroup

                return (
                  <Group
                    key={element.id}
                    ref={(node) => {
                      if (node) nodes.current.set(element.id, node)
                      else nodes.current.delete(element.id)
                    }}
                    x={screen.x}
                    y={screen.y}
                    rotation={screenRotation(element, position.rotation)}
                    draggable={
                      !arrowTool &&
                      tool !== 'zone' &&
                      !isLineTool(tool) &&
                      !picking
                    }
                    dragBoundFunc={dragBound}
                    onPointerDown={(event) => {
                      if (store().tool !== 'move' || store().picking) return
                      if (toggleWithModifier(event, element.id)) return
                      // Tocar uno del grupo lo deja elegido (para arrastrarlos juntos).
                      if (!store().selectedIds.includes(element.id))
                        store().select(element.id)
                    }}
                    onDragStart={() => {
                      if (store().selectedIds.includes(element.id)) {
                        groupDrag.current = {
                          id: element.id,
                          start: selectStep(store()).positions[element.id],
                        }
                        store().beginGroupMove()
                        return
                      }
                      groupDrag.current = null
                      store().select(element.id)
                      store().beginChange()
                    }}
                    onDragMove={(event) => {
                      if (!groupDrag.current) {
                        moveLive(element.id, event.target)
                        return
                      }
                      const { start } = groupDrag.current
                      const world = clampToCourt(
                        toWorld(view, event.target.position()),
                        sport,
                        framing,
                      )
                      store().moveGroupLive(
                        { x: world.x - start.x, y: world.y - start.y },
                        (point) => clampToCourt(point, sport, framing),
                      )
                    }}
                    onDragEnd={() => {
                      if (groupDrag.current) {
                        groupDrag.current = null
                        store().endGroupMove()
                        return
                      }
                      // La bocha soltada sobre un jugador queda asignada a él; en otro lado, suelta.
                      if (element.type === 'ball')
                        store().attachBall(element.id)
                      store().endChange()
                    }}
                    onTransformStart={() => store().beginChange()}
                    onTransform={(event) => rotateLive(element, event.target)}
                    onTransformEnd={() => store().endChange()}
                  >
                    {holderIds.has(element.id) && (
                      <Circle
                        radius={elementSize + 3}
                        stroke={HOLDER_COLOR}
                        strokeWidth={2}
                      />
                    )}
                    {isSelected &&
                      (inGroup || !ROTATABLE.has(element.type)) && (
                        <Circle
                          radius={elementSize + 6}
                          stroke={SELECTED_COLOR}
                          strokeWidth={2}
                          dash={[5, 4]}
                        />
                      )}
                    {/* Zona invisible para el dedo: los elementos chicos se tocan igual. La bocha no
                        (tiene la suya): suele estar pegada a un jugador y lo taparía. */}
                    {!ROTATABLE.has(element.type) &&
                      element.type !== 'ball' && (
                        <Circle
                          radius={Math.max(elementSize + 4, TOUCH_RADIUS)}
                          fill="transparent"
                        />
                      )}
                    <ElementShape
                      element={element}
                      teams={animation.teams}
                      text={step.texts[element.id]}
                      size={elementSize}
                    />
                  </Group>
                )
              })}
              {pathHandle && !picking && (
                <Group
                  x={pathHandle.position.x}
                  y={pathHandle.position.y}
                  draggable
                  dragBoundFunc={(position) => {
                    const { middle } = pathHandle
                    if (
                      Math.hypot(position.x - middle.x, position.y - middle.y) <
                      STRAIGHTEN_DISTANCE
                    )
                      return middle
                    return dragBound(position)
                  }}
                  onPointerDown={(event) => {
                    event.cancelBubble = true
                  }}
                  onDragStart={() => store().beginChange()}
                  onDragMove={(event) => {
                    const screen = event.target.position()
                    const { middle } = pathHandle
                    const straight =
                      Math.hypot(screen.x - middle.x, screen.y - middle.y) < 1
                    store().setViaLive(
                      selectedId,
                      straight
                        ? null
                        : clampToCourt(toWorld(view, screen), sport, framing),
                    )
                  }}
                  onDragEnd={() => store().endChange()}
                >
                  <Circle radius={18} fill="transparent" />
                  <Circle
                    radius={6}
                    fill="#0F1510"
                    stroke={SELECTED_COLOR}
                    strokeWidth={2}
                  />
                </Group>
              )}

              {selectedArrow &&
                tool === 'move' &&
                ['from', 'to', 'via'].map((end) => {
                  const from = toScreen(view, selectedArrow.from)
                  const to = toScreen(view, selectedArrow.to)
                  const via =
                    selectedArrow.via && toScreen(view, selectedArrow.via)
                  // Las puntas pegadas a un elemento muestran la manija en su borde (no tapan el número).
                  const position =
                    end === 'via'
                      ? midPoint(from, to, via)
                      : towards(
                          end === 'from' ? from : to,
                          controlPoint(from, to, via) ??
                            (end === 'from' ? to : from),
                          trimAt(selectedArrow[end], 0),
                        )
                  return (
                    <Group
                      key={end}
                      x={position.x}
                      y={position.y}
                      draggable
                      dragBoundFunc={handleBound(selectedArrow, end)}
                      onDragStart={() => store().beginChange()}
                      onPointerDown={(event) => {
                        event.cancelBubble = true
                      }}
                      onDragMove={(event) =>
                        moveHandle(selectedArrow, end, event.target)
                      }
                      onDragEnd={() => store().endChange()}
                    >
                      {/* Zona invisible más grande para el dedo */}
                      <Circle radius={18} fill="transparent" />
                      <Circle
                        radius={end === 'via' ? 6 : 8}
                        fill={end === 'via' ? '#0F1510' : SELECTED_COLOR}
                        stroke={end === 'via' ? SELECTED_COLOR : '#0F1510'}
                        strokeWidth={2}
                      />
                    </Group>
                  )
                })}
              {selectedLine &&
                tool === 'move' &&
                !picking &&
                selectedLine.points.map((point, index) => {
                  const screen = toScreen(view, point)
                  const chosen = index === linePoint
                  return (
                    <Group
                      key={index}
                      x={screen.x}
                      y={screen.y}
                      draggable
                      dragBoundFunc={dragBound}
                      onPointerDown={(event) => {
                        event.cancelBubble = true
                        store().setLinePoint(index)
                      }}
                      onDragStart={() => store().beginChange()}
                      onDragMove={(event) => {
                        const moved = clampToCourt(
                          toWorld(view, event.target.position()),
                          sport,
                          framing,
                        )
                        store().updateLineLive(selectedLine.id, {
                          points: selectedLine.points.map((item, position) =>
                            position === index ? moved : item,
                          ),
                        })
                      }}
                      onDragEnd={() => store().endChange()}
                    >
                      {/* Zona invisible más grande para el dedo */}
                      <Circle radius={18} fill="transparent" />
                      <Circle
                        radius={chosen ? 8 : 6}
                        fill={chosen ? SELECTED_COLOR : '#0F1510'}
                        stroke={chosen ? '#0F1510' : SELECTED_COLOR}
                        strokeWidth={2}
                      />
                    </Group>
                  )
                })}
              {selected?.vision &&
                tool === 'move' &&
                !picking &&
                step.positions[selected.id] &&
                (() => {
                  const geometry = visionGeometry(
                    view,
                    selected.vision,
                    step.positions[selected.id],
                  )
                  const handles = {
                    tip: polar(
                      geometry.center,
                      geometry.direction,
                      geometry.radius,
                    ),
                    edge: polar(
                      geometry.center,
                      geometry.direction + geometry.angle / 2,
                      geometry.radius,
                    ),
                  }
                  return Object.entries(handles).map(([kind, position]) => (
                    <Group
                      key={kind}
                      x={position.x}
                      y={position.y}
                      draggable
                      dragBoundFunc={(point) =>
                        visionDrag(kind, selected, point).position
                      }
                      onPointerDown={(event) => {
                        event.cancelBubble = true
                      }}
                      onDragStart={() => store().beginChange()}
                      onDragMove={(event) =>
                        store().updateVisionLive(
                          selected.id,
                          visionDrag(kind, selected, event.target.position())
                            .changes,
                        )
                      }
                      onDragEnd={() => store().endChange()}
                    >
                      {/* Zona invisible más grande para el dedo */}
                      <Circle radius={18} fill="transparent" />
                      <Circle
                        radius={kind === 'tip' ? 8 : 6}
                        fill={kind === 'tip' ? VISION_COLOR : '#0F1510'}
                        stroke={kind === 'tip' ? '#0F1510' : VISION_COLOR}
                        strokeWidth={2}
                      />
                    </Group>
                  ))
                })()}
              {selectedZone &&
                tool === 'move' &&
                (() => {
                  const rect = screenRect(view, selectedZone)
                  const corners = [
                    { x: rect.x, y: rect.y },
                    { x: rect.x + rect.width, y: rect.y },
                    { x: rect.x + rect.width, y: rect.y + rect.height },
                    { x: rect.x, y: rect.y + rect.height },
                  ]
                  return corners.map((corner, index) => {
                    const opposite = corners[(index + 2) % 4]
                    return (
                      <Group
                        key={index}
                        x={corner.x}
                        y={corner.y}
                        draggable
                        dragBoundFunc={cornerBound}
                        onPointerDown={(event) => {
                          event.cancelBubble = true
                        }}
                        onDragStart={() => {
                          resizing.current = {
                            opposite,
                            signX: Math.sign(corner.x - opposite.x) || 1,
                            signY: Math.sign(corner.y - opposite.y) || 1,
                          }
                          store().beginChange()
                        }}
                        onDragMove={(event) => {
                          const point = event.target.position()
                          store().updateZoneLive(
                            selectedZone.id,
                            worldRect(
                              view,
                              rectFromPoints(resizing.current.opposite, point),
                            ),
                          )
                        }}
                        onDragEnd={() => store().endChange()}
                      >
                        <Circle radius={18} fill="transparent" />
                        <Rect
                          width={12}
                          height={12}
                          offsetX={6}
                          offsetY={6}
                          cornerRadius={3}
                          fill={SELECTED_COLOR}
                          stroke="#0F1510"
                          strokeWidth={2}
                        />
                      </Group>
                    )
                  })
                })()}
              <Transformer
                ref={transformerRef}
                resizeEnabled={false}
                rotateEnabled
                rotationSnaps={ROTATION_SNAPS}
                rotationSnapTolerance={6}
                rotateAnchorOffset={22}
                borderStroke={SELECTED_COLOR}
                borderDash={[5, 4]}
                anchorStroke={SELECTED_COLOR}
                anchorFill="#0F1510"
                anchorSize={14}
                anchorCornerRadius={7}
                padding={6}
              />
            </Layer>
          )}
        </Stage>
      </div>
    </div>
  )
}

/** Punto a `distance` píxeles desde `center` en la dirección `degrees` (0 = derecha, horario). */
function polar(center, degrees, distance) {
  const radians = (degrees * Math.PI) / 180
  return {
    x: center.x + Math.cos(radians) * distance,
    y: center.y + Math.sin(radians) * distance,
  }
}

function clampRange(value, min, max) {
  return Math.min(Math.max(value, min), Math.max(min, max))
}

/** Distancia (píxeles) de un punto al tramo recto entre `a` y `b`. */
function segmentDistance(point, a, b) {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const length = dx * dx + dy * dy
  const t = length
    ? Math.min(
        1,
        Math.max(0, ((point.x - a.x) * dx + (point.y - a.y) * dy) / length),
      )
    : 0
  return Math.hypot(point.x - (a.x + t * dx), point.y - (a.y + t * dy))
}

/** Punto a `distance` píxeles desde `point` hacia `target`. */
function towards(point, target, distance) {
  const length = Math.hypot(target.x - point.x, target.y - point.y)
  if (!distance || !length) return point
  const t = Math.min(distance / length, 1)
  return {
    x: point.x + (target.x - point.x) * t,
    y: point.y + (target.y - point.y) * t,
  }
}
