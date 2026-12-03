import { Icon } from './Icon'

type PlaceholderPageProps = {
  title: string
  icon: string
  /** Texto del recuadro, por ejemplo "Esta pantalla se arma en la tarea 2.4." */
  message: string
}

/** Pantalla provisoria mientras no se construye la vista real a partir de Stitch. */
export function PlaceholderPage({
  title,
  icon,
  message,
}: PlaceholderPageProps) {
  return (
    <div className="flex flex-col gap-gutter-lg p-page-margin lg:p-section">
      <h1 className="font-display text-display-lg-mobile text-dark-on-surface sm:text-display-lg">
        {title}
      </h1>
      <div className="flex min-h-[240px] flex-col items-center justify-center gap-gutter-sm rounded-lg border border-dashed border-dark-outline-variant bg-dark-surface-container-low p-gutter-lg text-center">
        <Icon name={icon} className="text-[40px] text-dark-outline" />
        <p className="font-body text-body-lg text-dark-on-surface-variant">
          {message}
        </p>
      </div>
    </div>
  )
}
