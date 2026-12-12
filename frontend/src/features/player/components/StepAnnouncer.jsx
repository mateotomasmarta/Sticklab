/**
 * Anuncia el paso a los lectores de pantalla (no se ve): "Paso 3 de 7: Pase al pivote. Consigna: …".
 * Habla cuando `active` pasa a true o cambia el paso (en paso a paso y presentación, al quedar quieto;
 * en video, al pausar). Mientras no está activo queda vacío, así no interrumpe.
 */
export function StepAnnouncer({ animation, frame, active }) {
  const step = animation.steps[frame.stepIndex]
  const count = animation.steps.length
  const name = step.name || (frame.stepIndex === 0 ? 'Inicio' : '')
  const message = active
    ? [
        `Paso ${frame.stepIndex + 1} de ${count}${name ? `: ${name}` : ''}.`,
        step.instruction ? `Consigna: ${step.instruction}` : '',
      ]
        .filter(Boolean)
        .join(' ')
    : ''

  return (
    <div aria-live="polite" aria-atomic="true" className="sr-only">
      {message}
    </div>
  )
}
