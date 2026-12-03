import logoFull from '../assets/logo-full.png'
import logoMark from '../assets/logo-mark.png'

// Logo de StickLab, recortado de docs/diseno/logo_original.jpg con el fondo transparente.

const markSizes = {
  sm: 'h-9 w-9',
  md: 'h-10 w-10',
}

/**
 * Solo el dibujo (palo, frasco y gráfico), para los lugares chicos: barra lateral y celular.
 * Es decorativo: al lado siempre está el nombre o el título de la pantalla.
 */
export function LogoMark({ size = 'md' }) {
  return (
    <img
      src={logoMark}
      alt=""
      className={`${markSizes[size]} shrink-0 object-contain`}
    />
  )
}

/** Logo completo, con el nombre "StickLab" (login). `alt` = "StickLab". */
export function LogoFull({ className = '' }) {
  return (
    <img
      src={logoFull}
      alt="StickLab"
      width="588"
      height="449"
      className={`h-auto ${className}`}
    />
  )
}
