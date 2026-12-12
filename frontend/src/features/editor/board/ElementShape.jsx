import { Circle, Group, Line, Rect, RegularPolygon, Text } from 'react-konva'
import { TEAM_COLORS } from '../animation'
import { measureText } from './measureText'
import { SUN_INK } from './sunPalette'

// Dibujo de cada elemento, en píxeles y centrado en (0, 0). El tamaño no depende de la escala
// de la cancha: `size` es el radio de un jugador (como un ícono, cómodo para el dedo).

const LIGHT_STROKE = '#DEE4DB'
const ORANGE = '#F97316'
const DARK = '#0F1510'
const MONO = 'Spline Sans Mono'
const SANS = 'Instrument Sans'

const TEXT_FONT = { size: 15, weight: 600, family: SANS }

/**
 * Figura de un elemento. `text` es su texto en el paso actual (solo los textos).
 * `sun`: modo sol (cancha clara): los bordes y trazos claros pasan a oscuros.
 */
export function ElementShape({ element, teams, text, size, sun = false }) {
  const LIGHT = sun ? SUN_INK : LIGHT_STROKE
  switch (element.type) {
    case 'player':
    case 'goalkeeper': {
      const color = TEAM_COLORS[teams[element.team].color]
      const goalkeeper = element.type === 'goalkeeper'
      const label = goalkeeper ? 'ARQ' : (element.number?.toString() ?? '')
      const fontSize = goalkeeper ? size * 0.62 : size * 0.8
      return (
        <Group>
          <Circle
            radius={size}
            fill={color.fill}
            stroke={LIGHT}
            strokeWidth={goalkeeper ? 4.5 : 2.5}
          />
          <Text
            text={label}
            fontFamily={MONO}
            fontStyle={goalkeeper ? '700' : '600'}
            fontSize={fontSize}
            fill={color.text}
            width={size * 2}
            height={size * 2}
            offsetX={size}
            offsetY={size}
            align="center"
            verticalAlign="middle"
          />
        </Group>
      )
    }
    case 'ball':
      return (
        <Group>
          {/* Zona invisible más grande para poder tocarla */}
          <Circle radius={size * 0.85} fill="transparent" />
          <Circle
            radius={size * 0.42}
            fill={ORANGE}
            stroke="#FFFFFF"
            strokeWidth={2}
          />
        </Group>
      )
    case 'cone':
      return (
        <Group>
          <Circle radius={size * 0.85} fill="transparent" />
          <RegularPolygon
            sides={3}
            radius={size * 0.65}
            y={size * 0.1}
            fill={ORANGE}
            stroke={DARK}
            strokeWidth={1}
          />
        </Group>
      )
    case 'hurdle':
      // Valla: barra con dos patas, acostada a lo ancho.
      return (
        <Group>
          <Rect
            width={size * 2.6}
            height={size * 1.2}
            offsetX={size * 1.3}
            offsetY={size * 0.6}
            fill="transparent"
          />
          <Rect
            width={size * 2.4}
            height={size * 0.38}
            offsetX={size * 1.2}
            offsetY={size * 0.19}
            cornerRadius={size * 0.19}
            fill={LIGHT_STROKE}
            stroke={DARK}
            strokeWidth={1}
          />
          {[-1, 1].map((side) => (
            <Rect
              key={side}
              x={side * size * 1.05}
              width={size * 0.22}
              height={size * 0.9}
              offsetX={size * 0.11}
              offsetY={size * 0.45}
              fill={LIGHT_STROKE}
              stroke={DARK}
              strokeWidth={1}
            />
          ))}
        </Group>
      )
    case 'miniGoal':
      // Mini arco: abierto hacia la derecha cuando el giro es 0.
      return (
        <Group>
          <Rect
            width={size * 1.4}
            height={size * 2.2}
            offsetX={size * 0.7}
            offsetY={size * 1.1}
            fill="transparent"
          />
          <Line
            points={[
              size * 0.5,
              -size,
              -size * 0.5,
              -size,
              -size * 0.5,
              size,
              size * 0.5,
              size,
            ]}
            stroke={LIGHT}
            strokeWidth={3.5}
            lineCap="round"
            lineJoin="round"
          />
          <Line
            points={[-size * 0.5, -size, size * 0.5, size]}
            stroke={LIGHT}
            strokeWidth={1}
            opacity={0.4}
          />
          <Line
            points={[-size * 0.5, size, size * 0.5, -size]}
            stroke={LIGHT}
            strokeWidth={1}
            opacity={0.4}
          />
        </Group>
      )
    case 'text': {
      const content = text || 'Texto'
      const font = `${TEXT_FONT.weight} ${TEXT_FONT.size}px "${TEXT_FONT.family}"`
      const width = measureText(content, font) + 16
      const height = TEXT_FONT.size + 12
      return (
        <Group>
          <Rect
            width={width}
            height={height}
            offsetX={width / 2}
            offsetY={height / 2}
            cornerRadius={6}
            fill="rgba(15, 21, 16, 0.82)"
            stroke="rgba(222, 228, 219, 0.35)"
            strokeWidth={1}
          />
          <Text
            text={content}
            fontFamily={TEXT_FONT.family}
            fontStyle={String(TEXT_FONT.weight)}
            fontSize={TEXT_FONT.size}
            fill="#FFFFFF"
            opacity={text ? 1 : 0.55}
            width={width}
            height={height}
            offsetX={width / 2}
            offsetY={height / 2}
            align="center"
            verticalAlign="middle"
          />
        </Group>
      )
    }
    default:
      return null
  }
}
