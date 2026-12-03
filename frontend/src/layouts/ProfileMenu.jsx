import { useEffect, useId, useRef, useState } from 'react'
import { Icon } from '../components/Icon'
import { useAuthStore } from '../features/auth/authStore'
import { useCurrentUser } from '../features/auth/useCurrentUser'

/** Entrada "Perfil": abre un menú chico con nombre, email y "Cerrar sesión". */
export function ProfileMenu({ renderTrigger, menuClassName }) {
  const user = useCurrentUser()
  const logoutSession = useAuthStore((state) => state.logout)
  const [open, setOpen] = useState(false)
  const menuId = useId()
  const containerRef = useRef(null)

  // Se cierra al tocar fuera o con Escape.
  useEffect(() => {
    if (!open) return
    const onPointerDown = (event) => {
      if (!containerRef.current?.contains(event.target)) setOpen(false)
    }

    const onKeyDown = (event) => {
      if (event.key === 'Escape') setOpen(false)
    }

    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)

    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  const logout = () => {
    setOpen(false)

    // Sin sesión, RequireAuth lleva a /ingresar.
    logoutSession()
  }

  return (
    <div ref={containerRef} className="relative">
      {renderTrigger({
        open,
        toggle: () => setOpen((value) => !value),
        menuId,
      })}
      {open && (
        <div
          id={menuId}
          role="menu"
          className={`absolute z-40 w-64 rounded-lg border border-dark-outline-variant bg-dark-surface-container-high p-gutter-sm shadow-lg shadow-dark-shadow/40 ${menuClassName}`}
        >
          <div className="px-3 py-2">
            <p className="truncate font-label text-label-lg text-dark-on-surface">
              {user.name}
            </p>
            <p className="truncate font-body text-body-md text-dark-on-surface-variant">
              {user.email}
            </p>
          </div>
          <div className="my-gutter-xs border-t border-dark-outline-variant" />
          <button
            type="button"
            role="menuitem"
            onClick={logout}
            className="flex min-h-[48px] w-full items-center gap-3 rounded-md px-3 font-label text-label-lg text-dark-on-surface transition-colors duration-state-change hover:bg-dark-surface-container-highest"
          >
            <Icon name="logout" className="text-[22px]" />
            Cerrar sesión
          </button>
        </div>
      )}
    </div>
  )
}
