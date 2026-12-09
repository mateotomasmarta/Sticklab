// Etiquetas en español de los valores que usa la API (los enums del backend van en inglés).

export const SPORTS = {
  FIELD: 'Césped',
  ROLLER: 'Patines',
}

/** Objetivos agrupados (así se muestran en los desplegables). */
export const OBJECTIVE_GROUPS = [
  {
    label: 'Técnica',
    objectives: {
      PASSING: 'Pase',
      RECEIVING: 'Recepción',
      DRIBBLING: 'Conducción',
      BALL_CONTROL: 'Control y dominio de bocha',
      ONE_ON_ONE: 'Regate / 1 contra 1',
      SHOOTING: 'Tiro / Remate',
      FINISHING: 'Definición',
      TACKLING: 'Quite / Interceptación',
      AERIAL: 'Juego aéreo',
      SKATING: 'Patinaje',
    },
  },
  {
    label: 'Táctica',
    objectives: {
      TACTICS: 'Táctica general',
      BUILD_UP: 'Salida / Construcción',
      POSITIONAL_ATTACK: 'Ataque posicional',
      COUNTER_ATTACK: 'Contraataque',
      TRANSITIONS: 'Transiciones',
      OVERLOAD: 'Superioridad numérica',
      PRESSING: 'Presión',
      DEFENDING: 'Defensa',
      PENALTY_CORNER: 'Córner corto',
      SET_PIECES: 'Pelota parada / Tiro libre',
    },
  },
  {
    label: 'Otros',
    objectives: {
      GOALKEEPING: 'Arqueros',
      SMALL_SIDED: 'Juego reducido',
      WARM_UP: 'Entrada en calor',
    },
  },
]

/** Etiqueta de cada objetivo (todos los grupos juntos). */
export const OBJECTIVES = Object.assign(
  {},
  ...OBJECTIVE_GROUPS.map((group) => group.objectives),
)

/** Opciones agrupadas para SelectField: [{ label, options: [{ value, label }] }]. */
export const objectiveOptions = OBJECTIVE_GROUPS.map((group) => ({
  label: group.label,
  options: toOptions(group.objectives),
}))

export const CATEGORIES = {
  SCHOOL: 'Escuelita',
  U12: 'Sub 12',
  U14: 'Sub 14',
  U16: 'Sub 16',
  U19: 'Sub 19',
  FIRST_TEAM: 'Primera',
  VETERANS: 'Veteranos',
}

/** Convierte un objeto de etiquetas en opciones para SelectField: [{ value, label }]. */
export function toOptions(labels) {
  return Object.entries(labels).map(([value, label]) => ({ value, label }))
}
