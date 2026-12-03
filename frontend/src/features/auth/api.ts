import { useMutation, useQuery } from '@tanstack/react-query'
import { apiFetch } from '../../lib/api'
import { useAuthStore } from './authStore'
import type { AuthResponse, LoginRequest, RegisterRequest, User } from './types'

export const meQueryKey = ['users', 'me'] as const

/** Ingresar: si sale bien, la sesión queda guardada. */
export function useLogin() {
  const startSession = useAuthStore((state) => state.startSession)
  return useMutation({
    mutationFn: (request: LoginRequest) =>
      apiFetch<AuthResponse>('/api/auth/login', {
        method: 'POST',
        body: request,
      }),
    onSuccess: startSession,
  })
}

/** Crear cuenta: el backend devuelve el token, así que el usuario queda logueado. */
export function useRegister() {
  const startSession = useAuthStore((state) => state.startSession)
  return useMutation({
    mutationFn: (request: RegisterRequest) =>
      apiFetch<AuthResponse>('/api/auth/register', {
        method: 'POST',
        body: request,
      }),
    onSuccess: startSession,
  })
}

/** Datos del usuario logueado; sirve también para verificar que el token guardado sigue siendo válido. */
export function useMe(enabled: boolean) {
  return useQuery({
    queryKey: meQueryKey,
    queryFn: ({ signal }) => apiFetch<User>('/api/users/me', { signal }),
    enabled,
    staleTime: 5 * 60_000,
  })
}
