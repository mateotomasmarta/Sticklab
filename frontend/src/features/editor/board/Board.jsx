import { useEffect, useImperativeHandle, useRef, useState } from 'react'
import { Circle, Group, Layer, Rect, Stage, Transformer } from 'react-konva'
import { clampToCourt, placeElement } from '../animation'
import { selectStep, useEditorStore } from '../editorStore'
import { isArrowTool, ROTATABLE } from '../tools'
import { ArrowShape } from './ArrowShape'
import { controlPoint, midPoint, snapRadius } from './arrows'
import { Court } from './Court'
import { courtView, toScreen, toWorld } from './courtView'
import { ElementShape } from './ElementShape'

const MARGIN_COLOR = '#0A100A'
const SELECTED_COLOR = '#6ADD8D'
const ROTATION_SNAPS = Array.from({ length: 24 }, (_, index) => index * 15)
/** Una flecha más corta que esto (en píxeles) no se crea: fue un toque. */
const MIN_ARROW_LENGTH = 16
/** Distancia (en píxeles) a la que la manija del medio vuelve a dejar la flecha recta. */
const STRAIGHTEN_DISTANCE = 8

/**
 * Pizarra: la cancha del deporte escalada al espacio disponible, con los elementos del paso actual.
 * - Ocupa todo su contenedor (que tiene que tener tamaño propio) y se adapta al cambiar.
 * - Con "Mover": tocar un elemento lo selecciona, arrastrarlo lo mueve (un solo paso de deshacer)
 *   y tocar la cancha quita la selección. Con otra herramienta, cada toque agrega ese elemento.
 * - Vallas, mini arcos y textos seleccionados muestran una manija para girarlos (imán cada 15°).
 * - Con una herramienta de flecha, se dibuja arrastrando. Las puntas se pegan a jugadores, arqueros,
 *   bocha, conos y mini arcos (imán), y la flecha que sale de un jugador toma su equipo.
 *   Una flecha seleccionada tiene manijas en el inicio, el final y el medio (para curvarla).
 * `ref.current.clientToWorld(clientX, clientY)` pasa un punto de la pantalla a metros
 * (o null si está fuera de la pizarra): lo usan las herramientas para soltar elementos arrastrados.
 */
