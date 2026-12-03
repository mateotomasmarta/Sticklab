import { Group, Layer, Rect, Stage } from 'react-konva'
import { ArrowShape } from './ArrowShape'
import { snapRadius } from './arrows'
import { Court } from './Court'
import { courtView, toScreen } from './courtView'
import { ElementShape } from './ElementShape'
import { screenRect } from './zones'
import { ZoneShape } from './ZoneShape'

const MARGIN_COLOR = '#0A100A'
/** Tamaño del dibujo (se achica a la mitad al pasarlo a PNG). */
export const THUMBNAIL_WIDTH = 640
export const THUMBNAIL_HEIGHT = 340
const WIDTH = THUMBNAIL_WIDTH
const HEIGHT = THUMBNAIL_HEIGHT
const ELEMENT_SIZE = 18

/** Pizarra de la miniatura: primer paso, cancha acostada, sin trayectorias ni selección. */
export function ThumbnailStage({ animation, sport, stageRef }) {
  const view = courtView(sport, WIDTH, HEIGHT)
  const step = animation.steps[0]
  const offsetX = (WIDTH - view.width) / 2
  const offsetY = (HEIGHT - view.height) / 2

  /** Acorta la punta de una flecha que sale o llega a un elemento (como en la pizarra). */
  function trimAt(point, gap) {
    for (const element of animation.elements) {
      const radius = snapRadius(element.type, ELEMENT_SIZE)
      const position = step.positions[element.id]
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

  return (
    <Stage ref={stageRef} width={WIDTH} height={HEIGHT} listening={false}>
      <Layer>
        <Rect width={WIDTH} height={HEIGHT} fill={MARGIN_COLOR} />
        <Group
          x={offsetX + view.x}
          y={offsetY + view.y}
          scaleX={view.scale}
          scaleY={view.scale}
        >
          <Court sport={sport} />
        </Group>
      </Layer>
      <Layer x={offsetX} y={offsetY}>
        {animation.zones.map((zone) => (
          <ZoneShape key={zone.id} zone={zone} rect={screenRect(view, zone)} />
        ))}
        {step.arrows.map((arrow) => (
          <ArrowShape
            key={arrow.id}
            arrow={arrow}
            teams={animation.teams}
            from={toScreen(view, arrow.from)}
            to={toScreen(view, arrow.to)}
            via={arrow.via && toScreen(view, arrow.via)}
            trimStart={trimAt(arrow.from, 3)}
            trimEnd={trimAt(arrow.to, 2)}
          />
        ))}
        {animation.elements.map((element) => {
          const position = step.positions[element.id]
          if (!position) return null
          const screen = toScreen(view, position)
          const rotates = ['hurdle', 'miniGoal', 'text'].includes(element.type)
          return (
            <Group
              key={element.id}
              x={screen.x}
              y={screen.y}
              rotation={rotates ? position.rotation : 0}
            >
              <ElementShape
                element={element}
                teams={animation.teams}
                text={step.texts[element.id]}
                size={ELEMENT_SIZE}
              />
            </Group>
          )
        })}
      </Layer>
    </Stage>
  )
}
