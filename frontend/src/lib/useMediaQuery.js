import { useSyncExternalStore } from 'react'

/**
 * true mientras la pantalla cumple la media query, y se actualiza al cambiar el tamaño.
 * Ejemplo: useMediaQuery('(min-width: 1024px)') para saber si es "lg" o más (PC).
 */
export function useMediaQuery(query) {
  return useSyncExternalStore(
    (onChange) => {
      const media = window.matchMedia(query)
      media.addEventListener('change', onChange)
      return () => media.removeEventListener('change', onChange)
    },
    () => window.matchMedia(query).matches,
  )
}
