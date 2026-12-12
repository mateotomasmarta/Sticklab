import { useEffect, useRef } from 'react'
import { Icon } from '../../../components/Icon'

/**
 * Controles del modo paso a paso (Stitch: panel-pasos). Anterior y Siguiente saltan directo al
 * paso; en el último, Siguiente pasa a "Volver a empezar" ("Reiniciar" en celular).
 * "Ver movimiento" anima cómo se llega al paso actual desde el anterior.
 * Fila de pasos (número y nombre; en celular solo el número) que se desliza si no entra.
 * - Desde `sm`, todo en una fila (más chico hasta `lg`, como Stitch tablet). En celular parado o
 *   con `stacked` (panel angosto del celular acostado): la fila arriba y los botones abajo.
 * - `steps`, `stepIndex` (el paso que se ve), `moving` (si se está viendo el movimiento).
 * - `onGo(index)`, `onShowMovement()`.
 */
export function StepControls({
  steps,
  stepIndex,
  moving,
  onGo,
  onShowMovement,
  stacked = false,
}) {
  const isLast = stepIndex === steps.length - 1
  const rowRef = useRef(null)
  /** Clases solo para la distribución en una fila (desde `sm`, salvo `stacked`). */
  const wide = (classes) => (stacked ? '' : classes)

  // El paso actual siempre a la vista en la fila.
  useEffect(() => {
    rowRef.current
      ?.querySelector('[aria-current="step"]')
      ?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }, [stepIndex])

  const button =
    'inline-flex min-h-12 items-center justify-center gap-1.5 rounded-md font-label text-label-lg transition-colors duration-state-change disabled:cursor-not-allowed disabled:opacity-40'
  const grayButton = `${button} border border-dark-outline-variant bg-dark-surface-container-high text-dark-on-surface hover:bg-dark-surface-bright disabled:hover:bg-dark-surface-container-high`

  const previousButton = (
    <button
      type="button"
      onClick={() => onGo(stepIndex - 1)}
      disabled={stepIndex === 0}
      aria-label="Anterior"
      className={`${grayButton} px-3 ${wide('sm:shrink-0 sm:px-5 lg:px-6')}`}
    >
      <Icon name="chevron_left" className="text-[22px]" />
      {/* En el panel angosto del celular acostado, solo el ícono */}
      <span className={stacked ? 'hidden' : ''}>Anterior</span>
    </button>
  )

  const nextButton = (
    <button
      type="button"
      onClick={() => onGo(isLast ? 0 : stepIndex + 1)}
      className={`${button} bg-naranja-accion px-3 whitespace-nowrap text-on-naranja-accion hover:opacity-90 ${wide('sm:shrink-0 sm:px-5 lg:px-6')}`}
    >
      {isLast ? (
        <>
          <Icon name="restart_alt" className="text-[22px]" />
          {/* En celular no entra el texto largo */}
          <span className={wide('sm:hidden')}>Reiniciar</span>
          <span className={stacked ? 'hidden' : 'hidden sm:inline'}>
            Volver a empezar
          </span>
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
      className={`${grayButton} min-w-12 px-3 ${wide('sm:shrink-0 lg:px-4')}`}
    >
      <Icon name="slow_motion_video" className="text-[22px]" />
      <span className={stacked ? 'hidden' : 'hidden lg:inline'}>
        Ver movimiento
      </span>
    </button>
  )

  return (
    <section
      aria-label="Controles paso a paso"
      className={`flex flex-col gap-3 rounded-lg border border-dark-outline-variant bg-dark-surface-container p-3 ${wide('lg:p-4')}`}
    >
      <div className={`flex items-center gap-3 ${wide('lg:gap-gutter-md')}`}>
        {!stacked && <div className="hidden sm:contents">{previousButton}</div>}
        <div
          ref={rowRef}
          className={`flex min-w-0 flex-1 items-center gap-2 overflow-x-auto py-1 ${wide('sm:justify-center-safe')}`}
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
                className={`flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-md p-1.5 text-left transition-colors duration-state-change ${wide('sm:w-16 sm:items-stretch sm:justify-between lg:h-14 lg:w-20')} ${current ? 'border-2 border-verde-cesped bg-dark-surface-container-high' : 'border border-dark-outline-variant bg-dark-surface-container-low hover:border-dark-outline'}`}
              >
                <span
                  className={`font-mono text-mono-md ${wide('sm:text-mono-sm')} ${current ? 'text-dark-primary' : 'text-dark-on-surface-variant'}`}
                >
                  <span className="sr-only">Paso </span>
                  {index + 1}
                  {/* En celular el nombre no se ve: lo leen igual los lectores de pantalla. */}
                  <span className={`sr-only ${wide('sm:hidden')}`}>
                    : {name}
                  </span>
                </span>
                <span
                  className={`hidden truncate font-label text-label-sm ${wide('sm:block')} ${current ? 'text-dark-on-surface' : 'text-dark-on-surface-variant'}`}
                >
                  {name}
                </span>
              </button>
            )
          })}
        </div>
        {!stacked && (
          <div className="hidden sm:contents">
            {movementButton}
            {nextButton}
          </div>
        )}
      </div>
      {/* Celular: botones grandes abajo de la fila */}
      <div
        className={`grid gap-2 ${stacked ? 'grid-cols-[auto_auto_minmax(0,1fr)]' : 'grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] sm:hidden'}`}
      >
        {previousButton}
        {movementButton}
        {nextButton}
      </div>
    </section>
  )
}
