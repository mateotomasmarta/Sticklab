/**
 * Cancha de hockey de fondo, muy suave. Copiada de Stitch:
 * vertical en celular y horizontal desde 640px (sm).
 */
export function CourtBackground() {
  return (
    <div
      className="pointer-events-none fixed inset-0 flex items-center justify-center opacity-15"
      aria-hidden="true"
    >
      {/* Celular */}
      <svg
        viewBox="0 0 400 760"
        className="h-full w-full sm:hidden"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <rect
          x="24"
          y="36"
          width="352"
          height="688"
          rx="44"
          stroke="#1F9D55"
          strokeWidth="2"
        />
        <line
          x1="24"
          y1="380"
          x2="376"
          y2="380"
          stroke="#1F9D55"
          strokeWidth="1.8"
        />
        <line
          x1="24"
          y1="210"
          x2="376"
          y2="210"
          stroke="#2563EB"
          strokeWidth="1.2"
          strokeDasharray="8 8"
        />
        <line
          x1="24"
          y1="550"
          x2="376"
          y2="550"
          stroke="#2563EB"
          strokeWidth="1.2"
          strokeDasharray="8 8"
        />
        <circle cx="200" cy="380" r="56" stroke="#1F9D55" strokeWidth="1.8" />
        <path
          d="M90 36 A110 110 0 0 0 310 36"
          stroke="#1F9D55"
          strokeWidth="2"
        />
        <path
          d="M90 724 A110 110 0 0 1 310 724"
          stroke="#1F9D55"
          strokeWidth="2"
        />
      </svg>

      {/* Tablet y PC */}
      <svg
        viewBox="0 0 1200 760"
        className="hidden h-full w-full sm:block"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <rect
          x="60"
          y="60"
          width="1080"
          height="640"
          rx="64"
          stroke="#1F9D55"
          strokeWidth="2.5"
        />
        <line
          x1="600"
          y1="60"
          x2="600"
          y2="700"
          stroke="#1F9D55"
          strokeWidth="2"
        />
        <line
          x1="330"
          y1="60"
          x2="330"
          y2="700"
          stroke="#2563EB"
          strokeWidth="1.5"
          strokeDasharray="10 10"
        />
        <line
          x1="870"
          y1="60"
          x2="870"
          y2="700"
          stroke="#2563EB"
          strokeWidth="1.5"
          strokeDasharray="10 10"
        />
        <circle cx="600" cy="380" r="88" stroke="#1F9D55" strokeWidth="2" />
        <circle cx="600" cy="380" r="6" fill="#1F9D55" />
        <path
          d="M60 210 A170 170 0 0 1 60 550"
          stroke="#1F9D55"
          strokeWidth="2.5"
        />
        <path
          d="M1140 210 A170 170 0 0 0 1140 550"
          stroke="#1F9D55"
          strokeWidth="2.5"
        />
        <rect
          x="34"
          y="328"
          width="26"
          height="104"
          rx="4"
          stroke="#F97316"
          strokeWidth="2"
        />
        <rect
          x="1140"
          y="328"
          width="26"
          height="104"
          rx="4"
          stroke="#F97316"
          strokeWidth="2"
        />
        {/* Trazos tácticos */}
        <path
          d="M240 260 Q410 190 560 310"
          stroke="#F97316"
          strokeWidth="2"
          strokeDasharray="8 8"
        />
        <circle cx="240" cy="260" r="14" stroke="#1F9D55" strokeWidth="2" />
        <circle cx="560" cy="310" r="14" stroke="#2563EB" strokeWidth="2" />
      </svg>
    </div>
  )
}
