// Clases compartidas por los campos de formulario. Tamaños: "md" como en el login (48px) y "sm" compacto como en la ficha (40px).

export const labelClasses = {
  md: 'font-label text-label-md text-dark-on-surface',
  sm: 'font-label text-label-md text-dark-on-surface-variant',
}

const controlSizes = {
  md: 'min-h-12 bg-dark-surface-container-low py-3',
  sm: 'min-h-10 bg-dark-surface-container py-2',
}

/** Clases del control (input, select o textarea) según el tamaño y si tiene error. */
export function controlClasses(size, error) {
  const border = error
    ? 'border-dark-error focus:border-dark-error focus:ring-dark-error'
    : 'border-dark-outline-variant focus:border-verde-cesped focus:ring-verde-cesped'

  return `w-full rounded-md border text-dark-on-surface placeholder:text-dark-outline focus:ring-1 focus:outline-none ${controlSizes[size]} ${border}`
}
