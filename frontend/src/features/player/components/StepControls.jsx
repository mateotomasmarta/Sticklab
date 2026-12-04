import { useEffect, useRef } from 'react'
import { Icon } from '../../../components/Icon'

/**
 * Controles del modo paso a paso (Stitch: panel-pasos). Anterior y Siguiente saltan directo al
 * paso; en el último, Siguiente pasa a "Volver a empezar" ("Reiniciar" en celular). "Ver movimiento" anima cómo se llega
 * al paso actual desde el anterior. Fila de pasos (número y nombre; en celular solo el número)
 * que se desliza si no entra.
 * - `steps`, `stepIndex` (el paso que se ve), `moving` (si se está viendo el movimiento).
 * - `onGo(index)`, `onShowMovement()`.
 */
export function StepControls({
  steps,
  stepIndex,
  moving,
  onGo,
  onShowMovement,
}) {
  const isLast = stepIndex === steps.length - 1
  const rowRef = useRef(null)

  // El paso actual siempre a la vista en la fila.
  useEffect(() => {
    rowRef.current
      ?.querySelector('[aria-current="step"]')
      ?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }, [stepIndex])

  const previousButton = (
    <button
      type="button"
      onClick={() => onGo(stepIndex - 1)}
      disabled={stepIndex === 0}
      className="inline-flex min-h-12 items-center justify-center gap-1.5 rounded-md border border-dark-outline-variant bg-dark-surface-container-high px-4 font-label text-label-lg text-dark-on-surface transition-colors duration-state-change hover:bg-dark-surface-bright disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-dark-surface-container-high sm:px-6"
    >
      <Icon name="chevron_left" className="text-[22px]" />
      Anterior
    </button>
  )

  const nextButton = (
    <button
      type="button"
      onClick={() => onGo(isLast ? 0 : stepIndex + 1)}
      className="inline-flex min-h-12 items-center justify-center gap-1.5 rounded-md bg-naranja-accion px-4 font-label text-label-lg whitespace-nowrap text-on-naranja-accion transition-opacity duration-state-change hover:opacity-90 sm:px-6"
    >
      {isLast ? (
        <>
          <Icon name="restart_alt" className="text-[22px]" />
          {/* En celular no entra el texto largo */}
          <span className="sm:hidden">Reiniciar</span>
          <span className="hidden sm:inline">Volver a empezar</span>
        </>
      ) : (
        <>
          Siguiente
          <Icon name="chevron_right" className="text-[22px]" />
        </>
      )}
    </button>
  )

  const movementButton = (
    <button
      type="button"
      onClick={onShowMovement}
      disabled={stepIndex === 0 || moving}
      aria-label="Ver movimiento"
      title={
        stepIndex === 0
          ? 'El primer paso es la posición inicial'
          : 'Ver cómo se llega a este paso (espacio)'
      }
      className="inline-flex min-h-12 min-w-12 items-center justify-center gap-1.5 rounded-md border border-dark-outline-variant bg-dark-surface-container-high px-3 font-label text-label-lg text-dark-on-surface transition-colors duration-state-change hover:bg-dark-surface-bright disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-dark-surface-container-high md:px-4"
    >
      <Icon name="slow_motion_video" className="text-[22px]" />
      <span className="hidden md:inline">Ver movimiento</span>
    </button>
  )

  return (
    <section
      aria-label="Controles paso a paso"
      className="flex flex-col gap-3 rounded-lg border border-dark-outline-variant bg-dark-surface-container p-3 sm:p-4"
    >
      <div className="flex items-center gap-gutter-md">
        <div className="hidden sm:contents">{previousButton}</div>
        <div
          ref={rowRef}
          className="flex flex-1 items-center gap-2 overflow-x-auto py-1 sm:justify-center-safe"
        >
          {steps.map((step, index) => {
            const current = index === stepIndex
            const name =
              step.name || (index === 0 ? 'Inicio' : `Paso ${index + 1}`)
            return (
              <button
                key={step.id}
                type="button"
                onClick={() => onGo(index)}
                aria-current={current ? 'step' : undefined}
                aria-label={`Paso ${index + 1}: ${name}`}
                className={`flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-md p-1.5 text-left transition-colors duration-state-change sm:h-14 sm:w-20 sm:items-stretch sm:justify-between ${current ? 'border-2 border-verde-cesped bg-dark-surface-container-high' : 'border border-dark-outline-variant bg-dark-surface-container-low hover:border-dark-outline'}`}
              >
                <span
                  className={`font-mono text-mono-md sm:text-mono-sm ${current ? 'text-dark-primary' : 'text-dark-on-surface-variant'}`}
                >
                  {index + 1}
                </span>
                <span
                  className={`hidden truncate font-label text-label-sm sm:block ${current ? 'text-dark-on-surface' : 'text-dark-on-surface-variant'}`}
                >
                  {name}
                </span>
              </button>
            )
          })}
        </div>
        <div className="hidden sm:contents">
          {movementButton}
          {nextButton}
        </div>
      </div>
      {/* Celular: botones grandes abajo de la fila */}
      <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] gap-2 sm:hidden">
        {previousButton}
        {movementButton}
        {nextButton}
      </div>
    </section>
  )
}
