import { useQueryClient } from '@tanstack/react-query'
import { useEffect, useRef, useState } from 'react'
import { Dialog } from '../../../components/Dialog'
import { Icon } from '../../../components/Icon'
import { PrimaryButton } from '../../../components/PrimaryButton'
import { SecondaryButton } from '../../../components/SecondaryButton'
import { apiFetch } from '../../../lib/api'
import { exercisesQueryKey } from '../../exercises/api'
import { ExportDone, ProgressBar } from '../../export/ExportParts'

/**
 * Descargar la sesión en PDF: datos de la sesión, textos y cada ejercicio con su dibujo, ficha y nota.
 * Arma el archivo con una barra de progreso y al terminar ofrece Descargar y Compartir.
 * `session`: la sesión completa (con `items`); null para cerrada.
 */
export function SessionPdfDialog({ session, onClose }) {
  const [attempt, setAttempt] = useState(0)
  const open = session !== null

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Descargar PDF"
      className="max-w-md"
    >
      {open && (
        <PdfProgress
          key={`${session.id}-${attempt}`}
          session={session}
          onRetry={() => setAttempt((value) => value + 1)}
          onClose={onClose}
        />
      )}
    </Dialog>
  )
}

function PdfProgress({ session, onRetry, onClose }) {
  const queryClient = useQueryClient()
  const [state, setState] = useState({ status: 'working', progress: 0 })
  const urlRef = useRef(null)
  // La sesión como estaba al abrir (si cambia mientras se arma, no se vuelve a empezar).
  const [snapshot] = useState(session)

  useEffect(() => {
    const controller = new AbortController()

    async function run() {
      try {
        // jsPDF y el armado de las hojas se cargan recién al descargar.
        const [{ exportSession }, { sheetFileName }] = await Promise.all([
          import('../../export/exportSession'),
          import('../../export/exportSheet'),
        ])
        const blob = await exportSession(
          snapshot,
          (id) =>
            queryClient.fetchQuery({
              queryKey: [...exercisesQueryKey, 'detail', id],
              queryFn: ({ signal }) =>
                apiFetch(`/api/exercises/${id}`, { signal }),
            }),
          {
            signal: controller.signal,
            onProgress: (progress) =>
              setState((current) =>
                current.status === 'working'
                  ? { ...current, progress }
                  : current,
              ),
          },
        )
        if (controller.signal.aborted) return
        const file = new File([blob], sheetFileName(snapshot.title, 'pdf'), {
          type: blob.type,
        })
        urlRef.current = URL.createObjectURL(file)
        setState({ status: 'done', file, url: urlRef.current })
      } catch (error) {
        if (error?.name === 'AbortError') return
        console.error(error)
        setState({
          status: 'error',
          message:
            error?.status != null
              ? error.message
              : 'No pudimos generar el PDF. Probá de nuevo.',
        })
      }
    }

    run()
    return () => {
      controller.abort()
      if (urlRef.current) URL.revokeObjectURL(urlRef.current)
      urlRef.current = null
    }
  }, [snapshot, queryClient])

  if (state.status === 'working')
    return (
      <div className="flex flex-col gap-gutter-md">
        <p className="font-body text-body-lg text-pretty text-dark-on-surface-variant">
          Armando el PDF de{' '}
          <strong className="text-dark-on-surface">"{snapshot.title}"</strong>{' '}
          con el dibujo de cada ejercicio.
        </p>
        <ProgressBar progress={state.progress} />
        <div className="flex justify-end">
          <SecondaryButton onClick={onClose}>Cancelar</SecondaryButton>
        </div>
      </div>
    )

  if (state.status === 'error')
    return (
      <div className="flex flex-col gap-gutter-md">
        <p className="flex items-start gap-2 font-body text-body-lg text-pretty text-dark-on-surface">
          <Icon
            name="error"
            className="mt-0.5 shrink-0 text-[22px] text-dark-error"
          />
          {state.message}
        </p>
        <div className="flex flex-col-reverse gap-gutter-sm sm:flex-row sm:justify-end">
          <SecondaryButton onClick={onClose}>Cerrar</SecondaryButton>
          <PrimaryButton icon="refresh" onClick={onRetry}>
            Reintentar
          </PrimaryButton>
        </div>
      </div>
    )

  return (
    <ExportDone
      file={state.file}
      url={state.url}
      message="El PDF está listo"
      onClose={onClose}
    />
  )
}
