import { Ellipse, Group, Rect } from 'react-konva'
import { ZONE_COLORS } from '../animation'
import { sunStroke } from './sunPalette'

/**
 * Dibujo de una zona en píxeles: sombreada y con borde punteado (como en Stitch).
 * `rect` es su rectángulo en la pantalla; el resto de las props va al Group (eventos, arrastre).
 */
export function ZoneShape({
  zone,
  rect,
  selected = false,
  sun = false,
  ...groupProps
}) {
  const fill = ZONE_COLORS[zone.color]?.fill ?? ZONE_COLORS.orange.fill
  // Modo sol: una zona clara (blanca, verde claro) pasa a oscura sobre la cancha clara.
  const color = sun ? sunStroke(fill) : fill
  const common = {
    // Relleno con 16 % de opacidad (alfa 0x29) y el borde del mismo color.
    fill: `${color}29`,
    stroke: color,
    strokeWidth: selected ? 2.5 : 1.5,
    dash: selected ? undefined : [6, 6],
  }

  return (
    <Group x={rect.x} y={rect.y} {...groupProps}>
      {zone.shape === 'ellipse' ? (
        <Ellipse
          x={rect.width / 2}
          y={rect.height / 2}
          radiusX={rect.width / 2}
          radiusY={rect.height / 2}
          {...common}
        />
      ) : (
        <Rect
          width={rect.width}
          height={rect.height}
          cornerRadius={Math.min(12, rect.width / 4, rect.height / 4)}
          {...common}
        />
      )}
    </Group>
  )
}
