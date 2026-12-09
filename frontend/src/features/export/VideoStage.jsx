import Konva from 'konva'
import { Group, Layer, Line, Rect, Stage, Text } from 'react-konva'
import { Court } from '../editor/board/Court'
import { courtView, elementRadius } from '../editor/board/courtView'
import { FrameContent } from '../editor/board/FrameContent'

/** Tamaño del video: 720p, cancha acostada. */
export const VIDEO_WIDTH = 1280
export const VIDEO_HEIGHT = 720

// Colores del design system (index.css).
const COLORS = {
  surface: '#0f1510',
  container: '#1b211b',
  margin: '#0A100A',
  outline: '#3e4a3f',
  onSurface: '#dee4db',
  onSurfaceVariant: '#bdcabc',
  primary: '#6add8d',
  orange: '#f97316',
}

const HEADER_HEIGHT = 80
const PADDING = 24
// Jugadores más grandes que en pantalla: el video se suele mirar achicado en un celular.
const ELEMENT_SIZE = 24

const CALLOUT = {
  maxWidth: 860,
  padding: 20,
  titleSize: 20,
  textSize: 24,
  lineHeight: 1.35,
  gap: 6,
}

/**
 * Un cuadro del video: franja arriba con el título y "Paso 3 de 7", la cancha con el cuadro `frame` de frameAt y,
 * durante la pausa de un paso, su consigna en un recuadro naranja (como el Callout del reproductor).
 */
export function VideoStage({ animation, sport, title, frame, stageRef }) {
  const boardWidth = VIDEO_WIDTH - PADDING * 2
  const boardHeight = VIDEO_HEIGHT - HEADER_HEIGHT - PADDING * 2
  const view = courtView(sport, boardWidth, boardHeight, animation.framing)
  const offsetX = PADDING + (boardWidth - view.width) / 2
  const offsetY = HEADER_HEIGHT + PADDING + (boardHeight - view.height) / 2

  const step = animation.steps[frame.stepIndex]
  const stepLabel = `Paso ${frame.stepIndex + 1} de ${animation.steps.length}`
  const instruction = frame.paused && step.instruction ? step : null

  return (
    <Stage
      ref={stageRef}
      width={VIDEO_WIDTH}
      height={VIDEO_HEIGHT}
      listening={false}
    >
      <Layer>
        <Rect width={VIDEO_WIDTH} height={VIDEO_HEIGHT} fill={COLORS.surface} />
        <Header title={title} stepLabel={stepLabel} />
        <Rect
          x={offsetX}
          y={offsetY}
          width={view.width}
          height={view.height}
          cornerRadius={12}
          fill={COLORS.margin}
        />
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
      {instruction && (
        <Layer>
          <Instruction
            title={instruction.name || 'Consigna del paso'}
            text={instruction.instruction}
            bottom={offsetY + view.height - 20}
          />
        </Layer>
      )}
    </Stage>
  )
}

function Header({ title, stepLabel }) {
  const labelWidth = 220
  return (
    <>
      <Text
        x={PADDING + 8}
        y={0}
        height={HEADER_HEIGHT}
        width={VIDEO_WIDTH - PADDING * 2 - labelWidth - 32}
        verticalAlign="middle"
        text={title}
        fontFamily="Alata"
        fontSize={34}
        fill={COLORS.onSurface}
        wrap="none"
        ellipsis
      />
      <Text
        x={VIDEO_WIDTH - PADDING - 8 - labelWidth}
        y={0}
        width={labelWidth}
        height={HEADER_HEIGHT}
        align="right"
        verticalAlign="middle"
        text={stepLabel}
        fontFamily="Spline Sans Mono"
        fontStyle="600"
        fontSize={22}
        fill={COLORS.primary}
      />
      <Line
        points={[0, HEADER_HEIGHT, VIDEO_WIDTH, HEADER_HEIGHT]}
        stroke={COLORS.outline}
        strokeWidth={1}
      />
    </>
  )
}

/** Alto de un texto con el ancho dado, como lo va a dibujar Konva. */
function textHeight(text, width, fontSize, fontStyle) {
  return new Konva.Text({
    text,
    width,
    fontSize,
    fontStyle,
    fontFamily: 'Instrument Sans',
    lineHeight: CALLOUT.lineHeight,
  }).height()
}

/** Consigna de la pausa: recuadro con borde naranja, centrado, apoyado abajo de la cancha (en `bottom`). */
function Instruction({ title, text, bottom }) {
  const width = Math.min(CALLOUT.maxWidth, VIDEO_WIDTH - PADDING * 2 - 80)
  const inner = width - CALLOUT.padding * 2
  const titleHeight = textHeight(title, inner, CALLOUT.titleSize, '600')
  const bodyHeight = textHeight(text, inner, CALLOUT.textSize, 'normal')
  const height = CALLOUT.padding * 2 + titleHeight + CALLOUT.gap + bodyHeight
  const x = (VIDEO_WIDTH - width) / 2
  const y = bottom - height

  return (
    <Group x={x} y={y}>
      <Rect
        width={width}
        height={height}
        cornerRadius={12}
        fill={COLORS.container}
        opacity={0.96}
        stroke={COLORS.orange}
        strokeWidth={3}
        shadowColor="#000"
        shadowOpacity={0.4}
        shadowBlur={16}
      />
      <Text
        x={CALLOUT.padding}
        y={CALLOUT.padding}
        width={inner}
        text={title}
        fontFamily="Instrument Sans"
        fontStyle="600"
        fontSize={CALLOUT.titleSize}
        lineHeight={CALLOUT.lineHeight}
        fill={COLORS.orange}
      />
      <Text
        x={CALLOUT.padding}
        y={CALLOUT.padding + titleHeight + CALLOUT.gap}
        width={inner}
        text={text}
        fontFamily="Instrument Sans"
        fontSize={CALLOUT.textSize}
        lineHeight={CALLOUT.lineHeight}
        fill={COLORS.onSurface}
      />
    </Group>
  )
}
