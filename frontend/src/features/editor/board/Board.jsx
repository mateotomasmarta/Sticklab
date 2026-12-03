import { useEffect, useImperativeHandle, useRef, useState } from 'react'
import { Circle, Group, Layer, Rect, Stage, Transformer } from 'react-konva'
import { clampToCourt, placeElement } from '../animation'
import { selectStep, useEditorStore } from '../editorStore'
import { ROTATABLE } from '../tools'
import { Court } from './Court'
import { courtView, toScreen, toWorld } from './courtView'
import { ElementShape } from './ElementShape'

const MARGIN_COLOR = '#0A100A'
const SELECTED_COLOR = '#6ADD8D'
const ROTATION_SNAPS = Array.from({ length: 24 }, (_, index) => index * 15)

/**
 * Pizarra: la cancha del deporte escalada al espacio disponible, con los elementos del paso actual.
 * - Ocupa todo su contenedor (que tiene que tener tamaño propio) y se adapta al cambiar.
 * - Con "Mover": tocar un elemento lo selecciona, arrastrarlo lo mueve (un solo paso de deshacer)
 *   y tocar la cancha quita la selección. Con otra herramienta, cada toque agrega ese elemento.
 * - Vallas, mini arcos y textos seleccionados muestran una manija para girarlos (imán cada 15°).
 * `ref.current.clientToWorld(clientX, clientY)` pasa un punto de la pantalla a metros
 * (o null si está fuera de la pizarra): lo usan las herramientas para soltar elementos arrastrados.
 */
export function Board({ sport, ref }) {
  const containerRef = useRef(null)
  const stageRef = useRef(null)
  const transformerRef = useRef(null)
  const nodes = useRef(new Map())
  const [size, setSize] = useState(null)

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

  function handleStageClick(event) {
    const { tool: currentTool, addFromTool, select } = store()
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
                  draggable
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
