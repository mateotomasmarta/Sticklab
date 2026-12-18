import { useState } from 'react'
import { NavLink, Outlet } from 'react-router'
import { Avatar } from '../components/Avatar'
import { Icon } from '../components/Icon'
import { LogoMark } from '../components/Logo'
import { useCurrentUser } from '../features/auth/useCurrentUser'
import { navItems } from './navItems'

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

const trainingItems = navItems.filter((item) => item.group === 'training')
const otherItems = navItems.filter((item) => item.group !== 'training')

function SideItem({ item, nested = false }) {
  return (
    <NavLink
      to={item.to}
      className={({ isActive }) =>
        `${sideItemBase} ${nested ? 'pl-6' : ''} ${isActive && !item.sideOnly ? sideItemActive : sideItemIdle}`
      }
    >
      <Icon name={item.icon} className="text-[22px]" />
      <span>{item.label}</span>
    </NavLink>
  )
}

export function AppLayout() {
  const user = useCurrentUser()
  const [trainingOpen, setTrainingOpen] = useState(true)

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
            <button
              type="button"
              aria-expanded={trainingOpen}
              aria-controls="nav-entrenamiento"
              onClick={() => setTrainingOpen((open) => !open)}
              className={`${sideItemBase} ${sideItemIdle}`}
            >
              <Icon name="sports_hockey" className="text-[22px]" />
              <span className="flex-1 text-left">Entrenamiento</span>
              <Icon
                name={trainingOpen ? 'expand_less' : 'expand_more'}
                className="text-[22px]"
              />
            </button>
            {trainingOpen && (
              <div
                id="nav-entrenamiento"
                className="flex flex-col gap-gutter-xs"
              >
                {trainingItems.map((item) => (
                  <SideItem key={item.to} item={item} nested />
                ))}
              </div>
            )}
            {otherItems.map((item) => (
              <SideItem key={item.to} item={item} />
            ))}
          </nav>
        </div>

        <div className="flex items-center gap-3 rounded-lg border border-dark-outline-variant bg-dark-surface-container p-3">
          <Avatar name={user.name} />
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
      <main
        id="contenido"
        tabIndex={-1}
        className="min-w-0 flex-1 pb-24 outline-none lg:pb-0"
      >
        <Outlet />
      </main>

      {/* --- Barra inferior (celular y tablet) --- */}
      <nav
        aria-label="Navegación móvil"
        className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t border-dark-outline-variant bg-dark-surface-container-low pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        {navItems
          .filter((item) => !item.sideOnly)
          .map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `${bottomItemBase} ${isActive ? 'text-dark-primary' : 'accent' in item ? 'text-naranja-accion' : 'text-dark-on-surface-variant'}`
              }
            >
              <Icon name={item.icon} className="text-[22px]" />
              <span className="font-label text-label-sm">
                {item.shortLabel}
              </span>
            </NavLink>
          ))}
      </nav>
    </div>
  )
}
