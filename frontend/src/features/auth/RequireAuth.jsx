import { useEffect } from 'react'
import { Navigate, Outlet, useLocation } from 'react-router'
import { useMe } from './api'
import { hasValidSession, useAuthStore } from './authStore'
import { TermsGate } from './components/TermsGate'

/**
 * Rutas que necesitan sesión. Sin sesión manda a /ingresar recordando la página pedida.
 * Con un token guardado muestra la app enseguida y lo verifica en segundo plano con /api/users/me;
 * si el backend lo rechaza (401), apiFetch cierra la sesión y esta ruta redirige.
 */
export function RequireAuth() {
  const location = useLocation()
  const token = useAuthStore((state) => state.token)
  const expiresAt = useAuthStore((state) => state.expiresAt)
  const user = useAuthStore((state) => state.user)
  const setUser = useAuthStore((state) => state.setUser)
  const expireSession = useAuthStore((state) => state.expireSession)
  const signedIn = hasValidSession({ token, expiresAt }) && user !== null
  const me = useMe(signedIn)

  // El token guardado ya venció según su fecha: se cierra la sesión con aviso.
  useEffect(() => {
    if (token && !hasValidSession({ token, expiresAt })) expireSession()
  }, [token, expiresAt, expireSession])

  // Mantiene el nombre y el email al día con el backend.
  useEffect(() => {
    if (me.data) setUser(me.data)
  }, [me.data, setUser])

  if (!signedIn) {
    const state = { from: location.pathname + location.search + location.hash }
    return <Navigate to="/ingresar" replace state={state} />
  }

  return (
    <>
      <Outlet />
      {/* Cuenta sin la versión vigente de los términos aceptada: se piden antes de seguir. */}
      {user.termsAccepted === false && <TermsGate />}
    </>
  )
}

/**
 * Rutas solo para quien no ingresó (el login). Con sesión vuelve a la página que se había pedido,
 * así que después de ingresar la redirección es automática.
 */
export function GuestOnly() {
  const location = useLocation()
  const signedIn = useAuthStore(
    (state) => hasValidSession(state) && state.user !== null,
  )
  if (signedIn) {
    const from = location.state?.from

    return <Navigate to={from ?? '/biblioteca'} replace />
  }

  return <Outlet />
}
