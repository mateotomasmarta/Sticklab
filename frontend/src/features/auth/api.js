import { useMutation, useQuery } from '@tanstack/react-query'
import { apiFetch } from '../../lib/api'
import { queryClient } from '../../lib/queryClient'
import { useAuthStore } from './authStore'

export const meQueryKey = ['users', 'me']

/** Ingresar: si sale bien, la sesión queda guardada. */
export function useLogin() {
  const startSession = useAuthStore((state) => state.startSession)

  return useMutation({
    mutationFn: (request) =>
      apiFetch('/api/auth/login', { method: 'POST', body: request }),
    onSuccess: startSession,
  })
}

/** Crear cuenta: el backend devuelve el token, así que el usuario queda logueado. */
export function useRegister() {
  const startSession = useAuthStore((state) => state.startSession)

  return useMutation({
    mutationFn: (request) =>
      apiFetch('/api/auth/register', { method: 'POST', body: request }),
    onSuccess: startSession,
  })
}

/**
 * Ingresar o crear la cuenta con Google ({ credential } del botón de Google). Una cuenta nueva
 * no aceptó los términos: se los pide TermsGate al entrar.
 */
export function useGoogleLogin() {
  const startSession = useAuthStore((state) => state.startSession)

  return useMutation({
    mutationFn: (request) =>
      apiFetch('/api/auth/google', { method: 'POST', body: request }),
    onSuccess: startSession,
  })
}

/** Datos del usuario logueado; sirve también para verificar que el token guardado sigue siendo válido. */
export function useMe(enabled) {
  return useQuery({
    queryKey: meQueryKey,
    queryFn: ({ signal }) => apiFetch('/api/users/me', { signal }),
    enabled,
    staleTime: 5 * 6e4,
  })
}

/** Después de cambiar algo de la cuenta: el usuario nuevo queda en la sesión y en la consulta de /me. */
function useSaveUser() {
  const setUser = useAuthStore((state) => state.setUser)
  return (user) => {
    setUser(user)
    queryClient.setQueryData(meQueryKey, user)
  }
}

/** Cambiar el nombre ({ name }). */
export function useUpdateProfile() {
  const saveUser = useSaveUser()
  return useMutation({
    mutationFn: (request) =>
      apiFetch('/api/users/me', { method: 'PUT', body: request }),
    onSuccess: saveUser,
  })
}

/** Cambiar el email ({ email, currentPassword }). */
export function useChangeEmail() {
  const saveUser = useSaveUser()
  return useMutation({
    mutationFn: (request) =>
      apiFetch('/api/users/me/email', { method: 'PUT', body: request }),
    onSuccess: saveUser,
  })
}

/**
 * Cambiar la contraseña ({ currentPassword, newPassword }), o crearla en una cuenta solo con Google
 * ({ newPassword }). Después la cuenta tiene contraseña.
 */
export function useChangePassword() {
  const saveUser = useSaveUser()
  const user = useAuthStore((state) => state.user)
  return useMutation({
    mutationFn: (request) =>
      apiFetch('/api/users/me/password', { method: 'PUT', body: request }),
    onSuccess: () => saveUser({ ...user, hasPassword: true }),
  })
}

/** Aceptar la versión vigente de los términos y la política (cuentas que no la aceptaron). */
export function useAcceptTerms() {
  const saveUser = useSaveUser()
  return useMutation({
    mutationFn: () => apiFetch('/api/users/me/terms', { method: 'POST' }),
    onSuccess: saveUser,
  })
}

/**
 * Dar de baja la cuenta: se confirma con { password } o, si la cuenta es solo con Google, con { email }.
 * Se borra todo y se cierra la sesión.
 */
export function useDeleteAccount() {
  const logout = useAuthStore((state) => state.logout)
  return useMutation({
    mutationFn: (request) =>
      apiFetch('/api/users/me', { method: 'DELETE', body: request }),
    onSuccess: logout,
  })
}
