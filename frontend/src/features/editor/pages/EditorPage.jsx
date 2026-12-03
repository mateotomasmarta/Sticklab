import { useEffect, useRef, useState } from 'react'
import {
  useBlocker,
  useLocation,
  useNavigate,
  useParams,
  useSearchParams,
} from 'react-router'
import { BottomSheet } from '../../../components/BottomSheet'
import { ConfirmDialog } from '../../../components/ConfirmDialog'
import { GhostIconButton } from '../../../components/GhostIconButton'
import { Icon } from '../../../components/Icon'
import { IconButton } from '../../../components/IconButton'
import { PrimaryButton } from '../../../components/PrimaryButton'
import { SecondaryButton } from '../../../components/SecondaryButton'
import { SegmentedControl } from '../../../components/SegmentedControl'
import { toast } from '../../../lib/toast'
import { useMediaQuery } from '../../../lib/useMediaQuery'
import { useExercise, useSaveExercise } from '../../exercises/api'
import { CourtThumbnail } from '../../exercises/components/CourtThumbnail'
import { ExerciseSheetFields } from '../../exercises/components/ExerciseSheetFields'
import { SPORTS, toOptions } from '../../exercises/labels'
import {
  emptySheet,
  sameSheet,
  sheetFromExercise,
  sheetToRequest,
  validateSheet,
} from '../../exercises/sheet'

const sportOptions = toOptions(SPORTS)

/**
 * Editor de un ejercicio: `/ejercicios/nuevo` o `/ejercicios/:id`.
 * Por ahora (tarea 2.5) solo edita la ficha; la pizarra se arma en la Fase 3.
 * Ocupa toda la pantalla, sin la navegación general (como en el diseño de Stitch).
 */
export function EditorPage() {
  const { id } = useParams()
  const exercise = useExercise(id)

  if (!id) return <ExerciseEditor key="nuevo" exercise={null} />

  if (exercise.isPending) {
    return (
      <EditorMessage icon="progress_activity" spin>
        Cargando el ejercicio…
      </EditorMessage>
    )
  }

  if (exercise.isError) {
    return (
      <EditorMessage
        icon={exercise.error.status === 404 ? 'search_off' : 'error'}
      >
        {exercise.error.status === 404
          ? 'No encontramos este ejercicio. Puede que lo hayas eliminado.'
          : exercise.error.message}
      </EditorMessage>
    )
  }

  // Un editor nuevo por ejercicio: al cambiar de id arranca con su ficha.
  return <ExerciseEditor key={id} exercise={exercise.data} />
}

