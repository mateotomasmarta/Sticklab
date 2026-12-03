import { ButtonBase } from './ButtonBase'

// sm 40px (celular), md 44px (editor y reproductor), lg 64px (modo presentación).
const sizes = {
  sm: { box: 'h-10 w-10', icon: 'text-[20px]' },
  md: { box: 'h-11 w-11', icon: 'text-[22px]' },
  lg: { box: 'h-16 w-16', icon: 'text-[32px]' },
}

/**
 * Botón redondo gris de los controles de reproducción: paso anterior y siguiente.
 * Props: `icon`, `label` (obligatorio), `size` ("sm", "md" o "lg") y las de un <button>.
 */
export function RoundButton({ size = 'md', className = '', ...props }) {
  const { box, icon } = sizes[size]

  return (
    <ButtonBase
      iconClassName={icon}
      className={`rounded-full border border-dark-outline-variant bg-dark-surface-container-high text-dark-on-surface hover:bg-dark-surface-bright ${box} ${className}`}
      {...props}
    />
  )
}
