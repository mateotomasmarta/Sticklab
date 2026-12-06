import { exerciseCountText, formatDate, sessionDetails } from '../format'

/**
 * Sesiones para elegir cuál se ve (Stitch: "Planificaciones recientes"). La elegida tiene borde verde.
 * Desde xl, columna a la izquierda del detalle; más chico, una fila que se desliza de costado (como Stitch celular).
 */
export function SessionList({ sessions, selectedId, onSelect }) {
  return (
    <section
      aria-label="Lista de sesiones"
      className="flex min-w-0 flex-col gap-gutter-sm xl:col-span-4"
    >
      <h2 className="hidden font-title text-title-md text-dark-on-surface-variant xl:block">
        Planificaciones recientes
      </h2>
      <ul className="-mx-4 flex items-stretch gap-2.5 overflow-x-auto px-4 pb-1 sm:-mx-gutter-lg sm:px-gutter-lg xl:mx-0 xl:flex-col xl:gap-gutter-sm xl:overflow-visible xl:px-0 xl:pb-0">
        {sessions.map((session) => (
          <li key={session.id} className="shrink-0 xl:shrink">
            <SessionItem
              session={session}
              selected={session.id === selectedId}
              onClick={() => onSelect(session.id)}
            />
          </li>
        ))}
      </ul>
    </section>
  )
}

function SessionItem({ session, selected, onClick }) {
  const details = sessionDetails(session)
  const shortDate = formatDate(session.date, { short: true })
  const minutes = `${session.totalMinutes} min`

  return (
    <button
      type="button"
      aria-current={selected ? 'true' : undefined}
      onClick={onClick}
      className={`flex h-full max-w-64 flex-col gap-0.5 rounded-lg px-3.5 py-2.5 text-left transition-colors duration-state-change focus-visible:outline-2 focus-visible:outline-dark-primary xl:w-full xl:max-w-none xl:gap-1.5 xl:p-4 ${
        selected
          ? 'border-2 border-verde-cesped bg-dark-surface-container-high'
          : 'border border-dark-outline-variant bg-dark-surface-container hover:border-dark-outline'
      }`}
    >
      {/* Fila de celular y tablet: título y "02/12 · 55 min". */}
      <span className="block truncate font-title text-title-md text-dark-on-surface xl:hidden">
        {session.title}
      </span>
      <span
        className={`font-mono text-mono-sm tabular-nums xl:hidden ${selected ? 'text-dark-primary' : 'text-dark-on-surface-variant'}`}
      >
        {[shortDate, minutes].filter(Boolean).join(' · ')}
      </span>

      {/* Columna de PC: título y minutos arriba, fecha, deporte y categoría abajo. */}
      <span className="hidden items-start justify-between gap-2 xl:flex">
        <span className="font-title text-title-md break-words text-dark-on-surface">
          {session.title}
        </span>
        <span
          className={`shrink-0 font-mono text-mono-sm tabular-nums ${selected ? 'text-dark-primary' : 'text-dark-on-surface-variant'}`}
        >
          {minutes}
        </span>
      </span>
      <span className="hidden font-body text-body-md text-dark-on-surface-variant xl:block">
        {details || `${exerciseCountText(session.exerciseCount)}`}
      </span>
    </button>
  )
}
