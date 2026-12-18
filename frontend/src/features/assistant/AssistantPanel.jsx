import { useEffect, useRef, useState } from 'react'
import { Icon } from '../../components/Icon'
import { PrimaryButton } from '../../components/PrimaryButton'
import { TextArea } from '../../components/TextArea'
import { useEditorStore } from '../editor/editorStore'
import { sheetToRequest } from '../exercises/sheet'
import { useAskAssistant, useAssistantStatus } from './api'
import { fromAssistant } from './fromAssistant'

/** Mensajes anteriores que se mandan para que entienda "agregá uno más". */
const HISTORY_MESSAGES = 10

const SUGGESTIONS = {
  ROLLER: [
    '2 contra 1 desde el medio con definición al arco',
    'Rondo 3 contra 1 en mitad de cancha',
    'Salida del arquero con dos jugadores abiertos',
  ],
  FIELD: [
    'Salida desde el fondo con cuatro defensores',
    'Córner corto a favor con pase al palo',
    '3 contra 2 en la línea de 23 con definición',
  ],
}

/**
 * Asistente de IA del editor: el entrenador escribe qué quiere y arma o cambia la ficha y la pizarra.
 * Cada cambio se puede deshacer con Deshacer. La charla vive en el store y se borra al salir del editor.
 */
export function AssistantPanel() {
  const chat = useEditorStore((state) => state.assistantChat)
  const sport = useEditorStore((state) => state.sheet.sport)
  const status = useAssistantStatus()
  const ask = useAskAssistant()
  const [message, setMessage] = useState('')
  const logRef = useRef(null)

  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight })
  }, [chat, ask.isPending])

  const available = status.data?.available ?? false
  const remaining = status.data?.remaining ?? 0
  const canSend = available && remaining > 0 && !ask.isPending

  function send(text) {
    const trimmed = text.trim()
    if (!trimmed || !canSend) return
    const editor = useEditorStore.getState()
    const history = editor.assistantChat
      .filter((entry) => !entry.error)
      .slice(-HISTORY_MESSAGES)
      .map(({ role, text }) => ({ role, text: text.slice(0, 4000) }))
    const { title, objective, category, durationMinutes, description } =
      sheetToRequest(editor.sheet)
    const sheet = { title, objective, category, durationMinutes, description }
    const add = (entry) =>
      editor.setAssistantChat((current) => [...current, entry])

    add({ role: 'user', text: trimmed })
    setMessage('')
    ask.mutate(
      {
        message: trimmed,
        sport: editor.sheet.sport,
        exercise: { sheet, animation: editor.animation },
        history,
      },
      {
        onSuccess: (result) => {
          if (result.exercise) {
            const state = useEditorStore.getState()
            state.applyAssistant(fromAssistant(result.exercise, state))
          }
          add({
            role: 'assistant',
            text: result.reply,
            applied: Boolean(result.exercise),
          })
        },
        onError: (error) =>
          add({ role: 'assistant', text: error.message, error: true }),
      },
    )
  }

  function handleKeyDown(event) {
    // Enter manda; Shift+Enter es otra línea.
    if (
      event.key === 'Enter' &&
      !event.shiftKey &&
      !event.nativeEvent.isComposing
    ) {
      event.preventDefault()
      send(message)
    }
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-gutter-sm">
      <div
        ref={logRef}
        role="log"
        aria-label="Charla con el asistente"
        className="flex min-h-40 flex-1 flex-col gap-gutter-sm overflow-y-auto"
      >
        {chat.length === 0 && (
          <div className="flex flex-col gap-gutter-sm text-body-md text-dark-on-surface-variant">
            <p>
              Contame qué ejercicio querés y lo armo en la pizarra, con la
              ficha. Después podés pedirme cambios o que traiga uno de tus
              ejercicios guardados.
            </p>
            {available && (
              <ul className="flex flex-col gap-1.5" aria-label="Ejemplos">
                {SUGGESTIONS[sport].map((suggestion) => (
                  <li key={suggestion}>
                    <button
                      type="button"
                      disabled={!canSend}
                      onClick={() => send(suggestion)}
                      className="w-full rounded-lg border border-dark-outline-variant px-3 py-2 text-left text-body-md text-dark-on-surface hover:bg-dark-surface-container-high disabled:opacity-50"
                    >
                      {suggestion}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
        {chat.map((entry, index) => (
          <ChatMessage key={index} entry={entry} />
        ))}
        {ask.isPending && (
          <p className="flex items-center gap-2 text-body-md text-dark-on-surface-variant">
            <Icon
              name="progress_activity"
              className="animate-spin text-[20px]"
            />
            Armando…
          </p>
        )}
      </div>

      {status.isSuccess && !available ? (
        <p className="text-body-md text-dark-on-surface-variant">
          El asistente no está disponible por ahora.
        </p>
      ) : (
        <form
          className="flex flex-col gap-gutter-sm"
          onSubmit={(event) => {
            event.preventDefault()
            send(message)
          }}
        >
          <TextArea
            label="¿Qué querés armar?"
            size="sm"
            rows={3}
            maxLength={2000}
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ej.: 2 contra 1 con pase a la banda y tiro"
            disabled={status.isSuccess && remaining === 0}
          />
          <div className="flex items-center justify-between gap-gutter-sm">
            <span className="font-label text-label-sm text-dark-on-surface-variant">
              {status.isSuccess &&
                (remaining === 0
                  ? 'No te quedan pedidos hoy'
                  : `Te quedan ${remaining} pedidos hoy`)}
            </span>
            <PrimaryButton
              type="submit"
              size="sm"
              icon="send"
              loading={ask.isPending}
              disabled={!canSend || !message.trim()}
            >
              Enviar
            </PrimaryButton>
          </div>
          <p className="font-label text-label-sm text-dark-on-surface-variant">
            Lo que escribís se manda a Gemini (Google) para armar el ejercicio.
            Revisalo antes de usarlo.
          </p>
        </form>
      )}
    </div>
  )
}

function ChatMessage({ entry }) {
  if (entry.role === 'user')
    return (
      <p className="max-w-[85%] self-end rounded-lg bg-dark-surface-container-high px-3 py-2 text-body-md whitespace-pre-wrap">
        <span className="sr-only">Vos: </span>
        {entry.text}
      </p>
    )
  return (
    <div
      className={`flex max-w-[90%] flex-col gap-1 self-start text-body-md ${entry.error ? 'text-dark-error' : ''}`}
    >
      <p className="whitespace-pre-wrap">
        <span className="sr-only">Asistente: </span>
        {entry.text}
      </p>
      {entry.applied && (
        <p className="flex items-center gap-1 font-label text-label-sm text-dark-primary">
          <Icon name="check" className="text-[16px]" />
          Aplicado en la pizarra y la ficha. Con Deshacer lo volvés atrás.
        </p>
      )}
    </div>
  )
}
