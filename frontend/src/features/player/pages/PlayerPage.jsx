import { useEffect, useMemo, useRef } from 'react'
import { useLocation, useParams, useSearchParams } from 'react-router'
import { Callout } from '../../../components/Callout'
import { Icon } from '../../../components/Icon'
import { SecondaryButton } from '../../../components/SecondaryButton'
import { parseAnimation, stepTimings } from '../../editor/animation'
import { frameAt } from '../../editor/playback'
import { useExercise } from '../../exercises/api'
import { SPORTS } from '../../exercises/labels'
import { PlayerBoard } from '../components/PlayerBoard'
import { StepControls } from '../components/StepControls'
import { VideoControls } from '../components/VideoControls'
import { usePlayback } from '../usePlayback'

/**
 * Reproductor de un ejercicio: `/ejercicios/:id/ver`, sin la navegación general (como en Stitch).
 * Dos modos (`?modo=pasos`; Video por defecto): video (reproducción continua con barra de
 * progreso, velocidad y bucle) y paso a paso (salta de paso en paso, con "Ver movimiento").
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
  const [searchParams, setSearchParams] = useSearchParams()
  const mode = searchParams.get('modo') === 'pasos' ? 'steps' : 'video'
  const animation = useMemo(
    () => parseAnimation(exercise.animation, exercise.sport),
    [exercise],
  )
  const timings = useMemo(() => stepTimings(animation), [animation])
  const duration = timings.at(-1).end
  const playback = usePlayback(duration)
  const frame = frameAt(animation, playback.time, timings)
  const step = animation.steps[frame.stepIndex]
  const counter = `Paso ${frame.stepIndex + 1} de ${animation.steps.length}`

  /** Paso a paso: va directo al paso, quieto (en el momento en que se llega). */
  function goToStep(index) {
    playback.pause()
    playback.seek(timings[index].arrive)
  }

  /** Paso a paso: anima cómo se llega al paso actual desde el anterior. */
  function showMovement() {
    const timing = timings[frame.stepIndex]
    if (frame.stepIndex > 0) playback.playRange(timing.start, timing.arrive)
  }

  /**
   * Cambia de modo sin perder la posición. A paso a paso: se pausa y queda en el paso que se
   * ve (si iba a mitad de un movimiento, ya llegado). A video: queda pausado en ese momento.
   * El modo va en la dirección (?modo=pasos) sin sumar una entrada al historial.
   */
  function changeMode(next) {
    if (next === mode) return
    playback.pause()
    if (next === 'steps') playback.seek(timings[frame.stepIndex].arrive)
    const params = new URLSearchParams(searchParams)
    if (next === 'steps') params.set('modo', 'pasos')
    else params.delete('modo')
    setSearchParams(params, { replace: true, state: location.state })
  }

  // Teclado (salvo en un botón o campo): en video, espacio reproduce o pausa; en paso a paso,
  // las flechas van al paso anterior o siguiente y espacio muestra el movimiento.
  const keyRef = useRef(null)
  useEffect(() => {
    keyRef.current = (event) => {
      if (event.target.closest('button, input, select, textarea, a')) return
      if (mode === 'video' && event.key === ' ') playback.toggle()
      else if (mode === 'steps' && event.key === ' ') showMovement()
      else if (mode === 'steps' && event.key === 'ArrowRight')
        goToStep(Math.min(frame.stepIndex + 1, timings.length - 1))
      else if (mode === 'steps' && event.key === 'ArrowLeft')
        goToStep(Math.max(frame.stepIndex - 1, 0))
      else return
      event.preventDefault()
    }
  })
  useEffect(() => {
    function handleKey(event) {
      if (!event.repeat || event.key !== ' ') keyRef.current(event)
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [])

  // Consigna: en video, durante la pausa del paso; en paso a paso, siempre que esté quieto.
  const showInstruction =
    Boolean(step.instruction) &&
    (mode === 'steps' ? !frame.moving : frame.paused)

  return (
    <div className="flex h-dvh flex-col bg-dark-surface font-body text-dark-on-surface">
      <header className="flex flex-col gap-3 border-b border-dark-outline-variant bg-dark-surface-container-low px-3 py-2.5 md:flex-row md:items-center md:justify-between md:gap-gutter-md md:px-gutter-lg md:py-3">
        <div className="flex min-w-0 items-center gap-gutter-sm md:gap-gutter-md">
          <SecondaryButton
            to={back ?? '/biblioteca'}
            icon="arrow_back"
            size="sm"
            className="shrink-0"
            aria-label={back ? 'Volver al editor' : 'Volver a la biblioteca'}
          >
            <span className="hidden md:inline">
              {back ? 'Volver al editor' : 'Volver a biblioteca'}
            </span>
          </SecondaryButton>
          <div className="flex min-w-0 flex-col md:flex-row md:items-center md:gap-3">
            <h1 className="truncate font-headline text-title-md md:text-headline-md">
              {exercise.title}
            </h1>
            <span className="hidden shrink-0 items-center rounded-full bg-verde-cesped px-3 py-1 font-label text-label-md text-on-verde-cesped md:inline-flex">
              {SPORTS[exercise.sport]}
            </span>
            {/* Celular: deporte y paso abajo del título */}
            <span className="font-label text-label-sm text-dark-primary md:hidden">
              {SPORTS[exercise.sport]} · {counter}
            </span>
          </div>
        </div>
        <div className="flex items-center gap-gutter-md">
          <span className="hidden shrink-0 rounded-md border border-dark-outline-variant bg-dark-surface-container px-3 py-1.5 font-mono text-mono-md text-dark-primary tabular-nums md:inline">
            {counter}
          </span>
          <ModeTabs mode={mode} onChange={changeMode} />
        </div>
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
          {showInstruction && (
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

        {mode === 'video' ? (
          <VideoControls
            playback={playback}
            timings={timings}
            duration={duration}
            stepIndex={frame.stepIndex}
          />
        ) : (
          <StepControls
            steps={animation.steps}
            stepIndex={frame.stepIndex}
            moving={playback.playing}
            onGo={goToStep}
            onShowMovement={showMovement}
          />
        )}
      </main>
    </div>
  )
}

const MODES = [
  { value: 'video', label: 'Video', icon: 'play_circle' },
  { value: 'steps', label: 'Paso a paso', icon: 'view_carousel' },
]

/** Selector de modo (Stitch: tablist con fondo verde en el elegido). En celular ocupa todo el ancho. */
function ModeTabs({ mode, onChange }) {
  return (
    <div
      role="tablist"
      aria-label="Modo de reproducción"
      className="grid flex-1 grid-cols-2 rounded-full border border-dark-outline-variant bg-dark-surface-container-high p-1 md:inline-flex md:flex-none"
    >
      {MODES.map((item) => {
        const selected = item.value === mode
        return (
          <button
            key={item.value}
            type="button"
            role="tab"
            aria-selected={selected}
            onClick={() => onChange(item.value)}
            className={`inline-flex min-h-10 items-center justify-center gap-1.5 rounded-full px-5 py-2 font-label text-label-md transition-colors duration-state-change md:gap-2 ${selected ? 'bg-verde-cesped text-on-verde-cesped' : 'text-dark-on-surface-variant hover:text-dark-on-surface'}`}
          >
            <Icon name={item.icon} className="text-[18px]" />
            {item.label}
          </button>
        )
      })}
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
