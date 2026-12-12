import { Icon } from '../../../components/Icon'
import { PlayButton } from '../../../components/PlayButton'
import { SPEEDS } from '../../editor/animation'
import { usePlayerSettings } from '../playerSettings'

/** Con más pasos que esto, las marcas de la barra van sin "P1, P2…" (no entran). */
const MAX_STEP_LABELS = 10

/**
 * Controles del modo video (Stitch: panel-video): barra de progreso con una marca por paso,
 * reproducir/pausar, tiempo, velocidad y repetir en bucle.
 * - `playback`: lo que devuelve usePlayback; `timings`: stepTimings de la animación.
 * - `stepIndex`: el paso que se ve (su marca va en naranja).
 * Debajo de `lg` (tablet y celular) es compacto, como Stitch tablet: más bajo, velocidad sin
 * la palabra y "Bucle". En el panel angosto del celular acostado los botones bajan solos de fila.
 */
export function VideoControls({ playback, timings, duration, stepIndex }) {
  const speed = usePlayerSettings((state) => state.speed)
  const loop = usePlayerSettings((state) => state.loop)
  const { setSpeed, toggleLoop } = usePlayerSettings.getState()
  const showLabels = timings.length <= MAX_STEP_LABELS
  const percent = (seconds) => (duration > 0 ? (seconds / duration) * 100 : 0)

  return (
    <section
      aria-label="Controles de video"
      className="flex flex-col gap-3 rounded-lg border border-dark-outline-variant bg-dark-surface-container p-3 lg:p-4"
    >
      <div className="flex flex-col gap-1 lg:gap-1.5">
        <input
          type="range"
          min={0}
          max={duration || 0}
          step={0.01}
          value={playback.time}
          onChange={(event) => playback.seek(Number(event.target.value))}
          disabled={duration <= 0}
          aria-label="Progreso del ejercicio"
          aria-valuetext={`${formatTime(playback.time)} de ${formatTime(duration)}, paso ${stepIndex + 1}`}
          className="w-full cursor-pointer accent-naranja-accion disabled:cursor-default"
        />
        {/* Marcas de los pasos: llevan al momento en que se llega a cada uno. */}
        <div className="relative mx-2 h-6">
          {timings.map((timing, index) => (
            <button
              key={timing.stepId}
              type="button"
              onClick={() => playback.seek(timing.arrive)}
              aria-label={
                showLabels
                  ? `P${index + 1}: ir al paso ${index + 1}`
                  : `Ir al paso ${index + 1}`
              }
              title={`Paso ${index + 1}`}
              style={{ left: `${percent(timing.arrive)}%` }}
              className={`absolute top-0 flex h-6 min-w-6 -translate-x-1/2 items-center justify-center rounded-sm px-0.5 font-mono text-mono-sm transition-colors duration-state-change hover:text-dark-on-surface focus-visible:outline-2 focus-visible:outline-dark-primary ${index === stepIndex ? 'text-naranja-accion' : 'text-dark-on-surface-variant'}`}
            >
              {showLabels ? (
                `P${index + 1}`
              ) : (
                <span
                  aria-hidden="true"
                  className={`h-2.5 w-0.5 rounded-full ${index === stepIndex ? 'bg-naranja-accion' : 'bg-dark-outline'}`}
                />
              )}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-x-gutter-sm gap-y-2">
        <div className="flex items-center gap-3">
          <PlayButton
            playing={playback.playing}
            disabled={duration <= 0}
            onClick={playback.toggle}
            title={
              playback.playing ? 'Pausar (espacio)' : 'Reproducir (espacio)'
            }
          />
          <span className="font-mono text-mono-md text-dark-on-surface tabular-nums">
            {formatTime(playback.time)} / {formatTime(duration)}
          </span>
        </div>

        <div className="flex items-center gap-2 lg:gap-gutter-sm">
          <label className="inline-flex min-h-10 items-center gap-2 rounded-md border border-dark-outline-variant bg-dark-surface-container-high px-3 lg:min-h-11 lg:px-3.5">
            {/* Compacto (tablet y celular): sin la palabra, como Stitch tablet */}
            <span className="hidden font-label text-label-md text-dark-on-surface-variant lg:inline">
              Velocidad
            </span>
            <select
              value={speed}
              onChange={(event) => setSpeed(Number(event.target.value))}
              aria-label="Velocidad de reproducción"
              className="border-0 bg-transparent p-0 pr-6 font-mono text-mono-md text-dark-primary focus:ring-0"
            >
              {SPEEDS.map((value) => (
                <option
                  key={value}
                  value={value}
                  className="bg-dark-surface-container-high"
                >
                  {value}x
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            onClick={toggleLoop}
            aria-pressed={loop}
            aria-label="Repetir en bucle"
            className={`inline-flex min-h-10 items-center gap-1.5 rounded-md px-3 font-label text-label-md transition-colors duration-state-change lg:min-h-11 lg:px-4 ${loop ? 'bg-verde-cesped text-on-verde-cesped' : 'border border-dark-outline-variant bg-dark-surface-container-high text-dark-on-surface hover:bg-dark-surface-bright'}`}
          >
            <Icon name="repeat" className="text-[20px]" />
            <span className="lg:hidden">Bucle</span>
            <span className="hidden lg:inline">Repetir en bucle</span>
          </button>
        </div>
      </div>
    </section>
  )
}

/** Segundos en "mm:ss". */
function formatTime(seconds) {
  const total = Math.floor(seconds)
  const minutes = String(Math.floor(total / 60)).padStart(2, '0')
  return `${minutes}:${String(total % 60).padStart(2, '0')}`
}
