// Herramientas de la pizarra: "Mover" (seleccionar y arrastrar) y una por cada elemento que se puede agregar.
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
}

/** Elementos que se pueden girar (con la manija). */
export const ROTATABLE = new Set(['hurdle', 'miniGoal', 'text'])
