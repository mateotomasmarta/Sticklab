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
 * apariciones es ("id#0", "id#1"…); los textos, cuál de los textos es ("texto#0"…).
 */
function rowKeys(items) {
  const seen = {}
  return items.map((item) => {
    const base = item.type === 'TEXT' ? 'texto' : item.exercise.id
    const count = seen[base] ?? 0
    seen[base] = count + 1
    return `${base}#${count}`
  })
}

/** Cómo se nombra una fila para los lectores de pantalla y los botones. */
function itemName(item) {
  if (item.type !== 'TEXT') return item.exercise.title
  const text = item.text.replace(/\s+/g, ' ')
  return `el texto "${text.length > 40 ? `${text.slice(0, 40)}…` : text}"`
}

/**
 * Ejercicios y textos de la sesión en orden (Stitch: lista ordenable). Se reordenan arrastrando la fila (con el
 * dedo, manteniendo apretado), con las flechas subir/bajar o con el teclado desde la manija (espacio y flechas).
 * Tocar el título o la miniatura de un ejercicio abre el reproductor (`playerState` vuelve a la sesión).
 * `onChange(listaNueva)` al reordenar; `onRemove(índice)` al quitar uno; `onEditText(índice)` para cambiar un
 * texto y `onEditNote(índice)` para la nota de un ejercicio.
 */
export function SessionItemList({
  items,
  playerState,
  onChange,
  onRemove,
  onEditText,
  onEditNote,
}) {
  const keys = rowKeys(items)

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
        'Para moverlo, apretá espacio, usá las flechas y apretá espacio de nuevo para soltarlo. Escape cancela.',
    },
    announcements: {
      onDragStart: ({ active }) =>
        `Moviendo el elemento ${position(active.id)}.`,
      onDragOver: ({ active, over }) =>
        over
          ? `El elemento ${position(active.id)} está en el lugar ${position(over.id)}.`
          : `El elemento ${position(active.id)} no está sobre la lista.`,
      onDragEnd: ({ over }) =>
        over
          ? `Movido al lugar ${position(over.id)}.`
          : 'Se canceló el movimiento.',
      onDragCancel: () => 'Se canceló el movimiento.',
    },
  }

  function move(from, to) {
    if (to < 0 || to >= items.length || from === to) return
    onChange(arrayMove(items, from, to))
  }

  function handleDragEnd({ active, over }) {
    if (!over) return
    move(keys.indexOf(active.id), keys.indexOf(over.id))
  }

  // Los ejercicios se numeran entre ellos (los textos no llevan número).
  const numbers = items.map(
    (_, index) =>
      items.slice(0, index + 1).filter((item) => item.type !== 'TEXT').length,
  )

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      accessibility={accessibility}
      onDragEnd={handleDragEnd}
    >
      <SortableContext items={keys} strategy={verticalListSortingStrategy}>
        <ol
          aria-label="Ejercicios y textos de la sesión"
          className="flex flex-col gap-gutter-sm"
        >
          {items.map((item, index) => {
            const common = {
              id: keys[index],
              item,
              index,
              last: index === items.length - 1,
              onMove: (to) => move(index, to),
              onRemove: () => onRemove(index),
            }
            if (item.type === 'TEXT')
              return (
                <TextRow
                  key={keys[index]}
                  {...common}
                  onEdit={() => onEditText(index)}
                />
              )
            return (
              <ExerciseRow
                key={keys[index]}
                {...common}
                number={numbers[index]}
                playerState={playerState}
                onEditNote={() => onEditNote(index)}
              />
            )
          })}
        </ol>
      </SortableContext>
    </DndContext>
  )
}

/** Fila arrastrable: el <li> con su manija para el teclado. */
function useRow(id) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id })
  // Con el mouse o el dedo se arrastra desde cualquier lugar de la fila; con el teclado, desde la manija.
  const { onKeyDown, ...pointerListeners } = listeners ?? {}
  return {
    rowProps: {
      ref: setNodeRef,
      style: { transform: CSS.Transform.toString(transform), transition },
      ...pointerListeners,
    },
    handleProps: { ref: setActivatorNodeRef, onKeyDown, ...attributes },
    dragClasses: isDragging
      ? 'relative z-10 cursor-grabbing opacity-90 shadow-lg shadow-dark-shadow/40'
      : 'cursor-grab',
  }
}

function DragHandle({ handleProps, label }) {
  return (
    <button
      type="button"
      {...handleProps}
      aria-label={label}
      className="-mx-1 flex h-9 w-7 shrink-0 cursor-grab items-center justify-center rounded-md text-dark-outline focus-visible:outline-2 focus-visible:outline-dark-primary"
    >
      <Icon name="drag_indicator" className="text-[22px]" />
    </button>
  )
}

