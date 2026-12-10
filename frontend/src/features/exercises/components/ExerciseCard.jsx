import { Link } from 'react-router'
import { Card } from '../../../components/Card'
import { GhostIconButton } from '../../../components/GhostIconButton'
import { Menu, MenuItem } from '../../../components/Menu'
import { Tag } from '../../../components/Tag'
import { CATEGORIES, OBJECTIVES, SPORTS } from '../labels'
import { thumbnailAlt } from '../thumbnailAlt'
import { CourtThumbnail } from './CourtThumbnail'

/**
 * Tarjeta de un ejercicio en la biblioteca (Stitch: card-action).
 * Tocar el título o la miniatura abre el editor. El menú de tres puntos tiene Ver (reproductor), Editar, Duplicar,
 * Exportar video, Exportar PDF, Exportar imagen y Eliminar.
 */
export function ExerciseCard({
  exercise,
  onDuplicate,
  onExportVideo,
  onExportSheet,
  onDelete,
}) {
  const editorPath = `/ejercicios/${exercise.id}`
  const subtitle = [SPORTS[exercise.sport], CATEGORIES[exercise.category]]
    .filter(Boolean)
    .join(' · ')
  const hasFooter = exercise.objective || exercise.durationMinutes

  return (
    <Card as="article" className="flex h-full flex-col gap-3">
      <header className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 flex-col gap-0.5">
          <Link
            to={editorPath}
            className="font-title text-title-md break-words text-dark-on-surface transition-colors hover:text-dark-primary"
          >
            {exercise.title}
          </Link>
          <p className="font-body text-body-md text-dark-on-surface-variant">
            {subtitle}
          </p>
        </div>
        <Menu
          menuClassName="right-0 top-full mt-1 w-64"
          renderTrigger={({ toggle, triggerProps }) => (
            <GhostIconButton
              icon="more_vert"
              label={`Opciones de ${exercise.title}`}
              // Más grande en celular, como en Stitch.
              size="lg"
              className="sm:h-10 sm:w-10"
              onClick={toggle}
              {...triggerProps}
            />
          )}
        >
          <MenuItem icon="play_circle" to={`${editorPath}/ver`}>
            Ver
          </MenuItem>
          <MenuItem icon="edit" to={editorPath}>
            Editar
          </MenuItem>
          <MenuItem icon="content_copy" onClick={() => onDuplicate(exercise)}>
            Duplicar
          </MenuItem>
          <MenuItem icon="movie" onClick={() => onExportVideo(exercise)}>
            Exportar video
          </MenuItem>
          <MenuItem
            icon="picture_as_pdf"
            onClick={() => onExportSheet(exercise, 'pdf')}
          >
            Exportar PDF
          </MenuItem>
          <MenuItem icon="image" onClick={() => onExportSheet(exercise, 'png')}>
            Exportar imagen
          </MenuItem>
          <MenuItem icon="delete" danger onClick={() => onDelete(exercise)}>
            Eliminar
          </MenuItem>
        </Menu>
      </header>

      {/* Sale del orden del Tab (el título ya es el link), pero los lectores leen el dibujo. */}
      <Link
        to={editorPath}
        tabIndex={-1}
        className="block rounded-md border border-dark-outline-variant bg-dark-surface-container-lowest p-2"
      >
        {exercise.thumbnail ? (
          <img
            src={exercise.thumbnail}
            alt={thumbnailAlt(exercise)}
            className="h-36 w-full object-contain"
          />
        ) : (
          <CourtThumbnail
            sport={exercise.sport}
            label={thumbnailAlt(exercise)}
          />
        )}
      </Link>

      {hasFooter && (
        <footer className="mt-auto flex items-center justify-between gap-2 pt-1">
          {exercise.objective ? (
            <Tag>{OBJECTIVES[exercise.objective]}</Tag>
          ) : (
            <span />
          )}
          {exercise.durationMinutes && (
            <span className="font-mono text-mono-sm text-dark-on-surface-variant tabular-nums">
              {exercise.durationMinutes} min
            </span>
          )}
        </footer>
      )}
    </Card>
  )
}

/** Tarjeta gris que titila mientras carga el listado. */
export function ExerciseCardSkeleton() {
  return (
    <Card className="flex animate-pulse flex-col gap-3" aria-hidden="true">
      <div className="flex flex-col gap-2">
        <div className="h-5 w-3/4 rounded-sm bg-dark-surface-container-high" />
        <div className="h-4 w-1/3 rounded-sm bg-dark-surface-container-high" />
      </div>
      <div className="h-[162px] rounded-md bg-dark-surface-container-lowest" />
      <div className="flex justify-between">
        <div className="h-6 w-16 rounded-full bg-dark-surface-container-high" />
        <div className="h-4 w-12 rounded-sm bg-dark-surface-container-high" />
      </div>
    </Card>
  )
}
