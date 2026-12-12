import { useEffect, useRef, useState } from 'react'
import { Group, Layer, Rect, Stage } from 'react-konva'
import { Court } from '../../editor/board/Court'
import { courtView, elementRadius } from '../../editor/board/courtView'
import { FrameContent } from '../../editor/board/FrameContent'
import { SUN_MARGIN } from '../../editor/board/sunPalette'

const MARGIN_COLOR = '#0A100A'

/**
 * Pizarra del reproductor, solo para mirar: la cancha lo más grande posible en su contenedor
 * (acostada, o parada si el espacio es más alto que ancho) con el cuadro `frame` de frameAt.
 * El contenedor tiene que tener tamaño propio. `sun`: modo sol (cancha clara, alto contraste).
 */
export function PlayerBoard({ animation, sport, frame, sun = false }) {
  const containerRef = useRef(null)
  const [size, setSize] = useState(null)

  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect
      setSize({ width: Math.floor(width), height: Math.floor(height) })
    })
    observer.observe(containerRef.current)
    return () => observer.disconnect()
  }, [])

  // Las fuentes de los números y textos pueden cargar después del primer dibujo.
  const [, setFontsReady] = useState(false)
  useEffect(() => {
    document.fonts?.ready.then(() => setFontsReady(true))
  }, [])

  const view =
    size && courtView(sport, size.width, size.height, animation.framing)
  if (!view || view.width <= 0 || view.height <= 0)
    return <div ref={containerRef} className="absolute inset-0" />

  // Radio de un jugador: como en el editor (tamaño elegido, más chico si la pizarra es chica).
  const elementSize = elementRadius(
    Math.min(view.width, view.height) < 420 ? 15 : 18,
    view,
    animation.elementSize,
  )

  return (
    <div
      ref={containerRef}
      className="absolute inset-0 flex items-center justify-center"
    >
      <div
        role="img"
        aria-label={`Pizarra: cancha de hockey sobre ${sport === 'ROLLER' ? 'patines' : 'césped'}`}
        className="overflow-hidden rounded-lg"
      >
        <Stage width={view.width} height={view.height} listening={false}>
          <Layer>
            <Rect
              width={view.width}
              height={view.height}
              fill={sun ? SUN_MARGIN : MARGIN_COLOR}
            />
            <Group
              x={view.x}
              y={view.y}
              rotation={view.rotation}
              scaleX={view.scale}
              scaleY={view.scale}
            >
              <Court sport={sport} sun={sun} />
            </Group>
          </Layer>
          <Layer>
            <FrameContent
              animation={animation}
              frame={frame}
              view={view}
              size={elementSize}
              sun={sun}
            />
          </Layer>
        </Stage>
      </div>
    </div>
  )
}