function ExerciseRow({
  id,
  item,
  index,
  number,
  last,
  playerState,
  onMove,
  onRemove,
  onEditNote,
}) {
  const { rowProps, handleProps, dragClasses } = useRow(id)
  const { exercise, note } = item
  const playerPath = `/ejercicios/${exercise.id}/ver`

  return (
    <li
      {...rowProps}
      className={`flex touch-manipulation flex-col gap-2.5 rounded-lg border border-dark-outline-variant bg-dark-surface-container-low p-3 select-none sm:flex-row sm:items-center sm:gap-3 ${dragClasses}`}
    >
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <DragHandle
          handleProps={handleProps}
          label={`Mover ${exercise.title}`}
        />
        <Link
          to={playerPath}
          state={playerState}
          draggable={false}
          tabIndex={-1}
        >
          <ExerciseThumbnail exercise={exercise} />
        </Link>
        <div className="min-w-0 flex-1">
          <h3 className="font-title text-title-md break-words text-dark-on-surface">
            <span className="mr-1.5 font-mono text-mono-sm text-dark-on-surface-variant tabular-nums">
              {number}.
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
          {note && (
            <p className="mt-1 flex items-start gap-1.5 font-body text-body-md break-words whitespace-pre-line text-dark-on-surface">
              <Icon
                name="sticky_note_2"
                className="mt-0.5 shrink-0 text-[18px] text-naranja-accion"
              />
              <span>
                <span className="sr-only">Nota: </span>
                {note}
              </span>
            </p>
          )}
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
          <GhostIconButton
            icon="edit_note"
            label={
              note
                ? `Cambiar la nota de ${exercise.title}`
                : `Agregar una nota a ${exercise.title}`
            }
            size="lg"
            className="sm:h-9 sm:w-9"
            onClick={onEditNote}
          />
          <MoveButtons item={item} index={index} last={last} onMove={onMove} />
          <RemoveButton item={item} onRemove={onRemove} />
        </div>
      </div>
    </li>
  )
}

/** Bloque de texto entre ejercicios (por ejemplo "Hidratación 5 min" o la charla final). */
function TextRow({ id, item, index, last, onMove, onRemove, onEdit }) {
  const { rowProps, handleProps, dragClasses } = useRow(id)
  const name = itemName(item)

  return (
    <li
      {...rowProps}
      className={`flex touch-manipulation flex-col gap-2.5 rounded-lg border border-l-4 border-dark-outline-variant border-l-naranja-accion bg-dark-surface-container-low p-3 select-none sm:flex-row sm:items-center sm:gap-3 ${dragClasses}`}
    >
      <div className="flex min-w-0 flex-1 items-start gap-3">
        <DragHandle handleProps={handleProps} label={`Mover ${name}`} />
        <Icon
          name="notes"
          className="mt-1.5 shrink-0 text-[20px] text-naranja-accion"
        />
        <p className="min-w-0 flex-1 py-1 font-body text-body-lg break-words whitespace-pre-line text-dark-on-surface">
          <span className="sr-only">Texto: </span>
          {item.text}
        </p>
      </div>
      <div className="flex shrink-0 items-center justify-end gap-1 border-t border-dark-outline-variant pt-2 sm:ml-auto sm:border-0 sm:pt-0">
        <GhostIconButton
          icon="edit"
          label={`Cambiar ${name}`}
          size="lg"
          className="sm:h-9 sm:w-9"
          onClick={onEdit}
        />
        <MoveButtons item={item} index={index} last={last} onMove={onMove} />
        <RemoveButton item={item} onRemove={onRemove} />
      </div>
    </li>
  )
}

function MoveButtons({ item, index, last, onMove }) {
  const name = itemName(item)
  return (
    <>
      <RowButton
        icon="keyboard_arrow_up"
        label={`Subir ${name}`}
        disabled={index === 0}
        onClick={() => onMove(index - 1)}
      />
      <RowButton
        icon="keyboard_arrow_down"
        label={`Bajar ${name}`}
        disabled={last}
        onClick={() => onMove(index + 1)}
      />
    </>
  )
}

function RemoveButton({ item, onRemove }) {
  return (
    <GhostIconButton
      icon="remove_circle_outline"
      label={`Quitar ${itemName(item)} de la sesión`}
      size="lg"
      className="hover:text-dark-error sm:h-9 sm:w-9"
      onClick={onRemove}
    />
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
