type LogoMarkProps = {
  /** "md" para la barra lateral (40px), "sm" para el encabezado del celular (36px). */
  size?: 'sm' | 'md'
}

/** Isotipo de StickLab: palo y bocha sobre verde césped. Copiado del diseño de Stitch. */
export function LogoMark({ size = 'md' }: LogoMarkProps) {
  const box = size === 'md' ? 'h-10 w-10' : 'h-9 w-9'
  const svg = size === 'md' ? 'h-6 w-6' : 'h-5 w-5'
  return (
    <div
      className={`${box} flex shrink-0 items-center justify-center rounded-md bg-verde-cesped text-on-verde-cesped`}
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
