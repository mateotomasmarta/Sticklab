import { useEffect, useMemo } from 'react'
import { useLocation, useParams } from 'react-router'
import { Callout } from '../../../components/Callout'
import { Icon } from '../../../components/Icon'
import { SecondaryButton } from '../../../components/SecondaryButton'
import { parseAnimation, stepTimings } from '../../editor/animation'
import { frameAt } from '../../editor/playback'
import { useExercise } from '../../exercises/api'
import { SPORTS } from '../../exercises/labels'
import { PlayerBoard } from '../components/PlayerBoard'
import { VideoControls } from '../components/VideoControls'
import { usePlayback } from '../usePlayback'

/**
 * Reproductor de un ejercicio: `/ejercicios/:id/ver`, sin la navegación general (como en Stitch).
 * Por ahora, modo video (tarea 4.2): reproducción continua con barra de progreso, velocidad y bucle.
 * "Volver" lleva a donde se vino (`state.from`, por ejemplo el editor) o a la biblioteca.
 */
export function PlayerPage() {
  const { id } = useParams()
  const exercise = useExercise(id)

  if (exercise.isPending)
    return (
      <PlayerMessage icon="progress_activity" spin>
        Cargando el ejercicio…
      </PlayerMessage>
    )

  if (exercise.isError)
    return (
      <PlayerMessage
        icon={exercise.error.status === 404 ? 'search_off' : 'error'}
      >
        {exercise.error.status === 404
          ? 'No encontramos este ejercicio. Puede que lo hayas eliminado.'
          : exercise.error.message}
      </PlayerMessage>
    )

  return <Player exercise={exercise.data} />
}

function Player({ exercise }) {
  const location = useLocation()
  const back = location.state?.from
  const animation = useMemo(
    () => parseAnimation(exercise.animation, exercise.sport),
    [exercise],
  )
  const timings = useMemo(() => stepTimings(animation), [animation])
  const duration = timings.at(-1).end
  const playback = usePlayback(duration)
  const frame = frameAt(animation, playback.time, timings)
  const step = animation.steps[frame.stepIndex]

  // Espacio: reproducir o pausar (salvo en un botón o campo, que usan el espacio).
  const { toggle } = playback
  useEffect(() => {
    function handleKey(event) {
      if (event.key !== ' ' || event.repeat) return
      if (event.target.closest('button, input, select, textarea, a')) return
      event.preventDefault()
      toggle()
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  })

  return (
    <div className="flex h-dvh flex-col bg-dark-surface font-body text-dark-on-surface">
      <header className="flex items-center justify-between gap-gutter-sm border-b border-dark-outline-variant bg-dark-surface-container-low px-3 py-2.5 sm:gap-gutter-md sm:px-gutter-lg sm:py-3">
        <div className="flex min-w-0 items-center gap-gutter-sm sm:gap-gutter-md">
          <SecondaryButton
            to={back ?? '/biblioteca'}
            icon="arrow_back"
            size="sm"
            className="shrink-0"
            aria-label={back ? 'Volver al editor' : 'Volver a la biblioteca'}
          >
            <span className="hidden sm:inline">
              {back ? 'Volver al editor' : 'Volver a biblioteca'}
            </span>
          </SecondaryButton>
          <div className="flex min-w-0 items-center gap-3">
            <h1 className="truncate font-headline text-title-md sm:text-headline-md">
              {exercise.title}
            </h1>
            <span className="hidden shrink-0 items-center rounded-full bg-verde-cesped px-3 py-1 font-label text-label-md text-on-verde-cesped sm:inline-flex">
              {SPORTS[exercise.sport]}
            </span>
          </div>
        </div>
        <span className="shrink-0 rounded-md border border-dark-outline-variant bg-dark-surface-container px-3 py-1.5 font-mono text-mono-md text-dark-primary tabular-nums">
          Paso {frame.stepIndex + 1} de {animation.steps.length}
        </span>
      </header>

      <main className="flex min-h-0 flex-1 flex-col gap-gutter-sm bg-dark-surface-container-lowest p-2 sm:gap-gutter-md sm:p-gutter-md">
        <div className="relative min-h-0 flex-1 rounded-lg border border-dark-outline-variant bg-dark-surface-container-low">
          <div className="absolute inset-2 sm:inset-gutter-md">
            <PlayerBoard
              animation={animation}
              sport={exercise.sport}
              frame={frame}
            />
          </div>
          {/* Consigna del paso durante su pausa */}
          {frame.paused && step.instruction && (
            <div className="pointer-events-none absolute inset-x-2 bottom-3 flex justify-center sm:bottom-5">
              <Callout
                title={step.name || 'Consigna del paso'}
                className="max-w-xl shadow-lg"
              >
                {step.instruction}
              </Callout>
            </div>
          )}
        </div>

        <VideoControls
          playback={playback}
          timings={timings}
          duration={duration}
          stepIndex={frame.stepIndex}
        />
      </main>
    </div>
  )
}

function PlayerMessage({ icon, spin = false, children }) {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-gutter-md bg-dark-background p-page-margin text-center">
      <Icon
        name={icon}
        className={`text-[40px] text-dark-outline ${spin ? 'animate-spin' : ''}`}
      />
      <p className="max-w-md font-body text-body-lg text-pretty text-dark-on-surface-variant">
        {children}
      </p>
      {!spin && (
        <SecondaryButton to="/biblioteca" icon="arrow_back">
          Volver a la biblioteca
        </SecondaryButton>
      )}
    </div>
  )
}
