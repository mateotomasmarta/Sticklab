import { ButtonBase } from './ButtonBase'
import { textButtonSizes } from './buttonStyles'

/**
 * Botón principal verde (Stitch: button-primary): Ingresar, Guardar, agregar paso.
 * Props: `size` ("md" 48px o "sm" 40px), `icon`, `loading`, `to` (para que sea un link) y las de un <button>.
 */
export function PrimaryButton({ size = 'md', className = '', ...props }) {
  const { box, icon } = textButtonSizes[size]

  return (
    <ButtonBase
      iconClassName={icon}
      className={`bg-verde-cesped text-on-verde-cesped hover:bg-dark-primary ${box} ${className}`}
      {...props}
    />
  )
}
