import { Group } from 'react-konva'
import { ArrowShape } from './ArrowShape'
import { snapRadius } from './arrows'
import { toScreen } from './courtView'
import { ElementShape } from './ElementShape'
import { LineShape } from './LineShape'
import { VisionShape } from './VisionShape'
import { screenRect } from './zones'
import { ZoneShape } from './ZoneShape'

/**
 * Un cuadro de la animación, solo para mirar (sin manijas ni selección): zonas, líneas, conos de visión, flechas y
 * elementos en las posiciones dadas. Lo usan la vista previa del editor y la miniatura.
 * - `frame`: { positions, texts, arrows: [{ arrow, opacity }], lines: [{ line, opacity }] } (ver frameAt en playback.js).
 * - `view`: la vista de courtView; `size`: tamaño de los elementos en píxeles.
 */
export function FrameContent({ animation, frame, view, size, sun = false }) {
  const { positions, texts, arrows, lines = [] } = frame

  /** Acorta la punta de una flecha que sale o llega a un elemento (como en la pizarra). */
  function trimAt(point, gap) {
    for (const element of animation.elements) {
      const radius = snapRadius(element.type, size)
      const position = positions[element.id]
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

  /** Vallas y mini arcos giran con la cancha; los textos, con su giro; el resto, derecho. */
  function rotationOf(element, rotation) {
    if (element.type === 'hurdle' || element.type === 'miniGoal')
      return rotation + view.rotation
    if (element.type === 'text') return rotation
    return 0
  }

  return (
    <Group listening={false}>
      {animation.zones.map((zone) => (
        <ZoneShape
          key={zone.id}
          zone={zone}
          rect={screenRect(view, zone)}
          sun={sun}
        />
      ))}
      {lines.map(({ line, opacity }) => (
        <LineShape
          key={line.id}
          line={line}
          points={line.points.map((point) => toScreen(view, point))}
          opacity={opacity}
          sun={sun}
        />
      ))}
      {animation.elements.map(
        (element) =>
          element.vision &&
          positions[element.id] && (
            <VisionShape
              key={element.id}
              animation={animation}
              positions={positions}
              element={element}
              view={view}
            />
          ),
      )}
      {arrows.map(({ arrow, opacity }) => (
        <ArrowShape
          key={arrow.id}
          arrow={arrow}
          teams={animation.teams}
          from={toScreen(view, arrow.from)}
          to={toScreen(view, arrow.to)}
          via={arrow.via && toScreen(view, arrow.via)}
          trimStart={trimAt(arrow.from, 3)}
          trimEnd={trimAt(arrow.to, 2)}
          opacity={opacity}
          sun={sun}
        />
      ))}
      {animation.elements.map((element) => {
        const position = positions[element.id]
        if (!position) return null
        const screen = toScreen(view, position)
        return (
          <Group
            key={element.id}
            x={screen.x}
            y={screen.y}
            rotation={rotationOf(element, position.rotation)}
          >
            <ElementShape
              element={element}
              teams={animation.teams}
              text={texts[element.id]}
              size={size}
              sun={sun}
            />
          </Group>
        )
      })}
    </Group>
  )
}
