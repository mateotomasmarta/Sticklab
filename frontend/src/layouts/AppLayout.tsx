import { NavLink, Outlet } from 'react-router'
import { Icon } from '../components/Icon'
import { LogoMark } from '../components/Logo'
import { initials, useCurrentUser } from '../features/auth/useCurrentUser'
import { navItems } from './navItems'
import { ProfileMenu } from './ProfileMenu'

/*
 * Layout de las pantallas con navegación (biblioteca, sesiones).
 * Desde 1024px (lg): barra lateral fija de 240px. Debajo: barra inferior fija de 64px.
 * Clases tomadas de docs/diseno/biblioteca_de_ejercicios y biblioteca_de_ejercicios_celular.
 */

const sideItemBase =
  'flex min-h-[48px] w-full items-center gap-3 rounded-md px-3 py-2.5 font-label text-label-lg transition-colors duration-state-change'
const sideItemActive = 'bg-dark-surface-container-high text-dark-primary'
const sideItemIdle =
  'text-dark-on-surface-variant hover:bg-dark-surface-container hover:text-dark-on-surface'

const bottomItemBase =
  'flex min-h-[64px] flex-col items-center justify-center gap-1'

export function AppLayout() {
  const user = useCurrentUser()

  return (
    <div className="flex min-h-dvh">
      {/* --- Barra lateral (desktop) --- */}
      <aside className="sticky top-0 hidden h-dvh justify-between border-r border-dark-outline-variant bg-dark-surface-container-low p-gutter-md lg:flex lg:w-60 lg:shrink-0 lg:flex-col">
        <div className="flex flex-col gap-gutter-lg">
          <NavLink
            to="/biblioteca"
            className="flex items-center gap-3 rounded-md px-2 py-2"
          >
            <LogoMark />
            <span className="font-display text-headline-md text-dark-on-surface">
              StickLab
            </span>
          </NavLink>

          <nav
            aria-label="Navegación principal"
            className="flex flex-col gap-gutter-xs"
          >
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `${sideItemBase} ${isActive ? sideItemActive : sideItemIdle}`
                }
              >
                <Icon name={item.icon} className="text-[22px]" />
                <span>{item.label}</span>
              </NavLink>
            ))}
            <ProfileMenu
              menuClassName="left-0 top-full mt-gutter-xs"
              renderTrigger={({ open, toggle, menuId }) => (
                <button
                  type="button"
                  onClick={toggle}
                  aria-haspopup="menu"
                  aria-expanded={open}
                  aria-controls={open ? menuId : undefined}
                  className={`${sideItemBase} ${open ? sideItemActive : sideItemIdle}`}
                >
                  <Icon name="person" className="text-[22px]" />
                  <span>Perfil</span>
                </button>
              )}
            />
          </nav>
        </div>

        <div className="flex items-center gap-3 rounded-lg border border-dark-outline-variant bg-dark-surface-container p-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-azul-pista font-label text-label-lg text-on-azul-pista">
            {initials(user.name)}
          </div>
          <div className="min-w-0">
            <p className="truncate font-label text-label-md text-dark-on-surface">
              {user.name}
            </p>
            <p className="truncate font-body text-label-sm text-dark-on-surface-variant">
              {user.email}
            </p>
          </div>
        </div>
      </aside>

      {/* --- Contenido de la pantalla --- */}
      <main className="min-w-0 flex-1 pb-24 lg:pb-0">
        <Outlet />
      </main>

      {/* --- Barra inferior (celular y tablet) --- */}
      <nav
        aria-label="Navegación móvil"
        className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t border-dark-outline-variant bg-dark-surface-container-low pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              `${bottomItemBase} ${
                isActive
                  ? 'text-dark-primary'
                  : 'accent' in item
                    ? 'text-naranja-accion'
                    : 'text-dark-on-surface-variant'
              }`
            }
          >
            <Icon name={item.icon} className="text-[22px]" />
            <span className="font-label text-label-sm">{item.shortLabel}</span>
          </NavLink>
        ))}
        <ProfileMenu
          menuClassName="right-2 bottom-full mb-gutter-sm"
          renderTrigger={({ open, toggle, menuId }) => (
            <button
              type="button"
              onClick={toggle}
              aria-haspopup="menu"
              aria-expanded={open}
              aria-controls={open ? menuId : undefined}
              className={`${bottomItemBase} w-full ${open ? 'text-dark-primary' : 'text-dark-on-surface-variant'}`}
            >
              <Icon name="person" className="text-[22px]" />
              <span className="font-label text-label-sm">Perfil</span>
            </button>
          )}
        />
      </nav>
    </div>
  )
}
