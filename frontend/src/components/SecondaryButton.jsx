import { ButtonBase } from './ButtonBase'
import { textButtonSizes } from './buttonStyles'

/**
 * Botón secundario gris con borde: Ficha, Exportar, Modo presentación, Volver.
 * Props: `size` ("md" 48px o "sm" 40px), `icon`, `loading`, `to` (para que sea un link) y las de un <button>.
 */
export function SecondaryButton({ size = 'md', className = '', ...props }) {
  const { box, icon } = textButtonSizes[size]

  return (
    <ButtonBase
      iconClassName={icon}
      className={`border border-dark-outline-variant bg-dark-surface-container-high text-dark-on-surface hover:bg-dark-surface-bright ${box} ${className}`}
      {...props}
    />
  )
}
