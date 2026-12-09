import { Group, Label, Line, Tag, Text } from 'react-konva'
import { visionSight } from '../visionSight'
import { toScreen } from './courtView'
import { measureText } from './measureText'
import { VISION_FILL, VISION_STROKE } from './vision'

const SHADOW_FILL = 'rgba(148, 163, 150, 0.22)'
const SHADOW_STROKE = 'rgba(222, 228, 219, 0.45)'
const GOAL_SEEN = '#4ADE80'
const GOAL_HIDDEN = '#EF4444'
const LABEL_FONT = { size: 12, weight: 600, family: 'Instrument Sans' }
const LABEL_PADDING = 5

/**
 * Cono de visión de un jugador o arquero: abanico amarillo sombreado (18 %) con borde fino punteado, desde
 * el centro del jugador hacia donde mira, cortado detrás de cada rival que tapa (con su sombra gris). Si el
 * cono llega al arco rival, pinta la boca del arco (verde lo que ve, rojo lo tapado o fuera del cono) con
 * "N % del arco". Va debajo de flechas y elementos.
 * Props: `animation`, `positions` (las de todos los elementos en el cuadro, en metros), `element` (con
 * `vision`) y `view` (courtView, con `sport`).
 */
export function VisionShape({ animation, positions, element, view }) {
  const { visible, shadows, goal } = visionSight(
    animation,
    positions,
    element,
    view.sport,
  )
  const flat = (points) =>
    points.flatMap((point) => {
      const screen = toScreen(view, point)
      return [screen.x, screen.y]
    })

  return (
    <Group listening={false}>
      <Line
        points={flat(visible)}
        closed
        fill={VISION_FILL}
        stroke={VISION_STROKE}
        strokeWidth={1.5}
        dash={[6, 4]}
        lineJoin="round"
      />
      {shadows.map((shadow, index) => (
        <Line
          key={index}
          points={flat(shadow)}
          closed
          fill={SHADOW_FILL}
          stroke={SHADOW_STROKE}
          strokeWidth={1}
          dash={[3, 4]}
        />
      ))}
      {goal && <GoalSight goal={goal} view={view} />}
    </Group>
  )
}

/** Boca del arco rival en verde (se ve) y rojo (no se ve), con el porcentaje al lado. */
function GoalSight({ goal, view }) {
  const first = toScreen(view, goal.segments[0].from)
  const last = toScreen(view, goal.segments.at(-1).to)
  const middle = { x: (first.x + last.x) / 2, y: (first.y + last.y) / 2 }
  // El cartel va del lado de la cancha, perpendicular a la boca del arco y centrado.
  let normal = { x: -(last.y - first.y), y: last.x - first.x }
  const size = Math.hypot(normal.x, normal.y) || 1
  normal = { x: normal.x / size, y: normal.y / size }
  const toCenter =
    normal.x * (view.width / 2 - middle.x) +
    normal.y * (view.height / 2 - middle.y)
  if (toCenter < 0) normal = { x: -normal.x, y: -normal.y }
  const text = `${goal.percent} % del arco`
  const width =
    measureText(
      text,
      `${LABEL_FONT.weight} ${LABEL_FONT.size}px "${LABEL_FONT.family}"`,
    ) +
    LABEL_PADDING * 2
  const height = LABEL_FONT.size + LABEL_PADDING * 2
  // Separado 10 px de la boca, más la mitad del cartel en esa dirección.
  const gap =
    10 + (Math.abs(normal.x) * width) / 2 + (Math.abs(normal.y) * height) / 2
  const center = { x: middle.x + normal.x * gap, y: middle.y + normal.y * gap }
  const label = { x: center.x - width / 2, y: center.y - height / 2 }

  return (
    <Group>
      {goal.segments.map((segment, index) => {
        const from = toScreen(view, segment.from)
        const to = toScreen(view, segment.to)
        return (
          <Line
            key={index}
            points={[from.x, from.y, to.x, to.y]}
            stroke={segment.visible ? GOAL_SEEN : GOAL_HIDDEN}
            strokeWidth={5}
            lineCap="round"
          />
        )
      })}
      <Label x={label.x} y={label.y}>
        <Tag
          fill="#0F1510"
          stroke={goal.percent > 0 ? GOAL_SEEN : GOAL_HIDDEN}
          strokeWidth={1.5}
          cornerRadius={6}
          pointerDirection="none"
        />
        <Text
          text={text}
          fontFamily={LABEL_FONT.family}
          fontStyle={String(LABEL_FONT.weight)}
          fontSize={LABEL_FONT.size}
          padding={LABEL_PADDING}
          fill="#DEE4DB"
        />
      </Label>
    </Group>
  )
}
