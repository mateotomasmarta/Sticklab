import { Group, Layer, Rect, Stage } from 'react-konva'
import { Court } from '../editor/board/Court'
import { courtView, elementRadius } from '../editor/board/courtView'
import { FrameContent } from '../editor/board/FrameContent'
import { Trails } from '../editor/board/Trails'

const MARGIN_COLOR = '#0A100A'

/**
 * Dibujo de un paso para la hoja (PDF o imagen): la cancha acostada con el paso quieto al llegar (`frame`), sus
 * flechas y, punteado, el recorrido desde el paso anterior con el fantasma donde estaba cada uno
 * (`trails` 'all': el recorrido de todos los pasos, para el dibujo de un ejercicio en la sesión).
 */
export function StepStage({
  animation,
  sport,
  stepIndex,
  frame,
  width,
  height,
  elementSize,
  trails = 'step',
  stageRef,
}) {
  const view = courtView(sport, width, height, animation.framing)
  const size = elementRadius(elementSize, view, animation.elementSize)
  const offsetX = (width - view.width) / 2
  const offsetY = (height - view.height) / 2

  return (
    <Stage ref={stageRef} width={width} height={height} listening={false}>
      <Layer>
        <Rect width={width} height={height} fill={MARGIN_COLOR} />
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
        <Trails
          animation={animation}
          stepIndex={stepIndex}
          mode={trails}
          view={view}
          size={size}
        />
        <FrameContent
          animation={animation}
          frame={frame}
          view={view}
          size={size}
        />
      </Layer>
    </Stage>
  )
}
