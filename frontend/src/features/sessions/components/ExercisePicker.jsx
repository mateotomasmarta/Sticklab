import { useEffect, useState } from 'react'
import { BottomSheet } from '../../../components/BottomSheet'
import { Dialog } from '../../../components/Dialog'
import { EmptyState } from '../../../components/EmptyState'
import { FilterChip } from '../../../components/FilterChip'
import { Icon } from '../../../components/Icon'
import { PrimaryButton } from '../../../components/PrimaryButton'
import { SearchField } from '../../../components/SearchField'
import { SecondaryButton } from '../../../components/SecondaryButton'
import { useExercises } from '../../exercises/api'
import { SPORTS } from '../../exercises/labels'
import { exerciseDetails } from '../format'
import { ExerciseThumbnail } from './ExerciseThumbnail'

const SEARCH_DELAY_MS = 300

/**
 * Elegir ejercicios de la biblioteca para sumar a la sesión: buscador, filtro de deporte (arranca en el de la
 * sesión, si tiene) y una lista donde se tocan varios. "Agregar" los suma al final, en el orden en que se tocaron.
 * En PC es una ventana centrada; en celular, un panel desde abajo (`compact`).
 */
export function ExercisePicker({
  open,
  sport,
  compact = false,
  onAdd,
  onClose,
}) {
  const Container = compact ? BottomSheet : Dialog

  return (
    <Container
      open={open}
      onClose={onClose}
      title="Agregar ejercicios"
      className="max-w-2xl"
    >
      {/* Se vuelve a montar al abrir: arranca sin nada elegido. */}
      {open && (
        <PickerContent
          sport={sport}
          compact={compact}
          onAdd={onAdd}
          onClose={onClose}
        />
      )}
    </Container>
  )
}

// Barra de botones pegada abajo mientras se desliza la lista: ocupa todo el ancho del panel, con su fondo.
const footerClasses = {
  dialog:
    '-bottom-gutter-lg -mx-gutter-lg -mb-gutter-lg bg-dark-surface-container px-gutter-lg py-gutter-md',
  sheet:
    '-bottom-[calc(var(--spacing-gutter-md)+env(safe-area-inset-bottom))] -mx-gutter-md -mb-[calc(var(--spacing-gutter-md)+env(safe-area-inset-bottom))] bg-dark-surface-container-low px-gutter-md pt-gutter-md pb-[calc(var(--spacing-gutter-md)+env(safe-area-inset-bottom))]',
}

function PickerContent({ sport: sessionSport, compact, onAdd, onClose }) {
  const [searchText, setSearchText] = useState('')
  const [q, setQ] = useState('')
  const [sport, setSport] = useState(sessionSport ?? '')
  // Ejercicios elegidos, en el orden en que se tocaron.
  const [chosen, setChosen] = useState([])

  useEffect(() => {
    const timer = setTimeout(() => setQ(searchText.trim()), SEARCH_DELAY_MS)
    return () => clearTimeout(timer)
  }, [searchText])

  const exercises = useExercises({ q, sport })
  const list = exercises.data ?? []

  function toggle(exercise) {
    setChosen((current) =>
      current.some((item) => item.id === exercise.id)
        ? current.filter((item) => item.id !== exercise.id)
        : [...current, exercise],
    )
  }

  return (
    <div className="flex flex-col gap-gutter-md">
      <div className="flex flex-col gap-gutter-sm">
        <SearchField
          label="Buscar ejercicio por nombre"
          placeholder="Buscar por nombre..."
          value={searchText}
          onChange={(event) => setSearchText(event.target.value)}
        />
        <div
          role="group"
          aria-label="Filtrar por deporte"
          className="flex flex-wrap items-center gap-2"
        >
          {[['', 'Todos'], ...Object.entries(SPORTS)].map(([value, label]) => (
            <FilterChip
              key={value}
              selected={sport === value}
              onClick={() => setSport(value)}
            >
              {label}
            </FilterChip>
          ))}
        </div>
      </div>

      <PickerResults
        exercises={exercises}
        list={list}
        filtered={Boolean(q || sport)}
        chosen={chosen}
        onToggle={toggle}
      />

      <div
        className={`sticky flex flex-col-reverse gap-gutter-sm border-t border-dark-outline-variant sm:flex-row sm:items-center sm:justify-end ${footerClasses[compact ? 'sheet' : 'dialog']}`}
      >
        <SecondaryButton onClick={onClose}>Cancelar</SecondaryButton>
        <PrimaryButton
          icon="playlist_add"
          disabled={chosen.length === 0}
          onClick={() => onAdd(chosen)}
        >
          {chosen.length > 0 ? `Agregar (${chosen.length})` : 'Agregar'}
        </PrimaryButton>
      </div>
    </div>
  )
}

