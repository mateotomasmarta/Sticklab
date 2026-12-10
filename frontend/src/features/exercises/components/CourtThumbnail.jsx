/**
 * Cancha vacía del deporte, para la tarjeta de un ejercicio que todavía no tiene miniatura.
 * Dibujos tomados de las tarjetas de Stitch, sin los jugadores.
 * Con `label` es una imagen con ese texto alternativo; sin él, decorativa.
 */
export function CourtThumbnail({ sport, label, className = 'h-36 w-full' }) {
  return (
    <svg
      viewBox="0 0 320 170"
      className={className}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      {...(label
        ? { role: 'img', 'aria-label': label }
        : { 'aria-hidden': 'true' })}
    >
      {sport === 'ROLLER' ? (
        // Patines: pista con esquinas redondeadas y arcos con vallas.
        <>
          <rect
            x="8"
            y="8"
            width="304"
            height="154"
            rx="28"
            fill="#0D192E"
            stroke="#2563EB"
            strokeWidth="1.8"
          />
          <line
            x1="160"
            y1="8"
            x2="160"
            y2="162"
            stroke="#2563EB"
            strokeWidth="1"
          />
          <circle cx="160" cy="85" r="22" stroke="#2563EB" strokeWidth="1" />
          <rect
            x="20"
            y="48"
            width="32"
            height="74"
            rx="8"
            stroke="#2563EB"
            strokeWidth="1.2"
          />
          <rect
            x="268"
            y="48"
            width="32"
            height="74"
            rx="8"
            stroke="#2563EB"
            strokeWidth="1.2"
          />
        </>
      ) : (
        // Césped: cancha con línea de 23 m y áreas.
        <>
          <rect
            x="8"
            y="8"
            width="304"
            height="154"
            rx="8"
            fill="#0B2215"
            stroke="#1F9D55"
            strokeWidth="1.5"
          />
          <line
            x1="160"
            y1="8"
            x2="160"
            y2="162"
            stroke="#1F9D55"
            strokeWidth="1"
          />
          <line
            x1="82"
            y1="8"
            x2="82"
            y2="162"
            stroke="#1F9D55"
            strokeWidth="1"
            strokeDasharray="4 4"
          />
          <line
            x1="238"
            y1="8"
            x2="238"
            y2="162"
            stroke="#1F9D55"
            strokeWidth="1"
            strokeDasharray="4 4"
          />
          <path
            d="M8 42 A44 44 0 0 1 8 128"
            stroke="#1F9D55"
            strokeWidth="1.2"
          />
          <path
            d="M312 42 A44 44 0 0 0 312 128"
            stroke="#1F9D55"
            strokeWidth="1.2"
          />
        </>
      )}
    </svg>
  )
}
