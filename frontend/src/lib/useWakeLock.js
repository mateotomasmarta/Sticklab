import { useEffect } from 'react'

/**
 * Mientras `active` es true, pide que la pantalla no se apague sola (Screen Wake Lock).
 * El navegador lo suelta al cambiar de pestaña, así que se vuelve a pedir al volver.
 * En navegadores que no lo soportan no hace nada.
 */
export function useWakeLock(active) {
  useEffect(() => {
    if (!active || !('wakeLock' in navigator)) return
    let lock = null
    let cancelled = false

    async function request() {
      try {
        const next = await navigator.wakeLock.request('screen')
        if (cancelled) next.release()
        else lock = next
      } catch {
        // Sin permiso o con batería baja: la pantalla se apaga como siempre.
      }
    }
    function handleVisibility() {
      if (document.visibilityState === 'visible') request()
    }

    request()
    document.addEventListener('visibilitychange', handleVisibility)
    return () => {
      cancelled = true
      document.removeEventListener('visibilitychange', handleVisibility)
      lock?.release()
    }
  }, [active])
}
