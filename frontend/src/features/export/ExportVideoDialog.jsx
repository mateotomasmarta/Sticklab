import { useQueryClient } from '@tanstack/react-query'
import { useEffect, useRef, useState } from 'react'
import { Dialog } from '../../components/Dialog'
import { Icon } from '../../components/Icon'
import { PrimaryButton } from '../../components/PrimaryButton'
import { SecondaryButton } from '../../components/SecondaryButton'
import { apiFetch } from '../../lib/api'
import { exercisesQueryKey } from '../exercises/api'

/**
 * Exportar un ejercicio a video MP4: trae el ejercicio completo, genera el video con una barra de progreso
 * (se puede cancelar) y al terminar ofrece Descargar y, si el dispositivo lo permite, Compartir.
 * `exercise`: el del listado (con id y título); null para cerrada.
 */
export function ExportVideoDialog({ exercise, onClose }) {
  const open = exercise !== null
  // Reintentar vuelve a montar el progreso.
  const [attempt, setAttempt] = useState(0)
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Exportar video"
      className="max-w-md"
    >
      {/* Se vuelve a montar con cada ejercicio: arranca de cero. */}
      {open && (
        <ExportProgress
          key={`${exercise.id}-${attempt}`}
          exercise={exercise}
          onRetry={() => setAttempt((value) => value + 1)}
          onClose={onClose}
        />
      )}
    </Dialog>
  )
}

function ExportProgress({ exercise, onRetry, onClose }) {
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
        // Mediabunny se carga recién al exportar: no pesa al abrir la app.
        const { exportVideo, videoFileName } = await import('./exportVideo')
        const blob = await exportVideo(full, {
          signal: controller.signal,
          onProgress: (progress) =>
            setState((current) =>
              current.status === 'working'
                ? { status: 'working', progress }
                : current,
            ),
        })
        const file = new File([blob], videoFileName(full.title), {
          type: 'video/mp4',
        })
        urlRef.current = URL.createObjectURL(file)
        setState({ status: 'done', file, url: urlRef.current })
      } catch (error) {
        if (error?.name === 'AbortError') return
        console.error(error)
        setState({
          status: 'error',
          message:
            error?.name === 'VideoNotSupportedError' || error?.status != null
              ? error.message
              : 'No pudimos generar el video. Probá de nuevo.',
        })
      }
    }

    run()
    return () => {
      controller.abort()
      if (urlRef.current) URL.revokeObjectURL(urlRef.current)
      urlRef.current = null
    }
  }, [exercise.id, queryClient])

  if (state.status === 'working') {
    const percent = Math.round(state.progress * 100)
    return (
      <div className="flex flex-col gap-gutter-md">
        <p className="font-body text-body-lg text-pretty text-dark-on-surface-variant">
          Generando el video de{' '}
          <strong className="text-dark-on-surface">"{exercise.title}"</strong>.
          No cierres esta ventana.
        </p>
        <div className="flex items-center gap-3">
          <div
            role="progressbar"
            aria-label="Progreso del video"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={percent}
            className="h-2.5 flex-1 overflow-hidden rounded-full bg-dark-surface-container-highest"
          >
            <div
              className="h-full rounded-full bg-verde-cesped transition-[width] duration-150"
              style={{ width: `${percent}%` }}
            />
          </div>
          <span className="w-12 text-right font-mono text-mono-md text-dark-on-surface tabular-nums">
            {percent}%
          </span>
        </div>
        <div className="flex justify-end">
          <SecondaryButton onClick={onClose}>Cancelar</SecondaryButton>
        </div>
      </div>
    )
  }

  if (state.status === 'error')
    return (
      <div className="flex flex-col gap-gutter-md">
        <p className="flex items-start gap-2 font-body text-body-lg text-pretty text-dark-on-surface">
          <Icon name="error" className="mt-0.5 text-[22px] text-dark-error" />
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

  return <ExportDone file={state.file} url={state.url} onClose={onClose} />
}

function ExportDone({ file, url, onClose }) {
  const canShare =
    typeof navigator.canShare === 'function' &&
    navigator.canShare({ files: [file] })

  async function share() {
    try {
      await navigator.share({ files: [file], title: file.name })
    } catch {
      // El usuario cerró el menú de compartir: no pasa nada.
    }
  }

  return (
    <div className="flex flex-col gap-gutter-md">
      <div className="flex items-start gap-3">
        <Icon
          name="check_circle"
          className="mt-0.5 text-[24px] text-dark-primary"
        />
        <div className="flex min-w-0 flex-col gap-0.5">
          <p className="font-title text-title-md text-dark-on-surface">
            El video está listo
          </p>
          <p className="font-mono text-mono-sm break-all text-dark-on-surface-variant">
            {file.name} · {formatSize(file.size)}
          </p>
        </div>
      </div>
      <div className="flex flex-col-reverse gap-gutter-sm sm:flex-row sm:justify-end">
        <SecondaryButton onClick={onClose}>Cerrar</SecondaryButton>
        {canShare && (
          <SecondaryButton icon="share" onClick={share}>
            Compartir
          </SecondaryButton>
        )}
        <PrimaryButton
          icon="download"
          onClick={() => {
            // Se descarga con un link armado en el momento.
            const link = document.createElement('a')
            link.href = url
            link.download = file.name
            link.click()
          }}
        >
          Descargar
        </PrimaryButton>
      </div>
    </div>
  )
}

/** 2134567 → "2,1 MB" */
function formatSize(bytes) {
  const megabytes = bytes / (1024 * 1024)
  return megabytes >= 1
    ? `${megabytes.toLocaleString('es-AR', { maximumFractionDigits: 1 })} MB`
    : `${Math.max(1, Math.round(bytes / 1024))} KB`
}
