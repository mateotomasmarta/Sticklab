import { CATEGORIES, OBJECTIVES, SPORTS } from '../exercises/labels'

/** "2026-12-02" → "02/12/2026" (o "02/12" con `short`). Sin fecha, ''. */
export function formatDate(date, { short = false } = {}) {
  if (!date) return ''
  const [year, month, day] = date.split('-')
  return short ? `${day}/${month}` : `${day}/${month}/${year}`
}

/** "02/12/2026 · Césped · Primera", con lo que tenga cargado. */
export function sessionDetails(session) {
  return [
    formatDate(session.date),
    SPORTS[session.sport],
    CATEGORIES[session.category],
  ]
    .filter(Boolean)
    .join(' · ')
}

/** Datos de un ejercicio en las listas: "Césped · Pase". */
export function exerciseDetails(exercise) {
  return [SPORTS[exercise.sport], OBJECTIVES[exercise.objective]]
    .filter(Boolean)
    .join(' · ')
}

/** "1 ejercicio", "4 ejercicios". */
export function exerciseCountText(count) {
  return `${count} ${count === 1 ? 'ejercicio' : 'ejercicios'}`
}
