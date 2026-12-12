import { useEffect, useMemo, useRef, useState } from 'react'
import { useLocation, useParams, useSearchParams } from 'react-router'
import { Callout } from '../../../components/Callout'
import { Icon } from '../../../components/Icon'
import { IconButton } from '../../../components/IconButton'
import { SecondaryButton } from '../../../components/SecondaryButton'
import { parseAnimation, stepTimings } from '../../editor/animation'
import { frameAt } from '../../editor/playback'
import { useExercise } from '../../exercises/api'
import { SPORTS } from '../../exercises/labels'
import { useMediaQuery } from '../../../lib/useMediaQuery'
import { useWakeLock } from '../../../lib/useWakeLock'
import { PlayerBoard } from '../components/PlayerBoard'
import { PresentationView } from '../components/PresentationView'
import { StepAnnouncer } from '../components/StepAnnouncer'
import { SunToggle } from '../components/SunToggle'
import { usePlayerSettings } from '../playerSettings'
import { StepControls } from '../components/StepControls'
import { VideoControls } from '../components/VideoControls'
import { usePlayback } from '../usePlayback'

/**
 * Reproductor de un ejercicio: `/ejercicios/:id/ver`, sin la navegación general (como en Stitch).
 * Dos modos (`?modo=pasos`; Video por defecto): video (reproducción continua con barra de
 * progreso, velocidad y bucle) y paso a paso (salta de paso en paso, con "Ver movimiento").
 * "Volver" lleva a donde se vino (`state.from` y `state.fromLabel`, por ejemplo el editor o una sesión) o a la biblioteca.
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
  // Celular acostado (como en el editor): panel a la derecha en lugar de barras arriba y abajo.
  const isDesktop = useMediaQuery('(min-width: 1024px)')
  const isLandscape =
    useMediaQuery('(orientation: landscape) and (max-height: 500px)') &&
    !isDesktop
  const counter = `Paso ${frame.stepIndex + 1} de ${animation.steps.length}`
  const [presenting, setPresenting] = useState(false)
  /** Si la presentación pudo poner el navegador en pantalla completa (en iPhone no se puede). */
  const usedFullscreen = useRef(false)
  useWakeLock(presenting)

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

  /**
   * Modo presentación: en el mismo paso y momento, pidiendo pantalla completa al navegador.
   * Si no se puede (iPhone), ocupa toda la ventana igual.
   */
  function startPresentation() {
    setPresenting(true)
    const root = document.documentElement
    usedFullscreen.current = false
    root
      .requestFullscreen?.({ navigationUI: 'hide' })
      .then(() => (usedFullscreen.current = true))
      .catch(() => {})
  }

  function stopPresentation() {
    setPresenting(false)
    usedFullscreen.current = false
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {})
  }

  // Salir de pantalla completa con Escape (lo maneja el navegador) también cierra la presentación.
  useEffect(() => {
    function handleChange() {
      if (!document.fullscreenElement && usedFullscreen.current) {
        usedFullscreen.current = false
        setPresenting(false)
      }
    }
    document.addEventListener('fullscreenchange', handleChange)
    return () => document.removeEventListener('fullscreenchange', handleChange)
  }, [])

  /** Presentación: salta al paso anterior (al que se dejó, si iba a mitad de un movimiento). */
  function presentPrevious() {
    goToStep(Math.max(frame.stepIndex - 1, 0))
  }

  /**
   * Presentación: anima hasta el próximo paso y se frena (si ya iba en camino, termina ese
   * movimiento). En el último paso, vuelve al primero.
   */
  function presentNext() {
    if (frame.moving) {
      playback.playRange(playback.time, timings[frame.stepIndex].arrive)
      return
    }
    const next = frame.stepIndex + 1
    if (next >= timings.length) goToStep(0)
    else playback.playRange(timings[next].start, timings[next].arrive)
  }

  // Teclado (salvo en un botón o campo): en video, espacio reproduce o pausa; en paso a paso,
  // las flechas van al paso anterior o siguiente y espacio muestra el movimiento. En la
  // presentación: flechas como sus botones, espacio reproduce o pausa y Escape sale.
  const keyRef = useRef(null)
  useEffect(() => {
    keyRef.current = (event) => {
      if (presenting) {
        if (event.key === 'Escape') stopPresentation()
        else if (event.key === 'ArrowRight') presentNext()
        else if (event.key === 'ArrowLeft') presentPrevious()
        else if (event.key === ' ' && !event.target.closest('button'))
          playback.toggle()
        else return
        event.preventDefault()
        return
      }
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

  const sun = usePlayerSettings((state) => state.sun)
  const backTo = back ?? '/biblioteca'
  // `state.fromLabel` dice a dónde vuelve (por ejemplo "Volver a la sesión"); sin él, al editor.
  const backLabel =
    location.state?.fromLabel ??
    (back ? 'Volver al editor' : 'Volver a la biblioteca')

  const board = (
    <div className="relative min-h-0 flex-1 rounded-lg border border-dark-outline-variant bg-dark-surface-container-low">
      {/* Lectores de pantalla: en paso a paso al quedar quieto; en video, al pausar. */}
      <StepAnnouncer
        animation={animation}
        frame={frame}
        active={!frame.moving && (mode === 'steps' || !playback.playing)}
      />
      <div className="absolute inset-2 lg:inset-gutter-md">
        <PlayerBoard
          animation={animation}
          sport={exercise.sport}
          frame={frame}
          sun={sun}
        />
      </div>
      {showInstruction && (
        <div className="pointer-events-none absolute inset-x-2 bottom-3 flex justify-center lg:bottom-5">
          <Callout
            title={step.name || 'Consigna del paso'}
            light={sun}
            className="max-w-xl shadow-lg"
          >
            {step.instruction}
          </Callout>
        </div>
      )}
    </div>
  )

  const controls =
    mode === 'video' ? (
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
        stacked={isLandscape}
      />
    )

  const fullscreenButton = (
    <>
      <SunToggle />
      <IconButton
        icon="fullscreen"
        label="Pantalla completa"
        title="Modo presentación: pantalla completa"
        size="lg"
        onClick={startPresentation}
        className="shrink-0"
      />
    </>
  )

  if (presenting)
    return (
      <PresentationView
        title={exercise.title}
        animation={animation}
        sport={exercise.sport}
        frame={frame}
        playing={playback.playing}
        onPrevious={presentPrevious}
        onTogglePlay={playback.toggle}
        onNext={presentNext}
        onExit={stopPresentation}
        landscape={isLandscape}
      />
    )

  // Celular acostado: la cancha a todo el alto y un panel a la derecha con todo lo demás.
  if (isLandscape)
    return (
      <div className="flex h-dvh bg-dark-surface-container-lowest font-body text-dark-on-surface">
        <main
          id="contenido"
          tabIndex={-1}
          className="flex min-w-0 flex-1 flex-col p-2 pl-[max(0.5rem,env(safe-area-inset-left))] outline-none"
        >
          {board}
        </main>
        <aside
          aria-label="Ejercicio y controles"
          className="flex w-64 shrink-0 flex-col gap-2 overflow-y-auto border-l border-dark-outline-variant bg-dark-surface-container-low p-2 pr-[max(0.5rem,env(safe-area-inset-right))]"
        >
          <div className="flex items-center gap-2">
            <IconButton
              to={backTo}
              icon="arrow_back"
              label={backLabel}
              size="lg"
              className="shrink-0"
            />
            <div className="flex min-w-0 flex-1 flex-col">
              <h1 className="truncate font-headline text-title-md">
                {exercise.title}
              </h1>
              <span className="font-label text-label-sm text-dark-primary">
                {SPORTS[exercise.sport]} · {counter}
              </span>
            </div>
            {fullscreenButton}
          </div>
          <ModeTabs mode={mode} onChange={changeMode} />
          {controls}
        </aside>
      </div>
    )

  return (
    <div className="flex h-dvh flex-col bg-dark-surface font-body text-dark-on-surface">
      <header className="flex flex-col gap-3 border-b border-dark-outline-variant bg-dark-surface-container-low px-3 py-2.5 md:flex-row md:items-center md:justify-between md:px-4 lg:gap-gutter-md lg:px-gutter-lg lg:py-3">
        <div className="flex min-w-0 items-center gap-gutter-sm lg:gap-gutter-md">
          {/* Volver: con texto en PC, solo el ícono en tablet y celular (como Stitch) */}
          <div className="flex shrink-0 lg:hidden">
            <IconButton
              to={backTo}
              icon="arrow_back"
              label={backLabel}
              size="lg"
            />
          </div>
          <div className="hidden shrink-0 lg:flex">
            <SecondaryButton to={backTo} icon="arrow_back" size="sm">
              {back ? backLabel : 'Volver a biblioteca'}
            </SecondaryButton>
          </div>
          <div className="flex min-w-0 flex-col md:flex-row md:items-center md:gap-2.5 lg:gap-3">
            <h1 className="truncate font-headline text-title-md md:text-title-lg lg:text-headline-md">
              {exercise.title}
            </h1>
            <span className="hidden shrink-0 items-center rounded-full bg-verde-cesped px-2.5 py-1 font-label text-label-md text-on-verde-cesped md:inline-flex lg:px-3">
              {SPORTS[exercise.sport]}
            </span>
            {/* Celular: deporte y paso abajo del título */}
            <span className="font-label text-label-sm text-dark-primary md:hidden">
              {SPORTS[exercise.sport]} · {counter}
            </span>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-3 lg:gap-gutter-md">
          <span className="hidden shrink-0 rounded-md border border-dark-outline-variant bg-dark-surface-container px-3 py-1.5 font-mono text-mono-md text-dark-primary tabular-nums md:inline">
            {counter}
          </span>
          <ModeTabs mode={mode} onChange={changeMode} />
          {fullscreenButton}
        </div>
      </header>

      <main
        id="contenido"
        tabIndex={-1}
        className="flex min-h-0 flex-1 flex-col gap-3 bg-dark-surface-container-lowest p-2 outline-none sm:p-3 lg:gap-gutter-md lg:p-gutter-md"
      >
        {board}
        {controls}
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
            className={`inline-flex min-h-10 items-center justify-center gap-1.5 rounded-full px-2.5 py-1.5 font-label text-label-md whitespace-nowrap transition-colors duration-state-change min-[400px]:px-4 md:gap-2 lg:px-5 lg:py-2 ${selected ? 'bg-verde-cesped text-on-verde-cesped' : 'text-dark-on-surface-variant hover:text-dark-on-surface'}`}
          >
            {/* En celulares angostos sin ícono, para que "Paso a paso" entre en una línea. */}
            <span className="hidden min-[400px]:contents">
              <Icon name={item.icon} className="text-[18px]" />
            </span>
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
