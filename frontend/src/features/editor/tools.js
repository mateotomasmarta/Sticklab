// Herramientas de la pizarra: "Mover" (seleccionar y arrastrar), una por cada elemento que se puede agregar,
// "Zona" (se dibuja arrastrando) y las líneas recta (arrastrando) y curva (tocando sus puntos).
// `element` es lo que se agrega; `icon` es el ícono de Material Symbols del botón (los equipos y la bocha
// se dibujan con su color en el botón).

export const TOOLS = {
  move: { label: 'Mover', icon: 'arrow_selector_tool' },
  playerA: { label: 'Equipo A', element: { type: 'player', team: 'A' } },
  playerB: { label: 'Equipo B', element: { type: 'player', team: 'B' } },
  goalkeeper: {
    label: 'Arquero',
    icon: 'sports_handball',
    element: { type: 'goalkeeper', team: 'A' },
  },
  ball: { label: 'Bocha', element: { type: 'ball' } },
  cone: { label: 'Conos', icon: 'change_history', element: { type: 'cone' } },
  hurdle: { label: 'Vallas', icon: 'view_week', element: { type: 'hurdle' } },
  miniGoal: {
    label: 'Mini arco',
    icon: 'door_open',
    element: { type: 'miniGoal' },
  },
  text: { label: 'Texto', icon: 'title', element: { type: 'text' } },
  // La zona no se agrega con un toque: se dibuja arrastrando en la cancha.
  zone: { label: 'Zona', icon: 'select_all' },
  // Las líneas tampoco: la recta se dibuja arrastrando y la curva tocando sus puntos.
  lineStraight: { label: 'Línea recta', short: 'Recta', icon: 'pen_size_2' },
  lineCurve: { label: 'Línea curva', short: 'Curva', icon: 'gesture' },
}

/** Herramientas que dibujan una línea. */
export function isLineTool(tool) {
  return tool === 'lineStraight' || tool === 'lineCurve'
}

/** Elementos que muestran trayectoria (los demás también se mueven, pero sin línea). */
export const TRAIL_TYPES = new Set(['player', 'goalkeeper', 'ball'])

/** Elementos que se pueden girar (con la manija). */
export const ROTATABLE = new Set(['hurdle', 'miniGoal', 'text'])

/**
 * Herramientas de flecha: con una elegida, se dibuja arrastrando sobre la cancha.
 * `short` es el nombre en el cajón del celular (botones angostos) y `full`, el nombre completo si hace falta.
 */
export const ARROW_TOOLS = {
  pass: { label: 'Pase', short: 'Pase' },
  dribble: { label: 'Conducción', short: 'Conduc.' },
  run: {
    label: 'Desplazamiento',
    full: 'Desplazamiento sin bocha',
    short: 'Desplaz.',
  },
  shot: { label: 'Tiro', short: 'Tiro' },
}

export function isArrowTool(tool) {
  return tool in ARROW_TOOLS
}

const ELEMENT_NAMES = {
  player: 'Jugador',
  goalkeeper: 'Arquero',
  ball: 'Bocha',
  cone: 'Cono',
  hurdle: 'Valla',
  miniGoal: 'Mini arco',
  text: 'Texto',
}

/** Nombre de un tipo de elemento ("Jugador", "Bocha"…). */
export function elementTypeName(type) {
  return ELEMENT_NAMES[type] ?? 'Elemento'
}

/** Nombre de un elemento para leer en voz alta: "Jugador 3 del Equipo A", "Bocha"… */
export function elementLabel(element) {
  let label = elementTypeName(element.type)
  if (element.type === 'player' && element.number != null)
    label += ` ${element.number}`
  if (element.team) label += ` del Equipo ${element.team}`
  return label
}
