import { Callout } from '../../../components/Callout'
import { Icon } from '../../../components/Icon'
import { PlayButton } from '../../../components/PlayButton'
import { RoundButton } from '../../../components/RoundButton'
import { usePlayerSettings } from '../playerSettings'
import { PlayerBoard } from './PlayerBoard'
import { StepAnnouncer } from './StepAnnouncer'
import { SunToggle } from './SunToggle'

/**
 * Modo presentación (Stitch: modo_presentacion): la pizarra ocupando toda la pantalla, para
 * mostrar en la cancha. Arriba el nombre y "Paso 3 / 7" y Salir; abajo tres botones grandes:
 * anterior (salta), reproducir/pausar (de corrido) y siguiente (anima hasta el próximo paso).
 * La consigna se ve siempre que el paso está quieto.
 * Con `landscape` (celular acostado), la cancha a todo el alto y todo lo demás en una columna
 * a la derecha: paso y Salir arriba, los tres botones uno debajo del otro.
 */
export function PresentationView({
  title,
  animation,
  sport,
  frame,
  playing,
  onPrevious,
  onTogglePlay,
  onNext,
  onExit,
  landscape = false,
}) {
  const sun = usePlayerSettings((state) => state.sun)
  const step = animation.steps[frame.stepIndex]
  const count = animation.steps.length
  const isLast = frame.stepIndex === count - 1 && !frame.moving

  const badge = (
    <div className="flex min-w-0 items-center gap-2 rounded-full border border-dark-outline-variant bg-dark-surface-container px-3.5 py-2">
      {!landscape && (
        <span className="hidden truncate font-title text-title-md sm:inline">
          {title}
        </span>
      )}
      <span className="shrink-0 font-mono text-mono-sm text-dark-primary tabular-nums">
        Paso {frame.stepIndex + 1} / {count}
      </span>
    </div>
  )

  const exitButton = (
    <button
      type="button"
      onClick={onExit}
      aria-label="Salir del modo presentación"
      title="Salir (Escape)"
      className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border border-dark-outline-variant bg-dark-surface-container px-4 py-2 font-label text-label-md text-dark-on-surface-variant transition-colors duration-state-change hover:bg-dark-surface-container-high hover:text-dark-on-surface"
    >
      <Icon name="close" className="text-[18px]" />
      Salir
    </button>
  )

  const board = (
    <main className="relative min-h-0 min-w-0 flex-1">
      <StepAnnouncer
        animation={animation}
        frame={frame}
        active={!frame.moving}
      />
      <PlayerBoard
        animation={animation}
        sport={sport}
        frame={frame}
        sun={sun}
      />
      {!frame.moving && step.instruction && (
        <div className="pointer-events-none absolute inset-x-0 bottom-2 flex justify-center px-2 sm:bottom-6">
          <Callout
            title={step.name || 'Consigna del paso'}
            light={sun}
            className="max-w-xl shadow-lg"
          >
            {step.instruction}
          </Callout>
        </div>
      )}
    </main>
  )

  const buttons = (
    <>
      <RoundButton
        icon="skip_previous"
        label="Paso anterior"
        size="lg"
        disabled={frame.stepIndex === 0 && !frame.moving}
        onClick={onPrevious}
        className="disabled:cursor-not-allowed disabled:opacity-40"
      />
      <PlayButton playing={playing} size="lg" onClick={onTogglePlay} />
      <RoundButton
        icon={isLast ? 'restart_alt' : 'skip_next'}
        label={isLast ? 'Volver a empezar' : 'Paso siguiente'}
        size="lg"
        onClick={onNext}
      />
    </>
  )

  const shell =
    'fixed inset-0 z-50 flex gap-3 bg-dark-surface-container-lowest p-4 pt-[max(1rem,env(safe-area-inset-top))] pr-[max(1rem,env(safe-area-inset-right))] pb-[max(0.5rem,env(safe-area-inset-bottom))] pl-[max(1rem,env(safe-area-inset-left))] font-body text-dark-on-surface'

  if (landscape)
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Presentación: ${title}`}
        className={shell}
      >
        {board}
        <aside className="flex shrink-0 flex-col items-center justify-between gap-2">
          <div className="flex flex-col items-center gap-2">
            {badge}
            <div className="flex items-center gap-2">
              <SunToggle />
              {exitButton}
            </div>
          </div>
          <div className="flex flex-col items-center gap-2">{buttons}</div>
        </aside>
      </div>
    )

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Presentación: ${title}`}
      className={`${shell} flex-col justify-between sm:gap-gutter-md sm:p-gutter-lg`}
    >
      <header className="z-10 flex items-center justify-between gap-2">
        {badge}
        <div className="flex items-center gap-2">
          <SunToggle />
          {exitButton}
        </div>
      </header>
      {board}
      <footer className="z-10 flex items-center justify-center gap-4 pb-2 sm:gap-gutter-md">
        {buttons}
      </footer>
    </div>
  )
}
