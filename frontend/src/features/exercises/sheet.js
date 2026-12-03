// Ficha del ejercicio: cómo se arma desde la API, cómo se valida y cómo se manda.
// En el formulario los números se guardan como texto (lo que tipea el usuario) y se convierten al enviar.

export const DESCRIPTION_MAX_LENGTH = 2000

/** Ficha vacía de un ejercicio nuevo. */
export function emptySheet(sport = 'FIELD') {
  return {
    title: '',
    sport,
    objective: '',
    category: '',
    durationMinutes: '',
    description: '',
  }
}

/** Ficha a partir de un ejercicio de la API (GET /api/exercises/:id). */
export function sheetFromExercise(exercise) {
  return {
    title: exercise.title,
    sport: exercise.sport,
    objective: exercise.objective ?? '',
    category: exercise.category ?? '',
    durationMinutes: exercise.durationMinutes?.toString() ?? '',
    description: exercise.description ?? '',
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
    durationMinutes: toNumber(sheet.durationMinutes),
    description: sheet.description.trim() || null,
    animation,
    thumbnail,
  }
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

  const duration = toNumber(sheet.durationMinutes)
  if (sheet.durationMinutes.trim() && !Number.isInteger(duration))
    errors.durationMinutes = 'Ingresá un número entero.'
  else if (duration !== null && duration < 1)
    errors.durationMinutes = 'La duración tiene que ser de al menos 1 minuto.'
  else if (duration !== null && duration > 240)
    errors.durationMinutes = 'La duración puede ser de hasta 240 minutos.'

  if (sheet.description.trim().length > DESCRIPTION_MAX_LENGTH)
    errors.description = 'La descripción puede tener hasta 2000 caracteres.'

  return errors
}

function toNumber(text) {
  const trimmed = text.trim()
  return trimmed === '' ? null : Number(trimmed)
}
