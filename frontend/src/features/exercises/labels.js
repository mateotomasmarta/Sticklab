// Etiquetas en español de los valores que usa la API (los enums del backend van en inglés).

export const SPORTS = {
  FIELD: 'Césped',
  ROLLER: 'Patines',
}

export const OBJECTIVES = {
  PASSING: 'Pase',
  RECEIVING: 'Recepción',
  DRIBBLING: 'Conducción',
  FINISHING: 'Definición',
  PRESSING: 'Presión',
  DEFENDING: 'Defensa',
  TACTICS: 'Táctica',
  GOALKEEPING: 'Arqueros',
  WARM_UP: 'Entrada en calor',
}

export const CATEGORIES = {
  SCHOOL: 'Escuelita',
  U12: 'Sub 12',
  U14: 'Sub 14',
  U16: 'Sub 16',
  U19: 'Sub 19',
  FIRST_TEAM: 'Primera',
  VETERANS: 'Veteranos',
}

export const INTENSITIES = {
  LOW: 'Baja',
  MEDIUM: 'Media',
  HIGH: 'Alta',
}

/** Convierte un objeto de etiquetas en opciones para SelectField: [{ value, label }]. */
export function toOptions(labels) {
  return Object.entries(labels).map(([value, label]) => ({ value, label }))
}
