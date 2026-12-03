import { ButtonBase } from './ButtonBase'
import { squareIconSizes } from './buttonStyles'

/**
 * Botón cuadrado de solo ícono, gris con borde: deshacer, rehacer, volver.
 * Props: `icon`, `label` (obligatorio: lo leen los lectores de pantalla), `size` ("sm" 36px, "md" 40px o "lg" 44px),
 * `to` (para que sea un link) y las de un <button>.
 */
export function IconButton({ size = 'md', className = '', ...props }) {
  const { box, icon } = squareIconSizes[size]

  return (
    <ButtonBase
      iconClassName={icon}
      className={`border border-dark-outline-variant bg-dark-surface-container-high text-dark-on-surface hover:bg-dark-surface-bright ${box} ${className}`}
      {...props}
    />
  )
}