/** El editor en sí. `exercise` es el ejercicio guardado, o `null` si es nuevo. */
function ExerciseEditor({ exercise }) {
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams, setSearchParams] = useSearchParams()
  const isDesktop = useMediaQuery('(min-width: 1024px)')

  const [saved, setSaved] = useState(() =>
    exercise ? sheetFromExercise(exercise) : emptySheet(),
  )
  const [draft, setDraft] = useState(saved)
  const [errors, setErrors] = useState({})
  const dirty = !sameSheet(draft, saved)
  const save = useSaveExercise()

  // "Guardado" en el botón durante un momento, como en Stitch.
  // Al crear, el editor se vuelve a montar en /ejercicios/:id y lo avisa con `justSaved`.
  const [justSaved, setJustSaved] = useState(Boolean(location.state?.justSaved))
  useEffect(() => {
    if (!justSaved) return
    const timer = setTimeout(() => setJustSaved(false), 1500)
    return () => clearTimeout(timer)
  }, [justSaved])

  // Ficha: panel lateral en PC; en celular y tablet, panel que sube desde abajo.
  // El de abajo se abre con ?ficha=1 (entra al historial: "atrás" lo cierra).
  const [panelOpen, setPanelOpen] = useState(true)
  const sheetOpen = searchParams.get('ficha') === '1'

  function openSheet() {
    if (isDesktop) setPanelOpen(true)
    else if (!sheetOpen)
      setSearchParams({ ficha: '1' }, { state: { sheetPushed: true } })
  }

  function closeSheet() {
    if (location.state?.sheetPushed) navigate(-1)
    else setSearchParams({}, { replace: true })
  }

  // Avisar antes de salir con cambios sin guardar: dentro de la app…
  const leavingAfterCreate = useRef(false)
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      dirty &&
      !leavingAfterCreate.current &&
      currentLocation.pathname !== nextLocation.pathname,
  )

  // …y al cerrar o recargar la pestaña (el navegador muestra su propio aviso).
  useEffect(() => {
    if (!dirty) return
    const warn = (event) => event.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  function change(field, value) {
    setDraft((current) => ({ ...current, [field]: value }))
    setErrors((current) => ({ ...current, [field]: undefined }))
  }

  function handleSave() {
    const found = validateSheet(draft)
    setErrors(found)
    if (Object.keys(found).length > 0) {
      openSheet()
      return
    }

    // La animación y la miniatura todavía no se editan: se mandan como están.
    const body = sheetToRequest(draft, {
      animation: exercise?.animation ?? {},
      thumbnail: exercise?.thumbnail ?? null,
    })

    save.mutate(
      { id: exercise?.id, body },
      {
        onSuccess: (result) => {
          if (!exercise) {
            // Recién creado: pasa a ser /ejercicios/:id (sin dejar /nuevo en el historial).
            leavingAfterCreate.current = true
            navigate(`/ejercicios/${result.id}`, {
              replace: true,
              state: { justSaved: true },
            })
            return
          }
          setSaved(sheetFromExercise(result))
          setJustSaved(true)
        },
        onError: (error) => {
          // Los errores de la ficha van debajo de cada campo; los demás
          // (por ejemplo, la animación demasiado grande) van en un aviso.
          const fieldErrors = error.fieldErrors ?? {}
          const sheetErrors = Object.fromEntries(
            Object.entries(fieldErrors).filter(([field]) => field in draft),
          )
          const otherError = Object.entries(fieldErrors).find(
            ([field]) => !(field in draft),
          )
          if (Object.keys(sheetErrors).length > 0) {
            setErrors(sheetErrors)
            openSheet()
          }
          if (otherError) toast.error(otherError[1])
          else if (Object.keys(sheetErrors).length === 0)
            toast.error(error.message)
        },
      },
    )
  }

  const title = draft.title.trim() || 'Nuevo ejercicio'
  const sportName = `Hockey sobre ${SPORTS[draft.sport].toLowerCase()}`

  const saveButton = (
    <PrimaryButton
      size="sm"
      icon={justSaved ? 'check' : 'save'}
      loading={save.isPending}
      onClick={handleSave}
      className="shrink-0"
    >
      {justSaved ? 'Guardado' : 'Guardar'}
    </PrimaryButton>
  )

  const sportControl = (size) => (
    <SegmentedControl
      label="Tipo de cancha"
      size={size}
      options={sportOptions}
      value={draft.sport}
      onChange={(sport) => change('sport', sport)}
    />
  )

  const sheetFields = (
    <ExerciseSheetFields sheet={draft} errors={errors} onChange={change} />
  )

  return (
    <div className="flex h-dvh flex-col bg-dark-background text-dark-on-surface">
      {/* Barra de arriba en PC */}
      <header className="hidden items-center justify-between gap-gutter-sm border-b border-dark-outline-variant bg-dark-surface-container-low px-gutter-md py-2.5 lg:flex">
        <div className="flex min-w-0 items-center gap-gutter-sm">
          <IconButton
            to="/biblioteca"
            icon="arrow_back"
            label="Volver a la biblioteca"
            size="lg"
          />
          <div className="flex min-w-0 flex-col">
            <h1 className="truncate font-title text-title-md">{title}</h1>
            <span className="font-label text-label-sm text-dark-on-surface-variant">
              {sportName}
            </span>
          </div>
          <div className="ml-2">{sportControl('md')}</div>
        </div>
        <div className="flex items-center gap-gutter-sm">
          <SecondaryButton
            size="sm"
            icon="assignment"
            aria-expanded={panelOpen}
            onClick={() => setPanelOpen((open) => !open)}
          >
            Ficha
          </SecondaryButton>
          {saveButton}
        </div>
      </header>

      {/* Barra de arriba en celular y tablet: dos filas */}
      <header className="flex flex-col gap-2.5 border-b border-dark-outline-variant bg-dark-surface-container-low px-3 py-2.5 lg:hidden">
        <div className="flex items-center justify-between gap-2">
          <IconButton
            to="/biblioteca"
            icon="arrow_back"
            label="Volver a la biblioteca"
            size="lg"
            className="shrink-0"
          />
          <div className="min-w-0 flex-1">
            <h1 className="truncate font-title text-title-md">{title}</h1>
            <span className="font-label text-label-sm text-dark-on-surface-variant">
              {SPORTS[draft.sport]}
            </span>
          </div>
          {saveButton}
        </div>
        <div className="flex items-center justify-between gap-2">
          {sportControl('sm')}
          <IconButton
            icon="assignment"
            label="Ficha técnica"
            onClick={openSheet}
          />
        </div>
      </header>

      <div className="flex min-h-0 flex-1">
        {/* Pizarra (provisoria: la cancha vacía) */}
        <main className="flex min-w-0 flex-1 items-center justify-center overflow-auto p-gutter-md">
          <div className="flex w-full max-w-4xl flex-col items-center gap-gutter-md">
            <CourtThumbnail
              sport={draft.sport}
              className="aspect-[320/170] h-auto w-full"
            />
            <p className="flex items-center gap-2 font-body text-body-md text-dark-on-surface-variant">
              <Icon name="construction" className="text-[20px]" />
              La pizarra se arma en la Fase 3.
            </p>
          </div>
        </main>

        {isDesktop && panelOpen && (
          <aside
            aria-label="Ficha del ejercicio"
            className="flex w-72 shrink-0 flex-col gap-gutter-md overflow-y-auto border-l border-dark-outline-variant bg-dark-surface-container-low p-gutter-md"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-headline-md">Ficha técnica</h2>
              <GhostIconButton
                icon="close"
                label="Cerrar ficha"
                size="sm"
                onClick={() => setPanelOpen(false)}
              />
            </div>
            {sheetFields}
          </aside>
        )}
      </div>

      {!isDesktop && (
        <BottomSheet
          open={sheetOpen}
          onClose={closeSheet}
          title="Ficha técnica"
        >
          {sheetFields}
        </BottomSheet>
      )}

      <ConfirmDialog
        open={blocker.state === 'blocked'}
        title="Tenés cambios sin guardar"
        confirmLabel="Salir sin guardar"
        cancelLabel="Seguir editando"
        danger
        onConfirm={() => blocker.proceed?.()}
        onCancel={() => blocker.reset?.()}
      >
        Si salís ahora, se pierden los cambios que hiciste en este ejercicio.
      </ConfirmDialog>
    </div>
  )
}

/** Pantalla del editor mientras carga o si el ejercicio no existe. */
function EditorMessage({ icon, spin = false, children }) {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-gutter-md bg-dark-background p-page-margin text-center">
      <Icon
        name={icon}
        className={`text-[40px] text-dark-outline ${spin ? 'animate-spin' : ''}`}
      />
      <p className="max-w-md font-body text-body-lg text-pretty text-dark-on-surface-variant">
        {children}
      </p>
      {!spin && (
        <SecondaryButton to="/biblioteca" icon="arrow_back">
          Volver a la biblioteca
        </SecondaryButton>
      )}
    </div>
  )
}
