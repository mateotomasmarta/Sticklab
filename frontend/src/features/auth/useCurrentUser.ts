export type CurrentUser = {
  name: string
  email: string
}

/**
 * Usuario logueado.
 * PROVISORIO: devuelve un usuario de ejemplo hasta la tarea 1.3 (estado de sesión real con la API).
 */
export function useCurrentUser(): CurrentUser {
  return { name: 'Entrenador de prueba', email: 'entrenador@club.com' }
}

/** Iniciales para el avatar: "Lucas Martínez" → "LM". */
export function initials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() ?? '')
    .join('')
}
