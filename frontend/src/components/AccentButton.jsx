import { ButtonBase } from './ButtonBase'
import { textButtonSizes } from './buttonStyles'

/**
 * Botón naranja de acción destacada (Stitch: button-with-icon): "Nuevo ejercicio", "Siguiente".
 * Props: `size` ("md" 48px o "sm" 40px), `icon`, `loading`, `to` (para que sea un link) y las de un <button>.
 */
export function AccentButton({ size = 'md', className = '', ...props }) {
  const { box, icon } = textButtonSizes[size]

  return (
    <ButtonBase
      iconClassName={icon}
      className={`bg-naranja-accion text-on-naranja-accion hover:opacity-90 ${box} ${className}`}
      {...props}
    />
  )
}