function PickerResults({ exercises, list, filtered, chosen, onToggle }) {
  if (exercises.isPending)
    return (
      <ul aria-busy="true" className="flex flex-col gap-gutter-sm">
        {Array.from({ length: 4 }, (_, index) => (
          <li
            key={index}
            className="h-[74px] animate-pulse rounded-lg bg-dark-surface-container-high"
          />
        ))}
      </ul>
    )

  if (exercises.isError && list.length === 0)
    return (
      <EmptyState
        icon="cloud_off"
        title="No pudimos cargar los ejercicios"
        message={exercises.error.message}
      >
        <SecondaryButton icon="refresh" onClick={() => exercises.refetch()}>
          Reintentar
        </SecondaryButton>
      </EmptyState>
    )

  if (list.length === 0)
    return filtered ? (
      <EmptyState
        icon="search_off"
        title="No hay ejercicios con esos filtros"
        message="Probá con otra búsqueda o con otro deporte."
      />
    ) : (
      <EmptyState
        icon="folder_open"
        title="Todavía no tenés ejercicios"
        message="Creá ejercicios en la biblioteca para sumarlos a tus sesiones."
      />
    )

  return (
    <ul
      aria-label="Ejercicios de la biblioteca"
      className={`flex flex-col gap-gutter-sm transition-opacity duration-state-change ${exercises.isPlaceholderData ? 'opacity-60' : ''}`}
    >
      {list.map((exercise) => {
        const position = chosen.findIndex((item) => item.id === exercise.id)
        const selected = position >= 0
        return (
          <li key={exercise.id}>
            <button
              type="button"
              aria-pressed={selected}
              onClick={() => onToggle(exercise)}
              className={`flex w-full items-center gap-3 rounded-lg p-2.5 text-left transition-colors duration-state-change focus-visible:outline-2 focus-visible:outline-dark-primary ${
                selected
                  ? 'border-2 border-verde-cesped bg-dark-surface-container-high'
                  : 'border border-dark-outline-variant bg-dark-surface-container-low hover:border-dark-outline'
              }`}
            >
              <ExerciseThumbnail exercise={exercise} />
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="font-title text-title-md break-words text-dark-on-surface">
                  {exercise.title}
                </span>
                <span className="font-body text-body-md text-dark-on-surface-variant">
                  {exerciseDetails(exercise)}
                </span>
              </span>
              {exercise.durationMinutes && (
                <span className="hidden font-mono text-mono-sm text-dark-on-surface-variant tabular-nums sm:inline">
                  {exercise.durationMinutes} min
                </span>
              )}
              <span
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full font-mono text-mono-sm ${
                  selected
                    ? 'bg-verde-cesped text-on-verde-cesped'
                    : 'border border-dark-outline text-transparent'
                }`}
                aria-hidden="true"
              >
                {selected ? (
                  position + 1
                ) : (
                  <Icon name="check" className="text-[16px]" />
                )}
              </span>
            </button>
          </li>
        )
      })}
    </ul>
  )
}
