import { Wedge } from 'react-konva'
import { VISION_FILL, VISION_STROKE, visionGeometry } from './vision'

/**
 * Cono de visión de un jugador o arquero: abanico amarillo sombreado (18 %) con borde fino punteado, desde
 * el centro del jugador hacia donde mira. Va debajo de flechas y elementos.
 * Props: `view` (courtView), `vision` ({ angle, length }) y `position` ({ x, y, rotation } en metros).
 */
export function VisionShape({ view, vision, position }) {
  const { center, radius, direction, angle } = visionGeometry(
    view,
    vision,
    position,
  )
  return (
    <Wedge
      x={center.x}
      y={center.y}
      radius={radius}
      angle={angle}
      rotation={direction - angle / 2}
      fill={VISION_FILL}
      stroke={VISION_STROKE}
      strokeWidth={1.5}
      dash={[6, 4]}
      listening={false}
    />
  )
}
