import { CourtThumbnail } from '../../exercises/components/CourtThumbnail'
import { thumbnailAlt } from '../../exercises/thumbnailAlt'

/** Miniatura chica de un ejercicio (la guardada o la cancha vacía del deporte), para las listas de sesiones. */
export function ExerciseThumbnail({
  exercise,
  className = 'h-12 w-16 sm:h-14 sm:w-20',
}) {
  return (
    <span
      className={`block shrink-0 rounded-md border border-dark-outline-variant bg-dark-surface-container-lowest p-1 ${className}`}
    >
      {exercise.thumbnail ? (
        <img
          src={exercise.thumbnail}
          alt={thumbnailAlt(exercise)}
          draggable={false}
          className="h-full w-full object-contain"
        />
      ) : (
        <CourtThumbnail
          sport={exercise.sport}
          label={thumbnailAlt(exercise)}
          className="h-full w-full"
        />
      )}
    </span>
  )
}
