import { ButtonBase } from './ButtonBase'
import { squareIconSizes } from './buttonStyles'

/**
 * Botón de solo ícono sin fondo ni borde: tres puntos de las tarjetas, cerrar paneles, subir y bajar.
 * Props: `icon`, `label` (obligatorio: lo leen los lectores de pantalla), `size` ("sm" 36px, "md" 40px o "lg" 44px),
 * `to` (para que sea un link) y las de un <button>.
 */
export function GhostIconButton({ size = 'md', className = '', ...props }) {
  const { box, icon } = squareIconSizes[size]

  return (
    <ButtonBase
      iconClassName={icon}
      className={`text-dark-on-surface-variant hover:bg-dark-surface-container-high hover:text-dark-on-surface ${box} ${className}`}
      {...props}
    />
  )
}
