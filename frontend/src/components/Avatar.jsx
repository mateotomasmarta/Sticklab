import { initials } from '../lib/initials'

const sizes = {
  sm: 'h-8 w-8 text-label-md',
  md: 'h-10 w-10 text-label-lg',
}

/** Círculo azul con las iniciales del usuario. Props: `name` y `size` ("sm" o "md"). */
export function Avatar({ name, size = 'md' }) {
  return (
    <div
      aria-hidden="true"
      className={`flex shrink-0 items-center justify-center rounded-full bg-azul-pista font-label text-on-azul-pista ${sizes[size]}`}
    >
      {initials(name)}
    </div>
  )
}
