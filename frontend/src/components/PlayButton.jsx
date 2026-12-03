import { ButtonBase } from './ButtonBase'

// sm 44px (celular), md 48px (editor y reproductor), lg 80px (modo presentación).
const sizes = {
  sm: { box: 'h-11 w-11', icon: 'text-[24px]' },
  md: { box: 'h-12 w-12', icon: 'text-[26px]' },
  lg: { box: 'h-20 w-20', icon: 'text-[40px]' },
}

/**
 * Botón redondo naranja de reproducir / pausar.
 * Con `playing` muestra el ícono de pausa; el texto para lectores de pantalla cambia solo.
 * Props: `playing`, `size` ("sm", "md" o "lg") y las de un <button> (onClick…).
 */
export function PlayButton({
  playing = false,
  size = 'md',
  className = '',
  ...props
}) {
  const { box, icon } = sizes[size]

  return (
    <ButtonBase
      icon={playing ? 'pause' : 'play_arrow'}
      iconFilled
      iconClassName={icon}
      label={playing ? 'Pausar' : 'Reproducir'}
      className={`rounded-full bg-naranja-accion text-on-naranja-accion hover:opacity-90 ${box} ${className}`}
      {...props}
    />
  )
}
