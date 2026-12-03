import { useAuthStore } from './authStore'

/**
 * Usuario logueado. Solo se usa dentro de las rutas protegidas ({@link RequireAuth}),
 * que garantizan que hay sesión.
 */
export function useCurrentUser() {
  const user = useAuthStore((state) => state.user)

  if (!user)
    throw new Error('useCurrentUser se usó fuera de una ruta protegida')
  return user
}
