import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { Link } from 'react-router'
import { GhostIconButton } from '../../../components/GhostIconButton'
import { Icon } from '../../../components/Icon'
import { exerciseDetails } from '../format'
import { ExerciseThumbnail } from './ExerciseThumbnail'

/**
 * Clave estable de cada fila: un ejercicio puede repetirse en la sesión, así que va el id y cuál de sus
 * apariciones es ("id#0", "id#1"…).
 */
function rowKeys(exercises) {
  const seen = {}
  return exercises.map((exercise) => {
    const count = seen[exercise.id] ?? 0
    seen[exercise.id] = count + 1
    return `${exercise.id}#${count}`
  })
}

/**
 * Ejercicios de la sesión en orden (Stitch: lista ordenable). Se reordenan arrastrando la fila (con el dedo,
 * manteniendo apretado), con las flechas subir/bajar o con el teclado desde la manija (espacio y flechas).
 * Tocar el título o la miniatura abre el reproductor (`playerState` vuelve a la sesión).
 * `onChange(listaNueva)` al reordenar; `onRemove(índice)` al quitar uno.
 */
export function SessionExerciseList({
  exercises,
  playerState,
  onChange,
  onRemove,
}) {
  const keys = rowKeys(exercises)

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    // En pantallas táctiles hay que mantener apretado: así la página se sigue pudiendo deslizar.
    useSensor(TouchSensor, {
      activationConstraint: { delay: 250, tolerance: 8 },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
      keyboardCodes: {
        start: ['Space'],
        cancel: ['Escape'],
        end: ['Space', 'Enter'],
      },
    }),
  )

  const position = (key) => keys.indexOf(key) + 1
  const accessibility = {
    screenReaderInstructions: {
      draggable:
        'Para mover el ejercicio, apretá espacio, usá las flechas y apretá espacio de nuevo para soltarlo. Escape cancela.',
    },
    announcements: {
      onDragStart: ({ active }) =>
        `Moviendo el ejercicio ${position(active.id)}.`,
      onDragOver: ({ active, over }) =>
        over
          ? `El ejercicio ${position(active.id)} está en el lugar ${position(over.id)}.`
          : `El ejercicio ${position(active.id)} no está sobre la lista.`,
      onDragEnd: ({ over }) =>
        over
          ? `Ejercicio movido al lugar ${position(over.id)}.`
          : 'Se canceló el movimiento.',
      onDragCancel: () => 'Se canceló el movimiento.',
    },
  }

  function move(from, to) {
    if (to < 0 || to >= exercises.length || from === to) return
    onChange(arrayMove(exercises, from, to))
  }

  function handleDragEnd({ active, over }) {
    if (!over) return
    move(keys.indexOf(active.id), keys.indexOf(over.id))
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      accessibility={accessibility}
      onDragEnd={handleDragEnd}
    >
      <SortableContext items={keys} strategy={verticalListSortingStrategy}>
        <ol
          aria-label="Ejercicios de la sesión"
          className="flex flex-col gap-gutter-sm"
        >
          {exercises.map((exercise, index) => (
            <ExerciseRow
              key={keys[index]}
              id={keys[index]}
              exercise={exercise}
              index={index}
              last={index === exercises.length - 1}
              playerState={playerState}
              onMove={(to) => move(index, to)}
              onRemove={() => onRemove(index)}
            />
          ))}
        </ol>
      </SortableContext>
    </DndContext>
  )
}

function ExerciseRow({
  id,
  exercise,
  index,
  last,
  playerState,
  onMove,
  onRemove,
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id })
  const playerPath = `/ejercicios/${exercise.id}/ver`

  // Con el mouse o el dedo se arrastra desde cualquier lugar de la fila; con el teclado, desde la manija.
  const { onKeyDown, ...pointerListeners } = listeners ?? {}

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      {...pointerListeners}
      className={`flex touch-manipulation flex-col gap-2.5 rounded-lg border border-dark-outline-variant bg-dark-surface-container-low p-3 select-none sm:flex-row sm:items-center sm:gap-3 ${
        isDragging
          ? 'relative z-10 cursor-grabbing opacity-90 shadow-lg shadow-dark-shadow/40'
          : 'cursor-grab'
      }`}
    >
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <button
          type="button"
          ref={setActivatorNodeRef}
          onKeyDown={onKeyDown}
          {...attributes}
          aria-label={`Mover ${exercise.title}`}
          className="-mx-1 flex h-9 w-7 shrink-0 cursor-grab items-center justify-center rounded-md text-dark-outline focus-visible:outline-2 focus-visible:outline-dark-primary"
        >
          <Icon name="drag_indicator" className="text-[22px]" />
        </button>
        <Link
          to={playerPath}
          state={playerState}
          draggable={false}
          tabIndex={-1}
          aria-hidden="true"
        >
          <ExerciseThumbnail exercise={exercise} />
        </Link>
        <div className="min-w-0 flex-1">
          <h3 className="font-title text-title-md break-words text-dark-on-surface">
            <span className="mr-1.5 font-mono text-mono-sm text-dark-on-surface-variant tabular-nums">
              {index + 1}.
            </span>
            <Link
              to={playerPath}
              state={playerState}
              draggable={false}
              className="transition-colors hover:text-dark-primary"
            >
              {exercise.title}
            </Link>
          </h3>
          <p className="font-body text-body-md text-dark-on-surface-variant">
            {exerciseDetails(exercise)}
          </p>
        </div>
      </div>

      <div className="flex shrink-0 items-center justify-between gap-3 border-t border-dark-outline-variant pt-2 sm:ml-auto sm:border-0 sm:pt-0">
        <span className="font-mono text-mono-md text-dark-primary tabular-nums">
          {exercise.durationMinutes ? (
            `${exercise.durationMinutes} min`
          ) : (
            <span className="text-dark-on-surface-variant">— min</span>
          )}
        </span>
        <div className="flex items-center gap-1">
          <RowButton
            icon="keyboard_arrow_up"
            label={`Subir ${exercise.title}`}
            disabled={index === 0}
            onClick={() => onMove(index - 1)}
          />
          <RowButton
            icon="keyboard_arrow_down"
            label={`Bajar ${exercise.title}`}
            disabled={last}
            onClick={() => onMove(index + 1)}
          />
          <GhostIconButton
            icon="remove_circle_outline"
            label={`Quitar ${exercise.title} de la sesión`}
            size="lg"
            className="hover:text-dark-error sm:h-9 sm:w-9"
            onClick={onRemove}
          />
        </div>
      </div>
    </li>
  )
}

/** Subir y bajar, como en Stitch: cuadrado gris de 40 px en celular y 36 px desde sm. */
function RowButton({ icon, label, disabled, onClick }) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="flex h-10 w-10 items-center justify-center rounded-md bg-dark-surface-container-high text-dark-on-surface-variant hover:text-dark-on-surface disabled:cursor-not-allowed disabled:opacity-40 sm:h-9 sm:w-9"
    >
      <Icon name={icon} className="text-[20px] sm:text-[18px]" />
    </button>
  )
}
