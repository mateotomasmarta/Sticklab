import { useEffect, useRef, useState } from 'react'
import { BottomSheet } from '../../../components/BottomSheet'
import { Dialog } from '../../../components/Dialog'
import { PrimaryButton } from '../../../components/PrimaryButton'
import { SecondaryButton } from '../../../components/SecondaryButton'
import { TextArea } from '../../../components/TextArea'

/**
 * Escribir un texto de la sesión: un bloque de texto entre ejercicios o la nota de un ejercicio.
 * `request`: { title, label, placeholder, value, maxLength, submitLabel, optional } o null para cerrada.
 * Con `optional` (la nota) se puede guardar vacío para quitarla. `onSubmit(texto)` ya sin espacios de más.
 * En celular es un panel desde abajo (`compact`).
 */
export function SessionTextDialog({ request, compact, onSubmit, onClose }) {
  const Container = compact ? BottomSheet : Dialog
  return (
    <Container
      open={request !== null}
      onClose={onClose}
      title={request?.title ?? ''}
      className="max-w-lg"
    >
      {request && (
        <TextForm request={request} onSubmit={onSubmit} onClose={onClose} />
      )}
    </Container>
  )
}

function TextForm({ request, onSubmit, onClose }) {
  const [value, setValue] = useState(request.value ?? '')
  const [error, setError] = useState(null)
  const fieldRef = useRef(null)

  // La ventana se abre después de montar el campo y pone el foco en "Cerrar": se pasa al texto, al final.
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const field = fieldRef.current
      field?.focus()
      field?.setSelectionRange(field.value.length, field.value.length)
    })
    return () => cancelAnimationFrame(frame)
  }, [])

  function handleSubmit(event) {
    event.preventDefault()
    const text = value.trim()
    if (!text && !request.optional) {
      setError('Escribí el texto.')
      return
    }
    onSubmit(text)
  }

  return (
    <form
      noValidate
      onSubmit={handleSubmit}
      className="flex flex-col gap-gutter-md"
    >
      <div className="flex flex-col gap-1">
        <TextArea
          label={request.label}
          placeholder={request.placeholder}
          value={value}
          rows={request.maxLength > 500 ? 5 : 3}
          maxLength={request.maxLength}
          error={error}
          ref={fieldRef}
          onChange={(event) => {
            setValue(event.target.value)
            if (error) setError(null)
          }}
        />
        <span className="self-end font-mono text-mono-sm text-dark-on-surface-variant tabular-nums">
          {value.length} / {request.maxLength}
        </span>
      </div>
      <div className="flex flex-col-reverse gap-gutter-sm sm:flex-row sm:justify-end">
        <SecondaryButton onClick={onClose}>Cancelar</SecondaryButton>
        <PrimaryButton type="submit">{request.submitLabel}</PrimaryButton>
      </div>
    </form>
  )
}
