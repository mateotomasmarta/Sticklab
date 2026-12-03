import { useState } from 'react'
import { Icon } from '../../../components/Icon'
import {
  DEFAULT_PAUSE_SECONDS,
  MAX_INSTRUCTION_LENGTH,
  MAX_PAUSE_SECONDS,
  MAX_STEP_NAME_LENGTH,
  SPEEDS,
} from '../animation'
import { selectStep, useEditorStore } from '../editorStore'

const speedLabel = (speed) => `${speed.toFixed(1)}x`

const inputClass =
  'min-h-10 rounded-md border border-dark-outline-variant bg-dark-surface-container px-3 py-2 font-body text-body-md text-dark-on-surface placeholder:text-dark-on-surface-variant focus:border-dark-primary focus:ring-0 disabled:opacity-50'
const labelClass = 'font-label text-label-md text-dark-on-surface-variant'

// Ajustes del paso que se está editando. Escribir en un campo es un solo paso de deshacer.
const live = {
  onFocus: () => useEditorStore.getState().beginChange(),
  onBlur: () => useEditorStore.getState().endChange(),
}

/** Nombre corto del paso (el de su tarjeta). */
export function StepNameField({ className = '' }) {
  const step = useEditorStore(selectStep)
  return (
    <label className={`flex flex-col gap-1 ${className}`}>
      <span className={labelClass}>Nombre del paso</span>
      <input
        type="text"
        value={step.name}
        maxLength={MAX_STEP_NAME_LENGTH}
        placeholder="Ej: Pase al 5"
        onChange={(event) =>
          useEditorStore.getState().updateStepLive({ name: event.target.value })
        }
        className={inputClass}
        {...live}
      />
    </label>
  )
}

/**
 * Consigna: el texto que se muestra al llegar al paso (en modo paso a paso, y en la pausa del video).
 * `multiline`: área de texto (panel del celular) en lugar de una línea.
 */
export function StepInstructionField({ multiline = false, className = '' }) {
  const step = useEditorStore(selectStep)
  const props = {
    value: step.instruction,
    maxLength: MAX_INSTRUCTION_LENGTH,
    placeholder: 'Ej: Esperar que el 5 fije al central antes de abrir.',
    onChange: (event) =>
      useEditorStore
        .getState()
        .updateStepLive({ instruction: event.target.value }),
    ...live,
  }
  return (
    <label className={`flex flex-col gap-1 ${className}`}>
      <span className={`${labelClass} flex items-center gap-1`}>
        <Icon name="chat" className="text-[16px]" />
        Consigna
      </span>
      {multiline ? (
        <textarea rows={3} className={inputClass} {...props} />
      ) : (
        <input type="text" className={inputClass} {...props} />
      )}
    </label>
  )
}

/** Velocidad del movimiento del paso (el primero no se mueve: es la posición inicial). */
export function StepSpeedField({ className = '' }) {
  const step = useEditorStore(selectStep)
  const first = useEditorStore((state) => state.stepIndex === 0)
  return (
    <label
      className={`flex items-center gap-2 ${className}`}
      title={first ? 'El primer paso es la posición inicial' : undefined}
    >
      <span className={labelClass}>Velocidad</span>
      <select
        value={step.speed}
        disabled={first}
        onChange={(event) =>
          useEditorStore
            .getState()
            .updateStep({ speed: Number(event.target.value) })
        }
        className={`${inputClass} py-1.5 pr-8 font-mono`}
      >
        {SPEEDS.map((speed) => (
          <option key={speed} value={speed}>
            {speedLabel(speed)}
          </option>
        ))}
      </select>
    </label>
  )
}

/** "Pausa con texto": en modo video, frena al llegar al paso los segundos elegidos. */
export function StepPauseField({ className = '' }) {
  const step = useEditorStore(selectStep)
  const paused = step.pauseSeconds != null
  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <button
        type="button"
        aria-pressed={paused}
        onClick={() =>
          useEditorStore.getState().updateStep({
            pauseSeconds: paused ? null : DEFAULT_PAUSE_SECONDS,
          })
        }
        className={`flex min-h-10 items-center gap-1.5 rounded-md border px-3 font-label text-label-md transition-colors duration-state-change focus-visible:outline-2 focus-visible:outline-dark-primary ${
          paused
            ? 'border-naranja-accion bg-dark-surface-container-high text-dark-on-surface'
            : 'border-dark-outline-variant text-dark-on-surface-variant hover:bg-dark-surface-container-high'
        }`}
      >
        <Icon name="pause_circle" className="text-[18px]" />
        Pausa con texto
      </button>
      {paused && (
        <PauseSeconds
          key={`${step.id}-${step.pauseSeconds}`}
          value={step.pauseSeconds}
        />
      )}
    </div>
  )
}

/** Segundos de la pausa: se guardan al salir del campo (de 0,5 a 30). */
function PauseSeconds({ value }) {
  const [text, setText] = useState(String(value))
  function commit() {
    const number = Number.parseFloat(text.replace(',', '.'))
    if (!Number.isFinite(number)) {
      setText(String(value))
      return
    }
    const seconds = Math.min(
      Math.max(Math.round(number * 2) / 2, 0.5),
      MAX_PAUSE_SECONDS,
    )
    setText(String(seconds))
    if (seconds !== value)
      useEditorStore.getState().updateStep({ pauseSeconds: seconds })
  }
  return (
    <label className="flex items-center gap-1.5">
      <input
        type="text"
        inputMode="decimal"
        aria-label="Segundos de pausa"
        value={text}
        onChange={(event) => setText(event.target.value)}
        onBlur={commit}
        onKeyDown={(event) => {
          if (event.key === 'Enter') event.currentTarget.blur()
        }}
        className={`${inputClass} w-16 py-1.5 text-center font-mono`}
      />
      <span className={labelClass}>s</span>
    </label>
  )
}
