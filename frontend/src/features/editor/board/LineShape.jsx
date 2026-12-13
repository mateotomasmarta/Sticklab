import { Group, Line } from 'react-konva'
import { LINE_WIDTHS, ZONE_COLORS } from '../animation'
import { sunStroke } from './sunPalette'

const SELECTED_COLOR = '#6ADD8D'

/**
 * Dibujo de una línea en píxeles: recta, o curva suave que pasa por todos sus puntos.
 * - `points`: sus puntos en la pantalla ([{ x, y }…]). El Group queda en el primero, así se puede arrastrar
 *   entera (el resto de las props va al Group: eventos, arrastre).
 * - `selected`: con un halo verde debajo. `sun`: las claras pasan a oscuras sobre la cancha clara.
 */
export function LineShape({
  line,
  points,
  selected = false,
  sun = false,
  opacity = 1,
  ...groupProps
}) {
  const origin = points[0]
  const flat = points.flatMap((point) => [
    point.x - origin.x,
    point.y - origin.y,
  ])
  const fill = ZONE_COLORS[line.color]?.fill ?? ZONE_COLORS.white.fill
  const color = sun ? sunStroke(fill) : fill
  const width = LINE_WIDTHS[line.width]?.pixels ?? LINE_WIDTHS.medium.pixels
  const common = {
    points: flat,
    tension: line.kind === 'curve' ? 0.5 : 0,
    lineCap: 'round',
    lineJoin: 'round',
  }

  return (
    <Group x={origin.x} y={origin.y} opacity={opacity} {...groupProps}>
      {selected && (
        <Line
          {...common}
          stroke={SELECTED_COLOR}
          strokeWidth={width + 8}
          opacity={0.35}
          listening={false}
        />
      )}
      <Line
        {...common}
        stroke={color}
        strokeWidth={width}
        dash={line.style === 'dashed' ? [width * 3, width * 2.5] : undefined}
        // Más fácil de tocar con el dedo que el trazo fino.
        hitStrokeWidth={Math.max(width, 18)}
      />
    </Group>
  )
}
