import { useQueryClient } from '@tanstack/react-query'
import { useEffect, useRef, useState } from 'react'
import { Dialog } from '../../components/Dialog'
import { Icon } from '../../components/Icon'
import { PrimaryButton } from '../../components/PrimaryButton'
import { SecondaryButton } from '../../components/SecondaryButton'
import { apiFetch } from '../../lib/api'
import { exercisesQueryKey } from '../exercises/api'
import { ExportDone, ProgressBar } from './ExportParts'

const FORMATS = {
  pdf: { title: 'Exportar PDF', noun: 'el PDF', ready: 'El PDF está listo' },
  png: {
    title: 'Exportar imagen',
    noun: 'la imagen',
    ready: 'La imagen está lista',
  },
}

/**
 * Exportar la ficha con un dibujo por paso, en PDF (hojas A4) o en una imagen PNG larga.
 * Trae el ejercicio completo, arma el archivo con una barra de progreso y al terminar ofrece Descargar y Compartir.
 * `request`: { exercise, format: 'pdf' | 'png' } (el ejercicio del listado); null para cerrada.
 */
export function ExportSheetDialog({ request, onClose }) {
  const open = request !== null
  const [attempt, setAttempt] = useState(0)
  const texts = FORMATS[request?.format ?? 'pdf']

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={texts.title}
      className="max-w-md"
    >
      {open && (
        <SheetProgress
          key={`${request.exercise.id}-${request.format}-${attempt}`}
          exercise={request.exercise}
          format={request.format}
          texts={texts}
          onRetry={() => setAttempt((value) => value + 1)}
          onClose={onClose}
        />
      )}
    </Dialog>
  )
}

function SheetProgress({ exercise, format, texts, onRetry, onClose }) {
  const queryClient = useQueryClient()
  const [state, setState] = useState({ status: 'working', progress: 0 })
  const urlRef = useRef(null)

  useEffect(() => {
    const controller = new AbortController()

    async function run() {
      try {
        const full = await queryClient.fetchQuery({
          queryKey: [...exercisesQueryKey, 'detail', exercise.id],
          queryFn: ({ signal }) =>
            apiFetch(`/api/exercises/${exercise.id}`, { signal }),
        })
        // jsPDF y el armado de la hoja se cargan recién al exportar.
        const { exportSheet, sheetFileName } = await import('./exportSheet')
        const blob = await exportSheet(full, format, {
          signal: controller.signal,
          onProgress: (progress) =>
            setState((current) =>
              current.status === 'working' ? { ...current, progress } : current,
            ),
        })
        if (controller.signal.aborted) return
        const file = new File([blob], sheetFileName(full.title, format), {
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
              : `No pudimos generar ${texts.noun}. Probá de nuevo.`,
        })
      }
    }

    run()
    return () => {
      controller.abort()
      if (urlRef.current) URL.revokeObjectURL(urlRef.current)
      urlRef.current = null
    }
  }, [exercise.id, format, texts.noun, queryClient])

  if (state.status === 'working')
    return (
      <div className="flex flex-col gap-gutter-md">
        <p className="font-body text-body-lg text-pretty text-dark-on-surface-variant">
          Armando {texts.noun} de{' '}
          <strong className="text-dark-on-surface">"{exercise.title}"</strong>{' '}
          con un dibujo por paso.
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
      message={texts.ready}
      onClose={onClose}
    />
  )
}
