import { Circle, Group, Line, Rect, Shape } from 'react-konva'
import { COURTS } from '../animation'
import { SUN_COURT } from './sunPalette'

// Canchas dibujadas en metros (el grupo que las contiene ya está escalado a la pantalla).
// Medidas reglamentarias; colores y grosores de línea como en el diseño de Stitch.
// Los grosores van en píxeles (`strokeScaleEnabled={false}`) para que se vean igual en cualquier tamaño.

const FIELD_COLORS = { fill: '#0B2215', line: '#1F9D55', goal: '#DEE4DB' }
const ROLLER_COLORS = { fill: '#0D192E', line: '#2563EB', goal: '#DEE4DB' }

/** Línea con grosor fijo en píxeles. */
function Stroke(props) {
  return <Line strokeScaleEnabled={false} lineCap="round" {...props} />
}

/** Punto (penal, centro…), con un mínimo de tamaño para que se vea. */
function Spot({ x, y, color, radius = 0.2 }) {
  return <Circle x={x} y={y} radius={radius} fill={color} />
}

/** Cancha del deporte (`FIELD` o `ROLLER`). `sun`: colores claros del modo sol. */
export function Court({ sport, sun = false }) {
  return sport === 'ROLLER' ? (
    <RollerCourt colors={sun ? SUN_COURT.ROLLER : ROLLER_COLORS} />
  ) : (
    <FieldCourt colors={sun ? SUN_COURT.FIELD : FIELD_COLORS} />
  )
}

/**
 * Hockey sobre césped (reglamento FIH): 91,4 × 55 m, líneas de 23 m (22,9 m),
 * áreas de 14,63 m desde cada palo, línea punteada 5 m más afuera, punto penal a 6,475 m,
 * marcas del córner corto a 10 m de cada palo
 * y arcos de 3,66 × 1,2 m detrás de la línea de fondo.
 */
function FieldCourt({ colors }) {
  const { length, width } = COURTS.FIELD
  const { fill, line } = colors
  const middle = width / 2

  return (
    <Group>
      <Rect
        width={length}
        height={width}
        fill={fill}
        stroke={line}
        strokeWidth={3}
        strokeScaleEnabled={false}
      />
      <Stroke
        points={[length / 2, 0, length / 2, width]}
        stroke={line}
        strokeWidth={2}
      />
      {[22.9, length - 22.9].map((x) => (
        <Stroke
          key={x}
          points={[x, 0, x, width]}
          stroke={line}
          strokeWidth={2}
        />
      ))}
      <Spot x={length / 2} y={middle} color={line} />
      {/* Cada mitad: la de la derecha es la misma dada vuelta. */}
      <FieldEnd middle={middle} colors={colors} />
      <Group x={length} scaleX={-1}>
        <FieldEnd middle={middle} colors={colors} />
      </Group>
    </Group>
  )
}

const FIELD_POST = 3.66 / 2
const FIELD_CIRCLE = 14.63

function FieldEnd({ middle, colors }) {
  const { line, goal } = colors

  return (
    <Group>
      {/* Área: dos cuartos de círculo de 14,63 m con centro en cada palo, unidos por una recta. */}
      <CircleLine
        middle={middle}
        radius={FIELD_CIRCLE}
        stroke={line}
        strokeWidth={2.5}
      />
      <CircleLine
        middle={middle}
        radius={FIELD_CIRCLE + 5}
        stroke={line}
        strokeWidth={1.5}
        dash={[6, 10]}
      />
      <Spot x={6.475} y={middle} color={line} />
      {/* Marcas del córner corto: sobre la línea de fondo, dentro del área, a 10 m de cada palo */}
      {[-1, 1].map((side) => {
        const y = middle + side * (FIELD_POST + 10)
        return (
          <Stroke
            key={side}
            points={[0, y, 1, y]}
            stroke={line}
            strokeWidth={2}
          />
        )
      })}
      {/* Arco */}
      <Rect
        x={-1.2}
        y={middle - FIELD_POST}
        width={1.2}
        height={FIELD_POST * 2}
        stroke={goal}
        strokeWidth={2}
        strokeScaleEnabled={false}
      />
    </Group>
  )
}

