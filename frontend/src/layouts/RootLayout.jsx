import { Outlet } from 'react-router'
import { CookieNotice } from '../features/legal/CookieNotice'

/** Lo común a todas las pantallas: el aviso de cookies. */
export function RootLayout() {
  return (
    <>
      <Outlet />
      <CookieNotice />
    </>
  )
}
