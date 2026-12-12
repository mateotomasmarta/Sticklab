// Clases compartidas por los botones (ver ButtonBase y cada estilo: PrimaryButton, IconButton…).

/** Clases que comparten todos los botones (foco visible, deshabilitado, transición). */
export const buttonBase =
  'inline-flex shrink-0 items-center justify-center transition-colors duration-state-change ease-state-change focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-dark-primary disabled:cursor-not-allowed disabled:opacity-60'

/** Tamaños de los botones con texto: md = 48px de alto, sm = 40px. */
export const textButtonSizes = {
  md: {
    box: 'min-h-12 gap-2 rounded-md px-5 py-3 font-label text-label-lg',
    icon: 'text-[20px]',
  },
  sm: {
    box: 'min-h-10 gap-1.5 rounded-md px-3.5 py-2 font-label text-label-md',
    icon: 'text-[18px]',
  },
}

/**
 * Tamaños de los botones cuadrados de solo ícono: 36, 40 y 44px. Con pantalla táctil (`pointer-coarse`)
 * los de 36 y 40 pasan a 44px, para tocarlos bien con el dedo en la cancha; con mouse quedan como en Stitch.
 */
export const squareIconSizes = {
  sm: {
    box: 'h-9 w-9 rounded-md pointer-coarse:h-11 pointer-coarse:w-11',
    icon: 'text-[18px]',
  },
  md: {
    box: 'h-10 w-10 rounded-md pointer-coarse:h-11 pointer-coarse:w-11',
    icon: 'text-[18px]',
  },
  lg: { box: 'h-11 w-11 rounded-md', icon: 'text-[20px]' },
}
