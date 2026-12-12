import { IconButton } from '../../../components/IconButton'
import { usePlayerSettings } from '../playerSettings'

/**
 * "Modo sol": la pizarra clara y de alto contraste para verla en la cancha a pleno sol.
 * Prendido queda marcado en verde; se recuerda en el navegador.
 */
export function SunToggle({ size = 'lg' }) {
  const sun = usePlayerSettings((state) => state.sun)
  const toggleSun = usePlayerSettings((state) => state.toggleSun)

  return (
    <IconButton
      icon="light_mode"
      iconFilled={sun}
      label="Modo sol"
      title={
        sun
          ? 'Modo sol prendido: pizarra clara'
          : 'Modo sol: pizarra clara para ver al sol'
      }
      aria-pressed={sun}
      size={size}
      onClick={toggleSun}
      className={`shrink-0 ${sun ? 'border-dark-primary! bg-dark-primary-container! text-dark-on-primary-container!' : ''}`}
    />
  )
}