function CircleLine({ middle, radius, ...props }) {
  return (
    <Shape
      sceneFunc={(context, shape) => {
        context.beginPath()
        context.arc(0, middle - FIELD_POST, radius, -Math.PI / 2, 0)
        context.lineTo(radius, middle + FIELD_POST)
        context.arc(0, middle + FIELD_POST, radius, 0, Math.PI / 2)
        context.strokeShape(shape)
      }}
      strokeScaleEnabled={false}
      {...props}
    />
  )
}

/**
 * Hockey sobre patines (reglamento World Skate): 40 × 20 m con esquinas de 3 m de radio,
 * línea de gol de 1,70 m a 3 m del fondo, área de 9 × 5,40 m, zona del arquero (semicírculo
 * de palo a palo), punto penal a 5,40 m, tiro libre directo a 7,40 m y círculo central de 3 m.
 */
function RollerCourt({ colors }) {
  const { length, width } = COURTS.ROLLER
  const { fill, line } = colors
  const middle = width / 2

  return (
    <Group>
      {/* Pista con las vallas alrededor */}
      <Rect
        width={length}
        height={width}
        cornerRadius={3}
        fill={fill}
        stroke={line}
        strokeWidth={4}
        strokeScaleEnabled={false}
      />
      <Stroke
        points={[length / 2, 0, length / 2, width]}
        stroke={line}
        strokeWidth={2}
      />
      <Circle
        x={length / 2}
        y={middle}
        radius={3}
        stroke={line}
        strokeWidth={2}
        strokeScaleEnabled={false}
      />
      <Spot x={length / 2} y={middle} color={line} />
      <RollerEnd middle={middle} colors={colors} />
      <Group x={length} scaleX={-1}>
        <RollerEnd middle={middle} colors={colors} />
      </Group>
    </Group>
  )
}

const ROLLER_GOAL_LINE = 3
const ROLLER_POST = 1.7 / 2

function RollerEnd({ middle, colors }) {
  const { line, goal } = colors

  return (
    <Group>
      {/* Área: 5,40 m de profundidad desde la línea de gol y 9 m de ancho */}
      <Rect
        x={ROLLER_GOAL_LINE}
        y={middle - 4.5}
        width={5.4}
        height={9}
        stroke={line}
        strokeWidth={2}
        strokeScaleEnabled={false}
      />
      {/* Zona del arquero: semicírculo de palo a palo */}
      <Shape
        sceneFunc={(context, shape) => {
          context.beginPath()
          context.arc(
            ROLLER_GOAL_LINE,
            middle,
            ROLLER_POST,
            -Math.PI / 2,
            Math.PI / 2,
          )
          context.strokeShape(shape)
        }}
        stroke={line}
        strokeWidth={1.5}
        strokeScaleEnabled={false}
      />
      <Stroke
        points={[
          ROLLER_GOAL_LINE,
          middle - ROLLER_POST,
          ROLLER_GOAL_LINE,
          middle + ROLLER_POST,
        ]}
        stroke={line}
        strokeWidth={2}
      />
      <Spot x={ROLLER_GOAL_LINE + 5.4} y={middle} color={line} radius={0.12} />
      <Spot x={ROLLER_GOAL_LINE + 7.4} y={middle} color={line} radius={0.12} />
      {/* Arco: detrás de la línea de gol */}
      <Rect
        x={ROLLER_GOAL_LINE - 0.9}
        y={middle - ROLLER_POST}
        width={0.9}
        height={ROLLER_POST * 2}
        cornerRadius={[0.4, 0, 0, 0.4]}
        stroke={goal}
        strokeWidth={2}
        strokeScaleEnabled={false}
      />
    </Group>
  )
}
