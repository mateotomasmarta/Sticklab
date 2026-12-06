import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router'
import { AccentButton } from '../../../components/AccentButton'
import { ConfirmDialog } from '../../../components/ConfirmDialog'
import { EmptyState } from '../../../components/EmptyState'
import { GhostIconButton } from '../../../components/GhostIconButton'
import { LogoMark } from '../../../components/Logo'
import { Menu, MenuItem } from '../../../components/Menu'
import { SecondaryButton } from '../../../components/SecondaryButton'
import { Tag } from '../../../components/Tag'
import { toast } from '../../../lib/toast'
import { useMediaQuery } from '../../../lib/useMediaQuery'
import {
  sessionDetailKey,
  useCreateSession,
  useDeleteSession,
  useSession,
  useSessions,
  useUpdateSession,
} from '../api'
import { ExercisePicker } from '../components/ExercisePicker'
import { SessionExerciseList } from '../components/SessionExerciseList'
import { SessionFormDialog } from '../components/SessionFormDialog'
import { SessionList } from '../components/SessionList'
import { sessionDetails } from '../format'

// Igual que el backend (TrainingSessionRequest).
const MAX_EXERCISES = 50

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

  const sessions = useSessions()
  const list = sessions.data ?? []
  const requestedId = searchParams.get('sesion')
  const selectedId = list.some((session) => session.id === requestedId)
    ? requestedId
    : list[0]?.id

  const create = useCreateSession()
  const [creating, setCreating] = useState(false)

  function select(id) {
    setSearchParams(id ? { sesion: id } : {}, { replace: true })
  }

  function handleCreate(fields) {
    create.mutate(
      { ...fields, exerciseIds: [] },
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
      { ...(selectedId && { sesion: selectedId }), agregar: '1' },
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

      <main className="flex flex-1 flex-col p-4 sm:p-gutter-lg">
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
        ) : list.length === 0 ? (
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
          <div className="grid grid-cols-1 items-start gap-5 sm:gap-gutter-lg xl:grid-cols-12">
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
            />
          </div>
        )}
      </main>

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
}) {
  const queryClient = useQueryClient()
  const sessionQuery = useSession(id)
  const update = useUpdateSession()
  const remove = useDeleteSession()
  const [editing, setEditing] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)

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
    const removed = session.exercises[index]
    save({ ...session, exercises: session.exercises.toSpliced(index, 1) })
    toast.success(`Se quitó "${removed.title}".`, {
      action: {
        label: 'Deshacer',
        onClick: () => {
          const latest = current()
          const at = Math.min(index, latest.exercises.length)
          save({
            ...latest,
            exercises: latest.exercises.toSpliced(at, 0, removed),
          })
        },
      },
    })
  }

  function handleAdd(chosen) {
    const latest = current()
    if (latest.exercises.length + chosen.length > MAX_EXERCISES) {
      toast.error(
        `Una sesión puede tener hasta ${MAX_EXERCISES} ejercicios. Elegí menos.`,
      )
      return
    }
    save({ ...latest, exercises: [...latest.exercises, ...chosen] })
    onClosePicker()
    toast.success(
      chosen.length === 1
        ? `Se agregó "${chosen[0].title}".`
        : `Se agregaron ${chosen.length} ejercicios.`,
    )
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
  const count = session.exercises.length
  const hint =
    count > 1 ? 'Arrastrá o usá las flechas para reordenar los ejercicios' : ''
  const playerState = {
    from: `/sesiones?sesion=${id}`,
    fromLabel: 'Volver a la sesión',
  }

  return (
    <section
      aria-label="Detalle de sesión"
      className="flex min-w-0 flex-col gap-gutter-md rounded-xl border border-dark-outline-variant bg-dark-surface-container p-4 sm:p-gutter-lg xl:col-span-8"
    >
      <header className="flex flex-col gap-gutter-md border-b border-dark-outline-variant pb-gutter-md sm:flex-row sm:items-start sm:justify-between">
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
            <SessionMenuItems
              onEdit={() => setEditing(true)}
              onDelete={() => setConfirmDelete(true)}
            />
          </Menu>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <AccentButton
            icon="playlist_add"
            className="w-full sm:w-auto"
            onClick={onOpenPicker}
          >
            Agregar ejercicio de la biblioteca
          </AccentButton>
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
              <SessionMenuItems
                onEdit={() => setEditing(true)}
                onDelete={() => setConfirmDelete(true)}
              />
            </Menu>
          </div>
        </div>
      </header>

      {count === 0 ? (
        <EmptyState
          icon="playlist_add"
          title="La sesión no tiene ejercicios"
          message="Sumá ejercicios de tu biblioteca y ordenalos como los vas a hacer."
        />
      ) : (
        <SessionExerciseList
          exercises={session.exercises}
          playerState={playerState}
          onChange={(exercises) => save({ ...session, exercises })}
          onRemove={handleRemove}
        />
      )}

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

function SessionMenuItems({ onEdit, onDelete }) {
  return (
    <>
      <MenuItem icon="edit" onClick={onEdit}>
        Editar datos
      </MenuItem>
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
