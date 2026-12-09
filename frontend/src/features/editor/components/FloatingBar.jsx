import { useLayoutEffect, useRef, useSyncExternalStore } from 'react'
import { Icon } from '../../../components/Icon'

const STORAGE_KEY = 'sticklab-editor-bar'
// Separación mínima con los bordes de la pizarra y distancia arriba en el lugar de siempre (top-2).
const EDGE = 4
const TOP = 8
// Cuánto se corre con las flechas del teclado.
const KEY_STEP = 16

const ORIGIN = { dx: 0, dy: 0 }
const listeners = new Set()
let offset = read()

/** Corrimiento guardado (en píxeles, desde arriba al centro) o el lugar de siempre. */
function read() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY))
    if (Number.isFinite(saved?.dx) && Number.isFinite(saved?.dy)) return saved
  } catch {
    // Sin localStorage o con algo inválido: el lugar de siempre.
  }
  return ORIGIN
}

function save(next) {
  offset = next
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
  } catch {
    // Sin localStorage: vale hasta salir.
  }
  listeners.forEach((listener) => listener())
}

function subscribe(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** Corrimiento ajustado para que la barra quede entera dentro de la pizarra. */
function clamp({ dx, dy }, bar) {
  const parent = bar.offsetParent
  if (!parent) return { dx, dy }
  const maxX = Math.max(0, (parent.clientWidth - bar.offsetWidth) / 2 - EDGE)
  const maxY = Math.max(0, parent.clientHeight - bar.offsetHeight - TOP - EDGE)
  return {
    dx: Math.min(maxX, Math.max(-maxX, dx)),
    dy: Math.min(maxY, Math.max(EDGE - TOP, dy)),
  }
}

function place(bar, { dx, dy }) {
  bar.style.transform = `translate(calc(-50% + ${dx}px), ${dy}px)`
}

/**
 * Barra flotante sobre la pizarra que se puede arrastrar desde la manija de la izquierda (mouse, dedo o
 * flechas del teclado). El lugar se recuerda en el navegador (localStorage `sticklab-editor-bar`) para
 * todas las barras; doble clic en la manija la vuelve arriba al centro. Siempre queda dentro de la pizarra.
 * Props: `label` (aria-label de la barra) y `children` (su contenido).
 */
export function FloatingBar({ label, children }) {
  const ref = useRef(null)
  const saved = useSyncExternalStore(subscribe, () => offset)
  const drag = useRef(null)

  // Cada barra mide distinto: se ajusta al dibujarse (sin guardar) para que no quede afuera.
  useLayoutEffect(() => {
    const bar = ref.current
    if (!bar) return
    const update = () => place(bar, clamp(saved, bar))
    update()
    const observer = new ResizeObserver(update)
    observer.observe(bar)
    if (bar.offsetParent) observer.observe(bar.offsetParent)
    return () => observer.disconnect()
  })

  function onPointerDown(event) {
    if (event.button !== 0) return
    event.preventDefault()
    event.currentTarget.setPointerCapture(event.pointerId)
    drag.current = {
      x: event.clientX,
      y: event.clientY,
      start: clamp(saved, ref.current),
    }
  }

  function onPointerMove(event) {
    if (!drag.current) return
    const { x, y, start } = drag.current
    const next = clamp(
      { dx: start.dx + event.clientX - x, dy: start.dy + event.clientY - y },
      ref.current,
    )
    drag.current.last = next
    place(ref.current, next)
  }

  function onPointerUp() {
    if (drag.current?.last) save(drag.current.last)
    drag.current = null
  }

  function onKeyDown(event) {
    const moves = {
      ArrowLeft: [-KEY_STEP, 0],
      ArrowRight: [KEY_STEP, 0],
      ArrowUp: [0, -KEY_STEP],
      ArrowDown: [0, KEY_STEP],
    }
    const move = moves[event.key]
    if (!move) return
    event.preventDefault()
    event.stopPropagation()
    const start = clamp(saved, ref.current)
    save(clamp({ dx: start.dx + move[0], dy: start.dy + move[1] }, ref.current))
  }

  return (
    <div
      ref={ref}
      role="toolbar"
      aria-label={label}
      className="absolute top-2 left-1/2 z-10 flex w-max max-w-[calc(100%-1rem)] flex-wrap items-center justify-center gap-2 rounded-lg border border-dark-outline-variant bg-dark-surface-container-highest py-1.5 pr-1.5 pl-1 shadow-lg"
      style={{ transform: 'translate(-50%, 0)' }}
    >
      <button
        type="button"
        aria-label="Mover la barra (doble clic: volver arriba)"
        title="Arrastrá para moverla · doble clic: volver arriba"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onDoubleClick={() => save(ORIGIN)}
        onKeyDown={onKeyDown}
        className="flex h-9 w-6 shrink-0 cursor-grab touch-none items-center justify-center rounded-md text-dark-on-surface-variant hover:bg-dark-surface-container hover:text-dark-on-surface focus-visible:outline-2 focus-visible:outline-dark-primary active:cursor-grabbing"
      >
        <Icon name="drag_indicator" className="text-[20px]" />
      </button>
      {children}
    </div>
  )
}