export function Board({ sport, ref }) {
  const containerRef = useRef(null)
  const stageRef = useRef(null)
  const transformerRef = useRef(null)
  const nodes = useRef(new Map())
  const [size, setSize] = useState(null)
  /** Flecha que se está dibujando ({ kind, from, to, team }, en metros), o null. */
  const [drawing, setDrawing] = useState(null)

  const animation = useEditorStore((state) => state.animation)
  const step = useEditorStore(selectStep)
  const tool = useEditorStore((state) => state.tool)
  const selectedId = useEditorStore((state) => state.selectedId)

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

  const view = size && courtView(sport, size.width, size.height)
  const viewRef = useRef(view)
  useEffect(() => {
    viewRef.current = view
  })

  useImperativeHandle(ref, () => ({
    clientToWorld(clientX, clientY) {
      const stage = stageRef.current
      const current = viewRef.current
      if (!stage || !current) return null
      const rect = stage.container().getBoundingClientRect()
      const x = clientX - rect.left
      const y = clientY - rect.top
      if (x < 0 || y < 0 || x > rect.width || y > rect.height) return null
      return clampToCourt(toWorld(current, { x, y }), sport)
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

  // Tamaño de un jugador: un poco más chico si la pizarra es chica.
  const elementSize = Math.min(view.width, view.height) < 420 ? 15 : 18
  const store = useEditorStore.getState
  const arrowTool = isArrowTool(tool)
  const selectedArrow = step.arrows.find((arrow) => arrow.id === selectedId)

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
      point: snap?.point ?? clampToCourt(toWorld(view, screenPoint), sport),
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

  /** Con una herramienta de flecha: apretar empieza a dibujar y soltar la crea. */
  function handleStagePointerDown(event) {
    const kind = store().tool
    if (!isArrowTool(kind) || event.evt.button > 0) return
    const stage = event.target.getStage()
    const rect = stage.container().getBoundingClientRect()
    const toStage = (domEvent) => ({
      x: domEvent.clientX - rect.left,
      y: domEvent.clientY - rect.top,
    })
    const start = arrowPoint(toStage(event.evt))
    const startScreen = toScreen(view, start.point)
    const team =
      start.element?.type === 'player' || start.element?.type === 'goalkeeper'
        ? start.element.team
        : null
    let current = { kind, from: start.point, to: start.point, team }
    setDrawing(current)

    const onMove = (domEvent) => {
      current = { ...current, to: arrowPoint(toStage(domEvent)).point }
      setDrawing(current)
    }
    const onEnd = (domEvent) => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onEnd)
      window.removeEventListener('pointercancel', onEnd)
      setDrawing(null)
      if (domEvent.type === 'pointercancel') return
      const end = toScreen(view, current.to)
      if (
        Math.hypot(end.x - startScreen.x, end.y - startScreen.y) >=
        MIN_ARROW_LENGTH
      )
        store().addArrow(current)
    }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onEnd)
    window.addEventListener('pointercancel', onEnd)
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
        via: straight ? null : clampToCourt(toWorld(view, screen), sport),
      })
      return
    }
    const { point, element } = arrowPoint(screen)
    const changes = { [end]: point }
    // Si el inicio se pega a un jugador, la flecha toma su equipo.
    if (end === 'from' && element?.team) changes.team = element.team
    store().updateArrowLive(arrow.id, changes)
  }

  function handleStageClick(event) {
    const { tool: currentTool, addFromTool, select } = store()
    if (isArrowTool(currentTool)) return
    if (currentTool !== 'move') {
      const pointer = event.target.getStage().getPointerPosition()
      addFromTool(currentTool, clampToCourt(toWorld(view, pointer), sport))
      return
    }
    if (event.target === event.target.getStage()) select(null)
  }

  function dragBound(position) {
    return toScreen(view, clampToCourt(toWorld(view, position), sport))
  }

  function moveLive(elementId, node) {
    const world = clampToCourt(toWorld(view, node.position()), sport)
    store().changeLive((current) =>
      placeElement(current, selectStep(store()).id, elementId, world),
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

  return (
    <div
      ref={containerRef}
      className="absolute inset-0 flex items-center justify-center"
    >
      <div
        role="img"
        aria-label={`Pizarra: cancha de hockey sobre ${sport === 'ROLLER' ? 'patines' : 'césped'}, ${animation.elements.length} elementos`}
        className="touch-none overflow-hidden rounded-lg"
        style={{ cursor: tool === 'move' ? 'default' : 'crosshair' }}
      >
        <Stage
          ref={stageRef}
          width={view.width}
          height={view.height}
          onPointerDown={handleStagePointerDown}
          onPointerClick={handleStageClick}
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

          <Layer>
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
                selected={arrow.id === selectedId}
                onPointerDown={() => {
                  if (store().tool === 'move') store().select(arrow.id)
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

            {animation.elements.map((element) => {
              const position = step.positions[element.id]
              if (!position) return null
              const screen = toScreen(view, position)
              const isSelected = element.id === selectedId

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
                  draggable={!arrowTool}
                  dragBoundFunc={dragBound}
                  onPointerDown={() => {
                    if (store().tool === 'move') store().select(element.id)
                  }}
                  onDragStart={() => {
                    store().select(element.id)
                    store().beginChange()
                  }}
                  onDragMove={(event) => moveLive(element.id, event.target)}
                  onDragEnd={() => store().endChange()}
                  onTransformStart={() => store().beginChange()}
                  onTransform={(event) => rotateLive(element, event.target)}
                  onTransformEnd={() => store().endChange()}
                >
                  {isSelected && !ROTATABLE.has(element.type) && (
                    <Circle
                      radius={elementSize + 6}
                      stroke={SELECTED_COLOR}
                      strokeWidth={2}
                      dash={[5, 4]}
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
        </Stage>
      </div>
    </div>
  )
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
