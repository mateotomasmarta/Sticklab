// Tamaños: sm y md en la navegación; lg en el login (más chico en celular, como en Stitch).
const sizes = {
  sm: { box: 'h-9 w-9 rounded-md', svg: 'h-5 w-5' },
  md: { box: 'h-10 w-10 rounded-md', svg: 'h-6 w-6' },
  lg: {
    box: 'h-12 w-12 rounded-lg sm:h-14 sm:w-14',
    svg: 'h-7 w-7 sm:h-8 sm:w-8',
  },
}

/** Isotipo de StickLab: palo y bocha sobre verde césped. Copiado del diseño de Stitch. */
export function LogoMark({ size = 'md' }) {
  const { box, svg } = sizes[size]

  return (
    <div
      className={`${box} flex shrink-0 items-center justify-center bg-verde-cesped text-on-verde-cesped`}
    >
      <svg
        viewBox="0 0 32 32"
        className={svg}
        fill="none"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M9 5v15c0 3.5 2.5 5.5 5.5 5.5 2.2 0 4-1.2 4.5-3.2" />
        <circle cx="22.5" cy="22.5" r="2.8" fill="currentColor" stroke="none" />
      </svg>
    </div>
  )
}
