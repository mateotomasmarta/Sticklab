import { Group, Line } from 'react-konva'
import { TEAM_COLORS } from '../animation'
import { TRAIL_TYPES } from '../tools'
import { arrowPath, snapRadius } from './arrows'
import { toScreen } from './courtView'
import { ElementShape } from './ElementShape'

const BALL_COLOR = '#F97316'

/**
 * Trayectorias de jugadores, arqueros y bocha (debajo de flechas y elementos; no se tocan).
 * - `mode` 'step': de dónde viene cada uno en el paso actual, con un "fantasma" donde estaba.
 * - `mode` 'all': el recorrido de todos los pasos; los del paso actual, más marcados.
 * El recorrido que llega a un paso es recto, o curvo si la posición tiene `via`.
 */
export function Trails({ animation, stepIndex, mode, view, size }) {
  if (mode === 'off') return null
  const elements = animation.elements.filter((element) =>
    TRAIL_TYPES.has(element.type),
  )
  const colorOf = (element) =>
    element.type === 'ball'
      ? BALL_COLOR
      : TEAM_COLORS[animation.teams[element.team].color].fill

  const steps =
    mode === 'all'
      ? animation.steps.map((_, index) => index).slice(1)
      : stepIndex > 0
        ? [stepIndex]
        : []

  return (
    <Group listening={false}>
      {steps.flatMap((index) =>
        elements.map((element) => {
          const from = animation.steps[index - 1].positions[element.id]
          const to = animation.steps[index].positions[element.id]
          if (!from || !to || (from.x === to.x && from.y === to.y)) return null
          const radius = snapRadius(element.type, size) + 2
          const path = arrowPath(
            toScreen(view, from),
            toScreen(view, to),
            to.via && toScreen(view, to.via),
            { trimStart: radius, trimEnd: radius },
          )
          if (!path || path.length < 4) return null
          const current = index === stepIndex
          const ghost = mode === 'step' ? toScreen(view, from) : null
          return (
            <Group key={`${index}-${element.id}`}>
              {ghost && (
                <Group x={ghost.x} y={ghost.y} opacity={0.3}>
                  <ElementShape
                    element={element}
                    teams={animation.teams}
                    size={size}
                  />
                </Group>
              )}
              <Line
                points={path.points}
                stroke={colorOf(element)}
                strokeWidth={3}
                dash={[0.1, 6]}
                lineCap="round"
                lineJoin="round"
                opacity={mode === 'all' && !current ? 0.55 : 0.95}
              />
            </Group>
          )
        }),
      )}
    </Group>
  )
}
