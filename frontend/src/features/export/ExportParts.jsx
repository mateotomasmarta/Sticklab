import { Icon } from '../../components/Icon'
import { PrimaryButton } from '../../components/PrimaryButton'
import { SecondaryButton } from '../../components/SecondaryButton'

// Piezas comunes de las ventanas de exportar (video, PDF e imagen).

/** Barra de progreso con el porcentaje al lado. `progress`: 0 a 1. */
export function ProgressBar({ progress, label = 'Progreso' }) {
  const percent = Math.round(progress * 100)
  return (
    <div className="flex items-center gap-3">
      <div
        role="progressbar"
        aria-label={label}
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
  )
}

/**
 * Archivo listo: nombre y tamaño, Descargar y, si el dispositivo puede compartir archivos, Compartir.
 * `message`: "El video está listo", "El PDF está listo"…
 */
export function ExportDone({ file, url, message, onClose }) {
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
            {message}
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
