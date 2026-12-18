import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router'
import { AccentButton } from '../../../components/AccentButton'
import { ConfirmDialog } from '../../../components/ConfirmDialog'
import { controlClasses } from '../../../components/fieldStyles'
import { EmptyState } from '../../../components/EmptyState'
import { FilterChip } from '../../../components/FilterChip'
import { LogoMark } from '../../../components/Logo'
import { SearchField } from '../../../components/SearchField'
import { SecondaryButton } from '../../../components/SecondaryButton'
import { toast } from '../../../lib/toast'
import { ExportSheetDialog } from '../../export/ExportSheetDialog'
import { ExportVideoDialog } from '../../export/ExportVideoDialog'
import { useDeleteExercise, useDuplicateExercise, useExercises } from '../api'
import { ExerciseCard, ExerciseCardSkeleton } from '../components/ExerciseCard'
import { SelectOptions } from '../../../components/SelectField'
import { CATEGORIES, objectiveOptions, SPORTS, toOptions } from '../labels'

// Los filtros viven en la URL: /biblioteca?q=salida&deporte=FIELD&objetivo=PASSING&categoria=U16
const SEARCH_DELAY_MS = 300

/**
 * Biblioteca de ejercicios (Stitch: biblioteca_de_ejercicios y biblioteca_de_ejercicios_celular).
 * Búsqueda por título y filtros por deporte, objetivo y categoría, resueltos por el backend.
 */
export function LibraryPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const filters = {
    q: searchParams.get('q') ?? '',
    sport: searchParams.get('deporte') ?? '',
    objective: searchParams.get('objetivo') ?? '',
    category: searchParams.get('categoria') ?? '',
  }
  const hasFilters = Object.values(filters).some(Boolean)

  // El texto se escribe al instante en el campo y llega a la URL (y a la API) 300 ms después.
  const [searchText, setSearchText] = useState(filters.q)
  useEffect(() => {
    const timer = setTimeout(
      () =>
        setSearchParams((params) => withParam(params, 'q', searchText.trim()), {
          replace: true,
        }),
      SEARCH_DELAY_MS,
    )
    return () => clearTimeout(timer)
  }, [searchText, setSearchParams])

  const exercises = useExercises(filters)
  const duplicate = useDuplicateExercise()
  const remove = useDeleteExercise()
  const [toDelete, setToDelete] = useState(null)
  const [toExport, setToExport] = useState(null)
  // PDF o imagen: { exercise, format }.
  const [sheetRequest, setSheetRequest] = useState(null)

  function setParam(name, value) {
    setSearchParams((params) => withParam(params, name, value), {
      replace: true,
    })
  }

  function clearFilters() {
    setSearchText('')
    setSearchParams({}, { replace: true })
  }

  function handleDuplicate(exercise) {
    duplicate.mutate(exercise.id, {
      onSuccess: (copy) => toast.success(`Se creó "${copy.title}".`),
      onError: (error) => toast.error(error.message),
    })
  }

  function handleConfirmDelete() {
    remove.mutate(toDelete.id, {
      onSuccess: () => {
        toast.success('Ejercicio eliminado.')
        setToDelete(null)
      },
      onError: (error) => {
        toast.error(error.message)
        setToDelete(null)
      },
    })
  }

  const list = exercises.data ?? []

  return (
    <div className="flex flex-1 flex-col">
      <header className="flex flex-col gap-3 border-b border-dark-outline-variant px-4 pt-5 pb-4 sm:flex-row sm:items-center sm:justify-between sm:gap-gutter-md sm:px-gutter-lg sm:pt-gutter-lg sm:pb-gutter-md">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            {/* En celular no hay barra lateral: el logo va acá. */}
            <span className="lg:hidden">
              <LogoMark size="sm" />
            </span>
            <div>
              <h1 className="font-display text-display-lg-mobile text-dark-on-surface sm:text-headline-lg">
                <span className="sm:hidden">Biblioteca</span>
                <span className="hidden sm:inline">
                  Biblioteca de ejercicios
                </span>
              </h1>
              <p className="hidden font-body text-body-md text-dark-on-surface-variant sm:block">
                {summaryText(exercises, hasFilters)}
              </p>
            </div>
          </div>
          <div className="flex gap-2 sm:hidden">
            <SecondaryButton
              to="/ejercicios/nuevo?asistente=1"
              icon="auto_awesome"
              size="sm"
            >
              IA
            </SecondaryButton>
            <AccentButton to="/ejercicios/nuevo" icon="add" size="sm">
              Nuevo
            </AccentButton>
          </div>
        </div>
        <p className="font-body text-body-md text-dark-on-surface-variant sm:hidden">
          {summaryText(exercises, hasFilters)}
        </p>
        {/* Envuelto: la clase "hidden" en el botón pierde contra su "inline-flex". */}
        <div className="hidden shrink-0 gap-gutter-sm sm:flex">
          <SecondaryButton
            to="/ejercicios/nuevo?asistente=1"
            icon="auto_awesome"
          >
            Armar con IA
          </SecondaryButton>
          <AccentButton to="/ejercicios/nuevo" icon="add">
            Nuevo ejercicio
          </AccentButton>
        </div>
      </header>

      <div className="flex flex-1 flex-col gap-4 p-4 sm:gap-gutter-lg sm:p-gutter-lg">
        <section
          aria-label="Buscador y filtros"
          className="flex flex-col gap-3 sm:gap-gutter-md"
        >
          <div className="grid grid-cols-2 items-center gap-2.5 sm:gap-gutter-md md:grid-cols-12">
            <SearchField
              label="Buscar ejercicio por nombre"
              placeholder="Buscar por nombre..."
              value={searchText}
              onChange={(event) => setSearchText(event.target.value)}
              className="col-span-2 md:col-span-6"
            />
            <FilterSelect
              label="Filtrar por objetivo"
              allLabel="Objetivo: Todos"
              options={objectiveOptions}
              value={filters.objective}
              onChange={(value) => setParam('objetivo', value)}
              className="md:col-span-3"
            />
            <FilterSelect
              label="Filtrar por categoría"
              allLabel="Categoría: Todas"
              options={toOptions(CATEGORIES)}
              value={filters.category}
              onChange={(value) => setParam('categoria', value)}
              className="md:col-span-3"
            />
          </div>
          <div
            role="group"
            aria-label="Filtrar por deporte"
            className="flex flex-wrap items-center gap-2 sm:gap-gutter-sm"
          >
            {[['', 'Todos'], ...Object.entries(SPORTS)].map(
              ([value, label]) => (
                <FilterChip
                  key={value}
                  selected={filters.sport === value}
                  onClick={() => setParam('deporte', value)}
                >
                  {label}
                </FilterChip>
              ),
            )}
          </div>
        </section>

        <ExerciseResults
          exercises={exercises}
          list={list}
          hasFilters={hasFilters}
          onClearFilters={clearFilters}
          onDuplicate={handleDuplicate}
          onExportVideo={setToExport}
          onExportSheet={(exercise, format) =>
            setSheetRequest({ exercise, format })
          }
          onDelete={setToDelete}
        />
      </div>

      <ExportVideoDialog
        exercise={toExport}
        onClose={() => setToExport(null)}
      />
      <ExportSheetDialog
        request={sheetRequest}
        onClose={() => setSheetRequest(null)}
      />

      <ConfirmDialog
        open={toDelete !== null}
        title="¿Eliminar el ejercicio?"
        confirmLabel="Eliminar"
        danger
        loading={remove.isPending}
        onConfirm={handleConfirmDelete}
        onCancel={() => setToDelete(null)}
      >
        <p>
          Se va a eliminar{' '}
          <strong className="text-dark-on-surface">"{toDelete?.title}"</strong>{' '}
          para siempre y se va a quitar de las sesiones que lo usan. No se puede
          deshacer.
        </p>
      </ConfirmDialog>
    </div>
  )
}

