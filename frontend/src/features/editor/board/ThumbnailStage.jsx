import { Group, Layer, Rect, Stage } from 'react-konva'
import { frameAt } from '../playback'
import { Court } from './Court'
import { courtView, elementRadius } from './courtView'
import { FrameContent } from './FrameContent'

const MARGIN_COLOR = '#0A100A'
/** Tamaño del dibujo (se achica a la mitad al pasarlo a PNG). */
export const THUMBNAIL_WIDTH = 640
export const THUMBNAIL_HEIGHT = 340
const WIDTH = THUMBNAIL_WIDTH
const HEIGHT = THUMBNAIL_HEIGHT
const ELEMENT_SIZE = 18

/**
 * Pizarra de la miniatura: primer paso, sin trayectorias ni selección. La cancha entera va acostada; con
 * un encuadre más chico, como se vea más grande.
 */
export function ThumbnailStage({ animation, sport, stageRef }) {
  const view = courtView(sport, WIDTH, HEIGHT, animation.framing)
  const offsetX = (WIDTH - view.width) / 2
  const offsetY = (HEIGHT - view.height) / 2
  // El cuadro del inicio: posiciones, textos y flechas del primer paso.
  const frame = frameAt(animation, 0)

  return (
    <Stage ref={stageRef} width={WIDTH} height={HEIGHT} listening={false}>
      <Layer>
        <Rect width={WIDTH} height={HEIGHT} fill={MARGIN_COLOR} />
        <Group
          clipX={offsetX}
          clipY={offsetY}
          clipWidth={view.width}
          clipHeight={view.height}
        >
          <Group
            x={offsetX + view.x}
            y={offsetY + view.y}
            rotation={view.rotation}
            scaleX={view.scale}
            scaleY={view.scale}
          >
            <Court sport={sport} />
          </Group>
        </Group>
      </Layer>
      <Layer
        x={offsetX}
        y={offsetY}
        clipWidth={view.width}
        clipHeight={view.height}
      >
        <FrameContent
          animation={animation}
          frame={frame}
          view={view}
          size={elementRadius(ELEMENT_SIZE, view, animation.elementSize)}
        />
      </Layer>
    </Stage>
  )
}
