import { useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router'
import { AccentButton } from '../../../components/AccentButton'
import { ConfirmDialog } from '../../../components/ConfirmDialog'
import { EmptyState } from '../../../components/EmptyState'
import { controlClasses } from '../../../components/fieldStyles'
import { GhostIconButton } from '../../../components/GhostIconButton'
import { LogoMark } from '../../../components/Logo'
import { Menu, MenuDivider, MenuItem } from '../../../components/Menu'
import { SearchField } from '../../../components/SearchField'
import { SecondaryButton } from '../../../components/SecondaryButton'
import { SelectOptions } from '../../../components/SelectField'
import { Tag } from '../../../components/Tag'
import { toast } from '../../../lib/toast'
import { useMediaQuery } from '../../../lib/useMediaQuery'
import { CATEGORIES, SPORTS, toOptions } from '../../exercises/labels'
import {
  exerciseItem,
  sessionDetailKey,
  textItem,
  useCreateSession,
  useDeleteSession,
  useDuplicateSession,
  useSession,
  useSessions,
  useUpdateSession,
} from '../api'
import { ExercisePicker } from '../components/ExercisePicker'
import { SessionFormDialog } from '../components/SessionFormDialog'
import { SessionItemList } from '../components/SessionItemList'
import { SessionList } from '../components/SessionList'
import { SessionPdfDialog } from '../components/SessionPdfDialog'
import { SessionTextDialog } from '../components/SessionTextDialog'
import { sessionDetails } from '../format'

// Igual que el backend (TrainingSessionRequest y TrainingSessionItem).
const MAX_ITEMS = 60
const TEXT_MAX_LENGTH = 1000
const NOTE_MAX_LENGTH = 300
// Los filtros viven en la URL: /sesiones?q=martes&deporte=ROLLER&categoria=U16 (y la elegida en ?sesion=).
const SEARCH_DELAY_MS = 300

/**
 * Sesiones de entrenamiento (Stitch: sesiones_de_entrenamiento y sesiones_de_entrenamiento_celular).
 * Lista de sesiones y, al lado (debajo en celular y tablet), la elegida con sus ejercicios en orden.
 * La sesión elegida va en la URL (?sesion=id; sin ella, la primera). Cada cambio se guarda al instante.
 */
export function SessionsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const location = useLocation()
  const navigate = useNavigate()
  const compact = !useMediaQuery('(min-width: 1024px)')

  const filters = {
    q: searchParams.get('q') ?? '',
    sport: searchParams.get('deporte') ?? '',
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

  function setFilter(name, value) {
    setSearchParams((params) => withParam(params, name, value), {
      replace: true,
    })
  }

  function clearFilters() {
    setSearchText('')
    setSearchParams(
      (params) =>
        ['q', 'deporte', 'categoria'].reduce(
          (next, name) => withParam(next, name, ''),
          params,
        ),
      { replace: true },
    )
  }

  const sessions = useSessions(filters)
  const list = sessions.data ?? []
  const requestedId = searchParams.get('sesion')
  const selectedId = list.some((session) => session.id === requestedId)
    ? requestedId
    : list[0]?.id

  const create = useCreateSession()
  const [creating, setCreating] = useState(false)

  function select(id) {
    setSearchParams(
      (params) => {
        const next = withParam(params, 'sesion', id)
        next.delete('agregar')
        return next
      },
      { replace: true },
    )
  }

  function handleCreate(fields) {
    create.mutate(
      { ...fields, items: [] },
      {
        onSuccess: (session) => {
          setCreating(false)
          select(session.id)
          toast.success(`Se creó "${session.title}".`)
        },
        onError: (error) => toast.error(error.message),
      },
    )
  }

  // Elegir ejercicios: con ?agregar=1 (entra al historial: "atrás" lo cierra).
  const pickerOpen = searchParams.get('agregar') === '1'

  function openPicker() {
    setSearchParams(
      (params) => {
        const next = withParam(params, 'sesion', selectedId)
        next.set('agregar', '1')
        return next
      },
      { state: { pickerPushed: true } },
    )
  }

  function closePicker() {
    if (location.state?.pickerPushed) navigate(-1)
    else select(selectedId)
  }

  return (
    <div className="flex flex-1 flex-col">
      <header className="flex items-center justify-between gap-gutter-md border-b border-dark-outline-variant px-4 pt-5 pb-4 sm:px-gutter-lg sm:pt-gutter-lg sm:pb-gutter-md">
        <div className="flex items-center gap-2.5">
          {/* En celular no hay barra lateral: el logo va acá. */}
          <span className="lg:hidden">
            <LogoMark size="sm" />
          </span>
          <div>
            <h1 className="font-display text-display-lg-mobile text-dark-on-surface sm:text-headline-lg">
              <span className="sm:hidden">Sesiones</span>
              <span className="hidden sm:inline">
                Sesiones de entrenamiento
              </span>
            </h1>
            <p className="font-body text-body-md text-dark-on-surface-variant">
              <span className="sm:hidden">
                Planificación y orden de práctica
              </span>
              <span className="hidden sm:inline">
                Organizá el orden de tus ejercicios y controlá los tiempos de
                práctica
              </span>
            </p>
          </div>
        </div>
        {/* Envuelto: la clase "hidden" en el botón pierde contra su "inline-flex". */}
        <div className="shrink-0 sm:hidden">
          <AccentButton icon="add" size="sm" onClick={() => setCreating(true)}>
            Nueva
          </AccentButton>
        </div>
        <div className="hidden shrink-0 sm:block">
          <AccentButton icon="add" onClick={() => setCreating(true)}>
            Nueva sesión
          </AccentButton>
        </div>
      </header>

      <div className="flex flex-1 flex-col p-4 sm:p-gutter-lg">
        {sessions.isPending ? (
          <LoadingState />
        ) : sessions.isError && list.length === 0 ? (
          <EmptyState
            icon="cloud_off"
            title="No pudimos cargar las sesiones"
            message={sessions.error.message}
          >
            <SecondaryButton icon="refresh" onClick={() => sessions.refetch()}>
              Reintentar
            </SecondaryButton>
          </EmptyState>
        ) : list.length === 0 && !hasFilters ? (
          <EmptyState
            icon="calendar_today"
            title="Todavía no tenés sesiones"
            message="Armá una sesión con los ejercicios de tu biblioteca, en el orden en que los vas a hacer."
          >
            <AccentButton icon="add" onClick={() => setCreating(true)}>
              Nueva sesión
            </AccentButton>
          </EmptyState>
        ) : (
          <div className="flex flex-col gap-4 sm:gap-gutter-lg">
            <SessionFilters
              searchText={searchText}
              filters={filters}
              onSearch={setSearchText}
              onFilter={setFilter}
            />
            {list.length === 0 ? (
              <EmptyState
                icon="search_off"
                title="No encontramos sesiones"
                message="Probá con otro nombre o sacá algún filtro."
              >
                <SecondaryButton icon="filter_alt_off" onClick={clearFilters}>
                  Limpiar filtros
                </SecondaryButton>
              </EmptyState>
            ) : (
              <div
                className={`grid grid-cols-1 items-start gap-5 transition-opacity duration-state-change sm:gap-gutter-lg xl:grid-cols-12 ${sessions.isPlaceholderData ? 'opacity-60' : ''}`}
              >
                <SessionList
                  sessions={list}
                  selectedId={selectedId}
                  onSelect={select}
                />
                <SessionDetail
                  key={selectedId}
                  id={selectedId}
                  compact={compact}
                  pickerOpen={pickerOpen}
                  onOpenPicker={openPicker}
                  onClosePicker={closePicker}
                  onDeleted={() => select(null)}
                  onDuplicated={select}
                />
              </div>
            )}
          </div>
        )}
      </div>

      <SessionFormDialog
        open={creating}
        compact={compact}
        loading={create.isPending}
        onSubmit={handleCreate}
        onClose={() => setCreating(false)}
      />
    </div>
  )
}

/**
 * La sesión elegida: título, minutos totales, datos, menú (Editar datos, Eliminar), "Agregar ejercicio de la
 * biblioteca" y la lista ordenable.
 */
function SessionDetail({
  id,
  compact,
  pickerOpen,
  onOpenPicker,
  onClosePicker,
  onDeleted,
  onDuplicated,
}) {
  const queryClient = useQueryClient()
  const sessionQuery = useSession(id)
  const update = useUpdateSession()
  const remove = useDeleteSession()
  const duplicate = useDuplicateSession()
  const [editing, setEditing] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [exporting, setExporting] = useState(false)
  // Texto que se está escribiendo: { kind: 'new' | 'text' | 'note', index }.
  const [writing, setWriting] = useState(null)

  const session = sessionQuery.data

  if (sessionQuery.isPending) return <DetailSkeleton />
  if (!session)
    return (
      <div className="xl:col-span-8">
        <EmptyState
          icon="cloud_off"
          title="No pudimos cargar la sesión"
          message={sessionQuery.error?.message ?? ''}
        >
          <SecondaryButton
            icon="refresh"
            onClick={() => sessionQuery.refetch()}
          >
            Reintentar
          </SecondaryButton>
        </EmptyState>
      </div>
    )

  /** Guarda la sesión cambiada (al instante en pantalla; si el servidor falla, vuelve atrás y avisa). */
  function save(next) {
    update.mutateAsync(next).catch((error) => toast.error(error.message))
  }

  /** La sesión como está ahora en la caché (puede haber cambiado desde que se dibujó). */
  function current() {
    return queryClient.getQueryData(sessionDetailKey(id)) ?? session
  }

  function handleRemove(index) {
    const removed = session.items[index]
    save({ ...session, items: session.items.toSpliced(index, 1) })
    toast.success(
      removed.type === 'TEXT'
        ? 'Se quitó el texto.'
        : `Se quitó "${removed.exercise.title}".`,
      {
        action: {
          label: 'Deshacer',
          onClick: () => {
            const latest = current()
            const at = Math.min(index, latest.items.length)
            save({ ...latest, items: latest.items.toSpliced(at, 0, removed) })
          },
        },
      },
    )
  }

  /** Si entran `count` ítems más (ejercicios y textos); si no, avisa. */
  function fits(latest, count) {
    if (latest.items.length + count <= MAX_ITEMS) return true
    toast.error(
      `Una sesión puede tener hasta ${MAX_ITEMS} ejercicios y textos en total.`,
    )
    return false
  }

  function handleAdd(chosen) {
    const latest = current()
    if (!fits(latest, chosen.length)) return
    save({ ...latest, items: [...latest.items, ...chosen.map(exerciseItem)] })
    onClosePicker()
    toast.success(
      chosen.length === 1
        ? `Se agregó "${chosen[0].title}".`
        : `Se agregaron ${chosen.length} ejercicios.`,
    )
  }

  function startNewText() {
    if (fits(current(), 1)) setWriting({ kind: 'new' })
  }

  function handleWritten(text) {
    const latest = current()
    const { kind, index } = writing
    setWriting(null)
    if (kind === 'new') {
      save({ ...latest, items: [...latest.items, textItem(text)] })
      return
    }
    const item = latest.items[index]
    if (!item) return
    const changed =
      kind === 'note' ? { ...item, note: text || null } : { ...item, text }
    save({ ...latest, items: latest.items.with(index, changed) })
  }

  function handleDuplicate() {
    duplicate.mutate(id, {
      onSuccess: (copy) => {
        toast.success(`Se creó "${copy.title}".`)
        onDuplicated(copy.id)
      },
      onError: (error) => toast.error(error.message),
    })
  }

  function handleEdit(fields) {
    save({ ...current(), ...fields })
    setEditing(false)
  }

  function handleConfirmDelete() {
    remove.mutate(id, {
      onSuccess: () => {
        toast.success('Sesión eliminada.')
        setConfirmDelete(false)
        onDeleted()
      },
      onError: (error) => {
        toast.error(error.message)
        setConfirmDelete(false)
      },
    })
  }

  const details = sessionDetails(session)
  const count = session.items.length
  const hint = count > 1 ? 'Arrastrá o usá las flechas para reordenar' : ''
  const menuItems = (
    <SessionMenuItems
      onEdit={() => setEditing(true)}
      onDuplicate={handleDuplicate}
      onDownload={() => setExporting(true)}
      onDelete={() => setConfirmDelete(true)}
    />
  )
  const playerState = {
    from: `/sesiones?sesion=${id}`,
    fromLabel: 'Volver a la sesión',
  }

  return (
    <section
      aria-label="Detalle de sesión"
      className="flex min-w-0 flex-col gap-gutter-md rounded-xl border border-dark-outline-variant bg-dark-surface-container p-4 sm:p-gutter-lg xl:col-span-8"
    >
      <header className="flex flex-col gap-gutter-md border-b border-dark-outline-variant pb-gutter-md 2xl:flex-row 2xl:items-start 2xl:justify-between">
        <div className="flex min-w-0 flex-1 items-start justify-between gap-2">
          <div className="flex min-w-0 flex-col gap-1">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
              <h2 className="font-headline text-headline-md break-words text-dark-on-surface">
                {session.title}
              </h2>
              <Tag mono className="tabular-nums">
                {session.totalMinutes} min total
              </Tag>
            </div>
            {(details || hint) && (
              <p className="font-body text-body-md text-dark-on-surface-variant">
                {details}
                {/* La ayuda para reordenar va solo desde sm (en celular se ven las flechas). */}
                {hint && (
                  <span className="hidden sm:inline">
                    {details && ' · '}
                    {hint}
                  </span>
                )}
              </p>
            )}
          </div>
          <Menu
            menuClassName="right-0 top-full mt-1 w-52"
            renderTrigger={({ toggle, triggerProps }) => (
              <GhostIconButton
                icon="more_vert"
                label={`Opciones de ${session.title}`}
                size="lg"
                className="sm:hidden"
                onClick={toggle}
                {...triggerProps}
              />
            )}
          >
            {menuItems}
          </Menu>
        </div>
        <div className="flex shrink-0 flex-col gap-2 sm:flex-row sm:items-center sm:gap-1">
          <AccentButton
            icon="playlist_add"
            className="w-full sm:w-auto"
            onClick={onOpenPicker}
          >
            Agregar ejercicio de la biblioteca
          </AccentButton>
          <SecondaryButton
            icon="notes"
            className="w-full sm:w-auto"
            onClick={startNewText}
          >
            Agregar texto
          </SecondaryButton>
          <div className="hidden sm:block">
            <Menu
              menuClassName="right-0 top-full mt-1 w-52"
              renderTrigger={({ toggle, triggerProps }) => (
                <GhostIconButton
                  icon="more_vert"
                  label={`Opciones de ${session.title}`}
                  size="lg"
                  onClick={toggle}
                  {...triggerProps}
                />
              )}
            >
              {menuItems}
            </Menu>
          </div>
        </div>
      </header>

      {count === 0 ? (
        <EmptyState
          icon="playlist_add"
          title="La sesión está vacía"
          message="Sumá ejercicios de tu biblioteca y textos (entrada en calor, hidratación, charla final) en el orden en que los vas a hacer."
        />
      ) : (
        <SessionItemList
          items={session.items}
          playerState={playerState}
          onChange={(items) => save({ ...session, items })}
          onRemove={handleRemove}
          onEditText={(index) => setWriting({ kind: 'text', index })}
          onEditNote={(index) => setWriting({ kind: 'note', index })}
        />
      )}

      <SessionTextDialog
        request={writingRequest(writing, session)}
        compact={compact}
        onSubmit={handleWritten}
        onClose={() => setWriting(null)}
      />
      <SessionPdfDialog
        session={exporting ? session : null}
        onClose={() => setExporting(false)}
      />

      <ExercisePicker
        open={pickerOpen}
        sport={session.sport}
        compact={compact}
        onAdd={handleAdd}
        onClose={onClosePicker}
      />
      <SessionFormDialog
        open={editing}
        session={session}
        compact={compact}
        onSubmit={handleEdit}
        onClose={() => setEditing(false)}
      />
      <ConfirmDialog
        open={confirmDelete}
        title="¿Eliminar la sesión?"
        confirmLabel="Eliminar"
        danger
        loading={remove.isPending}
        onConfirm={handleConfirmDelete}
        onCancel={() => setConfirmDelete(false)}
      >
        <p>
          Se va a eliminar{' '}
          <strong className="text-dark-on-surface">"{session.title}"</strong>{' '}
          para siempre. Los ejercicios siguen en tu biblioteca. No se puede
          deshacer.
        </p>
      </ConfirmDialog>
    </section>
  )
}

/** Qué muestra la ventana para escribir: un texto nuevo, cambiar un texto o la nota de un ejercicio. */
function writingRequest(writing, session) {
  if (!writing) return null
  if (writing.kind === 'note') {
    const item = session.items[writing.index]
    return {
      title: item?.note ? 'Cambiar la nota' : 'Agregar una nota',
      label: `Nota para "${item?.exercise?.title ?? ''}" en esta sesión`,
      placeholder: 'Ej.: Hacerlo con dos toques como máximo',
      value: item?.note ?? '',
      maxLength: NOTE_MAX_LENGTH,
      submitLabel: 'Guardar nota',
      optional: true,
    }
  }
  return {
    title: writing.kind === 'new' ? 'Agregar texto' : 'Cambiar el texto',
    label: 'Texto',
    placeholder: 'Ej.: Entrada en calor: trote y movilidad, 10 min',
    value:
      writing.kind === 'text' ? (session.items[writing.index]?.text ?? '') : '',
    maxLength: TEXT_MAX_LENGTH,
    submitLabel: writing.kind === 'new' ? 'Agregar' : 'Guardar',
  }
}

/** Buscador por nombre y filtros por deporte y categoría (como la biblioteca). */
function SessionFilters({ searchText, filters, onSearch, onFilter }) {
  return (
    <section
      aria-label="Buscador y filtros"
      className="grid grid-cols-2 items-center gap-2.5 sm:gap-gutter-md md:grid-cols-12"
    >
      <SearchField
        label="Buscar sesión por nombre"
        placeholder="Buscar por nombre..."
        value={searchText}
        onChange={(event) => onSearch(event.target.value)}
        className="col-span-2 md:col-span-6"
      />
      <FilterSelect
        label="Filtrar por deporte"
        allLabel="Deporte: Todos"
        options={toOptions(SPORTS)}
        value={filters.sport}
        onChange={(value) => onFilter('deporte', value)}
        className="md:col-span-3"
      />
      <FilterSelect
        label="Filtrar por categoría"
        allLabel="Categoría: Todas"
        options={toOptions(CATEGORIES)}
        value={filters.category}
        onChange={(value) => onFilter('categoria', value)}
        className="md:col-span-3"
      />
    </section>
  )
}

/** Desplegable de filtro sin etiqueta visible (la primera opción dice qué filtra: "Deporte: Todos"). */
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

function SessionMenuItems({ onEdit, onDuplicate, onDownload, onDelete }) {
  return (
    <>
      <MenuItem icon="edit" onClick={onEdit}>
        Editar datos
      </MenuItem>
      <MenuItem icon="content_copy" onClick={onDuplicate}>
        Duplicar sesión
      </MenuItem>
      <MenuItem icon="picture_as_pdf" onClick={onDownload}>
        Descargar PDF
      </MenuItem>
      <MenuDivider />
      <MenuItem icon="delete" danger onClick={onDelete}>
        Eliminar sesión
      </MenuItem>
    </>
  )
}

/** Mientras carga el listado: la fila de sesiones y el detalle en gris. */
function LoadingState() {
  return (
    <div
      aria-busy="true"
      aria-label="Cargando sesiones"
      className="grid grid-cols-1 items-start gap-5 sm:gap-gutter-lg xl:grid-cols-12"
    >
      <div className="flex gap-2.5 overflow-hidden xl:col-span-4 xl:flex-col xl:gap-gutter-sm">
        {Array.from({ length: 3 }, (_, index) => (
          <div
            key={index}
            className="h-16 w-44 shrink-0 animate-pulse rounded-lg bg-dark-surface-container xl:h-[84px] xl:w-full"
          />
        ))}
      </div>
      <DetailSkeleton />
    </div>
  )
}

function DetailSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="flex animate-pulse flex-col gap-gutter-md rounded-xl border border-dark-outline-variant bg-dark-surface-container p-4 sm:p-gutter-lg xl:col-span-8"
    >
      <div className="h-7 w-2/3 rounded-sm bg-dark-surface-container-high" />
      <div className="h-4 w-1/3 rounded-sm bg-dark-surface-container-high" />
      {Array.from({ length: 3 }, (_, index) => (
        <div
          key={index}
          className="h-20 rounded-lg bg-dark-surface-container-low"
        />
      ))}
    </div>
  )
}
