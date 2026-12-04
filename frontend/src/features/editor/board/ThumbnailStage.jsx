import { Group, Layer, Rect, Stage } from 'react-konva'
import { frameAt } from '../playback'
import { Court } from './Court'
import { courtView } from './courtView'
import { FrameContent } from './FrameContent'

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
  const offsetX = (WIDTH - view.width) / 2
  const offsetY = (HEIGHT - view.height) / 2
  // El cuadro del inicio: posiciones, textos y flechas del primer paso.
  const frame = frameAt(animation, 0)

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
        <FrameContent
          animation={animation}
          frame={frame}
          view={view}
          size={ELEMENT_SIZE}
        />
      </Layer>
    </Stage>
  )
}
