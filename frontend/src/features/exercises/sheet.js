// Ficha del ejercicio: cómo se arma desde la API, cómo se valida y cómo se manda.
// En el formulario los números se guardan como texto (lo que tipea el usuario) y se convierten al enviar.

/** Ficha vacía de un ejercicio nuevo. */
export function emptySheet(sport = 'FIELD') {
  return {
    title: '',
    sport,
    objective: '',
    category: '',
    players: '',
    durationMinutes: '',
    intensity: '',
    materials: '',
  }
}

/** Ficha a partir de un ejercicio de la API (GET /api/exercises/:id). */
export function sheetFromExercise(exercise) {
  return {
    title: exercise.title,
    sport: exercise.sport,
    objective: exercise.objective ?? '',
    category: exercise.category ?? '',
    players: exercise.players?.toString() ?? '',
    durationMinutes: exercise.durationMinutes?.toString() ?? '',
    intensity: exercise.intensity ?? '',
    materials: exercise.materials ?? '',
  }
}

/**
 * Cuerpo del POST o PUT. La animación y la miniatura se mandan como están
 * (el PUT reemplaza todo: si no se mandaran, se borrarían).
 */
export function sheetToRequest(
  sheet,
  { animation = {}, thumbnail = null } = {},
) {
  return {
    title: sheet.title.trim(),
    sport: sheet.sport,
    objective: sheet.objective || null,
    category: sheet.category || null,
    players: toNumber(sheet.players),
    durationMinutes: toNumber(sheet.durationMinutes),
    intensity: sheet.intensity || null,
    materials: sheet.materials.trim() || null,
    animation,
    thumbnail,
  }
}

/** true si las dos fichas tienen los mismos datos (para saber si hay cambios sin guardar). */
export function sameSheet(a, b) {
  return JSON.stringify(sheetToRequest(a)) === JSON.stringify(sheetToRequest(b))
}

/**
 * Errores por campo con los mismos mensajes que el backend (ExerciseRequest);
 * un objeto vacío si está todo bien.
 */
export function validateSheet(sheet) {
  const errors = {}
  const title = sheet.title.trim()

  if (!title) errors.title = 'Ingresá un título.'
  else if (title.length > 150)
    errors.title = 'El título puede tener hasta 150 caracteres.'

  const players = toNumber(sheet.players)
  if (sheet.players.trim() && !Number.isInteger(players))
    errors.players = 'Ingresá un número entero.'
  else if (players !== null && players < 1)
    errors.players = 'La cantidad de jugadores tiene que ser al menos 1.'
  else if (players !== null && players > 50)
    errors.players = 'La cantidad de jugadores puede ser hasta 50.'

  const duration = toNumber(sheet.durationMinutes)
  if (sheet.durationMinutes.trim() && !Number.isInteger(duration))
    errors.durationMinutes = 'Ingresá un número entero.'
  else if (duration !== null && duration < 1)
    errors.durationMinutes = 'La duración tiene que ser de al menos 1 minuto.'
  else if (duration !== null && duration > 240)
    errors.durationMinutes = 'La duración puede ser de hasta 240 minutos.'

  if (sheet.materials.trim().length > 1000)
    errors.materials = 'Los materiales pueden tener hasta 1000 caracteres.'

  return errors
}

function toNumber(text) {
  const trimmed = text.trim()
  return trimmed === '' ? null : Number(trimmed)
}
