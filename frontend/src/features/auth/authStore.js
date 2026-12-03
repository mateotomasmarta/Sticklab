import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { queryClient } from '../../lib/queryClient'

const signedOut = { token: null, expiresAt: null, user: null }

/**
 * Estado de sesión. Token, vencimiento (fecha ISO) y usuario ({ id, name, email }) se guardan en localStorage.
 * `sessionExpired` es true si la última sesión se cerró porque venció (para avisarlo en el login).
 */
export const useAuthStore = create(
  persist(
    (set) => ({
      ...signedOut,
      sessionExpired: false,

      // Guarda la sesión después de ingresar o registrarse (respuesta de /api/auth/login o /register).
      startSession: (auth) =>
        set({
          token: auth.token,
          expiresAt: auth.expiresAt,
          user: auth.user,
          sessionExpired: false,
        }),

      // Actualiza los datos del usuario (al verificar el token con /api/users/me).
      setUser: (user) => set({ user }),

      // Cierre de sesión pedido por el usuario.
      logout: () => {
        set({ ...signedOut, sessionExpired: false })
        queryClient.clear()
      },

      // Cierre de sesión porque el token venció o dejó de ser válido.
      expireSession: () => {
        set({ ...signedOut, sessionExpired: true })
        queryClient.clear()
      },
    }),
    {
      name: 'sticklab-auth',
      partialize: (state) => ({
        token: state.token,
        expiresAt: state.expiresAt,
        user: state.user,
      }),
    },
  ),
)

/** true si hay un token y todavía no venció según su fecha. */
export function hasValidSession(state) {
  if (!state.token) return false
  if (!state.expiresAt) return true
  return new Date(state.expiresAt).getTime() > Date.now()
}