/** Grilla de tarjetas, o el estado que corresponda: cargando, error, biblioteca vacía o sin resultados. */
function ExerciseResults({
  exercises,
  list,
  hasFilters,
  onClearFilters,
  onDuplicate,
  onExportVideo,
  onExportSheet,
  onDelete,
}) {
  if (exercises.isPending) {
    return (
      <Grid aria-busy="true" aria-label="Cargando ejercicios">
        {Array.from({ length: 6 }, (_, index) => (
          <ExerciseCardSkeleton key={index} />
        ))}
      </Grid>
    )
  }

  if (exercises.isError && list.length === 0) {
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
  }

  if (list.length === 0) {
    return hasFilters ? (
      <EmptyState
        icon="search_off"
        title="No hay ejercicios con esos filtros"
        message="Probá con otra búsqueda o sacá algún filtro."
      >
        <SecondaryButton icon="filter_alt_off" onClick={onClearFilters}>
          Limpiar filtros
        </SecondaryButton>
      </EmptyState>
    ) : (
      <EmptyState
        icon="folder_open"
        title="Todavía no tenés ejercicios"
        message="Creá el primero y armá la jugada en la pizarra."
      >
        <AccentButton to="/ejercicios/nuevo" icon="add">
          Nuevo ejercicio
        </AccentButton>
      </EmptyState>
    )
  }

  return (
    // Mientras llegan resultados nuevos se atenúa el listado anterior.
    <Grid
      aria-label="Ejercicios"
      aria-busy={exercises.isFetching || undefined}
      className={exercises.isPlaceholderData ? 'opacity-60' : ''}
    >
      {list.map((exercise) => (
        <ExerciseCard
          key={exercise.id}
          exercise={exercise}
          onDuplicate={onDuplicate}
          onExportVideo={onExportVideo}
          onExportSheet={onExportSheet}
          onDelete={onDelete}
        />
      ))}
    </Grid>
  )
}

function Grid({ className = '', ...props }) {
  return (
    <section
      className={`grid grid-cols-1 items-stretch gap-4 transition-opacity duration-state-change sm:gap-gutter-md md:grid-cols-2 xl:grid-cols-3 ${className}`}
      {...props}
    />
  )
}

/** Desplegable de filtro sin etiqueta visible (la primera opción dice qué filtra: "Objetivo: Todos"). */
function FilterSelect({
  label,
  allLabel,
  options,
  value,
  onChange,
  className = '',
}) {
  return (
    <select
      aria-label={label}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      className={`${controlClasses('md', false)} min-h-11 py-2 pr-10 pl-3 font-body text-body-md sm:min-h-12 sm:pl-4 ${className}`}
    >
      <option value="">{allLabel}</option>
      <SelectOptions options={options} />
    </select>
  )
}

/** Copia de los parámetros de la URL con `name` cambiado (o quitado si `value` está vacío). */
function withParam(params, name, value) {
  const next = new URLSearchParams(params)
  if (value) next.set(name, value)
  else next.delete(name)
  return next
}

/** "6 ejercicios guardados", "1 ejercicio encontrado"… */
function summaryText(exercises, hasFilters) {
  if (!exercises.data) return exercises.isError ? '' : 'Cargando…'
  const count = exercises.data.length
  const noun = count === 1 ? 'ejercicio' : 'ejercicios'
  const verb = hasFilters
    ? count === 1
      ? 'encontrado'
      : 'encontrados'
    : count === 1
      ? 'guardado'
      : 'guardados'
  return `${count} ${noun} ${verb}`
}
