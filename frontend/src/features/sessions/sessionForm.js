// Datos de una sesión en el formulario: título, fecha, deporte y categoría.
// Los mensajes son los mismos que los del backend (TrainingSessionRequest).

export const TITLE_MAX_LENGTH = 150

/** Valores del formulario a partir de una sesión (o vacíos para una nueva). */
export function formFromSession(session) {
  return {
    title: session?.title ?? '',
    date: session?.date ?? '',
    sport: session?.sport ?? '',
    category: session?.category ?? '',
  }
}

/** Errores por campo; vacío si se puede guardar. */
export function validateForm(form) {
  const errors = {}
  const title = form.title.trim()
  if (!title) errors.title = 'Ingresá un título.'
  else if (title.length > TITLE_MAX_LENGTH)
    errors.title = 'El título puede tener hasta 150 caracteres.'
  return errors
}

/** Datos para la API (los vacíos van como null). */
export function formToFields(form) {
  return {
    title: form.title.trim(),
    date: form.date || null,
    sport: form.sport || null,
    category: form.category || null,
  }
}
