import { Group, Line } from 'react-konva'
import { arrowPath, arrowStyle } from './arrows'

const SELECTED_COLOR = '#6ADD8D'

/**
 * Dibujo de una flecha en píxeles. `from`, `to` y `via` ya están en la pantalla;
 * `trimStart` y `trimEnd` acortan las puntas que salen o llegan a un elemento.
 */
export function ArrowShape({
  arrow,
  teams,
  from,
  to,
  via,
  trimStart = 0,
  trimEnd = 0,
  selected = false,
  opacity = 1,
  onPointerDown,
  sun = false,
}) {
  const style = arrowStyle(arrow, teams, sun)
  const path = arrowPath(from, to, via, {
    trimStart,
    trimEnd,
    wavy: style.wavy,
    head: style.head,
  })
  if (!path) return null

  return (
    <Group opacity={opacity} onPointerDown={onPointerDown}>
      {selected && (
        <Line
          points={path.points}
          stroke={SELECTED_COLOR}
          strokeWidth={style.width + 9}
          opacity={0.3}
          lineCap="round"
          lineJoin="round"
          listening={false}
        />
      )}
      <Line
        points={path.points}
        stroke={style.color}
        strokeWidth={style.width}
        dash={style.dash}
        lineCap={style.dash ? 'butt' : 'round'}
        lineJoin="round"
        hitStrokeWidth={24}
      />
      <Line
        points={path.head}
        stroke={style.color}
        strokeWidth={style.width}
        lineCap="round"
        lineJoin="round"
        hitStrokeWidth={24}
      />
    </Group>
  )
}
