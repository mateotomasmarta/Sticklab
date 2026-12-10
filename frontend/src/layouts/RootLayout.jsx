import { Outlet } from 'react-router'
import { CookieNotice } from '../features/legal/CookieNotice'

/**
 * Lo común a todas las pantallas: el link "Saltar al contenido" (primero al tabular; va al elemento con
 * id "contenido" de cada pantalla) y el aviso de cookies.
 */
export function RootLayout() {
  return (
    <>
      <a
        href="#contenido"
        className="fixed top-2 left-2 z-[60] -translate-y-20 rounded-md bg-dark-primary px-4 py-2 font-label text-label-lg text-dark-on-primary focus:translate-y-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-dark-on-surface"
      >
        Saltar al contenido
      </a>
      <Outlet />
      <CookieNotice />
    </>
  )
}
