import {
  createContext,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
} from 'react'
import { Link } from 'react-router'
import { Icon } from './Icon'

// Permite que cada opción cierre el menú al tocarla.
const MenuContext = createContext(() => {})

/**
 * Menú desplegable: perfil, tres puntos de las tarjetas, Exportar.
 * Se cierra al tocar fuera, con Escape o al elegir una opción.
 * Props:
 * - `renderTrigger({ open, toggle, triggerProps })`: dibuja el botón que lo abre; `triggerProps` va en ese botón.
 * - `menuClassName`: posición y ancho del menú respecto del botón (por defecto, abajo a la derecha, 192px).
 * - `children`: las opciones (MenuItem) y lo que se quiera mostrar adentro.
 */
export function Menu({
  renderTrigger,
  menuClassName = 'right-0 top-full mt-1 w-48',
  children,
}) {
  const [open, setOpen] = useState(false)
  const menuId = useId()
  const containerRef = useRef(null)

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

  const triggerProps = {
    'aria-haspopup': 'menu',
    'aria-expanded': open,
    'aria-controls': open ? menuId : undefined,
  }

  return (
    <div ref={containerRef} className="relative">
      {renderTrigger({
        open,
        toggle: () => setOpen((value) => !value),
        triggerProps,
      })}
      {open && (
        <div
          id={menuId}
          role="menu"
          className={`absolute z-40 flex flex-col rounded-md border border-dark-outline-variant bg-dark-surface-container-highest py-1.5 shadow-lg shadow-dark-shadow/40 ${menuClassName}`}
        >
          <MenuContext.Provider value={() => setOpen(false)}>
            {children}
          </MenuContext.Provider>
        </div>
      )}
    </div>
  )
}

/**
 * Opción del menú. Props: `icon`, `danger` (en rojo, para Eliminar), `to` (para que sea un link) u `onClick`.
 * Con `disabled` se ve gris y no hace nada; `hint` es un texto chico a la derecha ("Próximamente").
 */
export function MenuItem({
  icon,
  danger = false,
  disabled = false,
  hint,
  to,
  onClick,
  children,
}) {
  const close = useContext(MenuContext)
  const color = disabled
    ? 'cursor-not-allowed text-dark-on-surface-variant opacity-60'
    : danger
      ? 'text-dark-error hover:bg-dark-surface-bright'
      : 'text-dark-on-surface hover:bg-dark-surface-bright'
  const className = `flex min-h-11 w-full items-center gap-2.5 px-3.5 py-2.5 text-left font-body text-body-md focus-visible:bg-dark-surface-bright focus-visible:outline-none ${color}`
  const content = (
    <>
      {icon && <Icon name={icon} className="text-[18px]" />}
      <span className="flex-1">{children}</span>
      {hint && (
        <span className="font-label text-label-sm text-dark-on-surface-variant">
          {hint}
        </span>
      )}
    </>
  )

  if (to && !disabled) {
    return (
      <Link to={to} role="menuitem" onClick={close} className={className}>
        {content}
      </Link>
    )
  }

  return (
    <button
      type="button"
      role="menuitem"
      disabled={disabled}
      aria-disabled={disabled || undefined}
      onClick={() => {
        close()
        onClick?.()
      }}
      className={className}
    >
      {content}
    </button>
  )
}

/** Línea separadora entre grupos de opciones. */
export function MenuDivider() {
  return (
    <div
      role="separator"
      className="my-1.5 border-t border-dark-outline-variant"
    />
  )
}
