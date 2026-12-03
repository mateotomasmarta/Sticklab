import { useLayoutEffect, useRef, useState } from 'react'
import { Group, Layer, Rect, Stage } from 'react-konva'
import { Court } from './Court'
import { courtView } from './courtView'

const MARGIN_COLOR = '#0A100A'

/**
 * Pizarra: la cancha del deporte en metros, escalada al espacio disponible.
 * Ocupa todo su contenedor (que tiene que tener tamaño propio) y se adapta al cambiar.
 */
export function Board({ sport }) {
  const containerRef = useRef(null)
  const [size, setSize] = useState(null)

  useLayoutEffect(() => {
    const container = containerRef.current
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect
      setSize({ width: Math.floor(width), height: Math.floor(height) })
    })
    observer.observe(container)
    return () => observer.disconnect()
  }, [])

  const view = size && courtView(sport, size.width, size.height)

  return (
    <div
      ref={containerRef}
      className="absolute inset-0 flex items-center justify-center"
    >
      {view && view.width > 0 && view.height > 0 && (
        <div
          role="img"
          aria-label={`Pizarra: cancha de hockey sobre ${sport === 'ROLLER' ? 'patines' : 'césped'}`}
          className="overflow-hidden rounded-lg"
        >
          <Stage width={view.width} height={view.height}>
            <Layer listening={false}>
              <Rect
                width={view.width}
                height={view.height}
                fill={MARGIN_COLOR}
              />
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
          </Stage>
        </div>
      )}
    </div>
  )
}
