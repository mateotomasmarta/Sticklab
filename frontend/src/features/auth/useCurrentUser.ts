import { useAuthStore } from './authStore'
import type { User } from './types'

/**
 * Usuario logueado. Solo se usa dentro de las rutas protegidas ({@link RequireAuth}),
 * que garantizan que hay sesión.
 */
export function useCurrentUser(): User {
  const user = useAuthStore((state) => state.user)
  if (!user)
    throw new Error('useCurrentUser se usó fuera de una ruta protegida')
  return user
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
