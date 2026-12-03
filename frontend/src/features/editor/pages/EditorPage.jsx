import { useEffect, useLayoutEffect, useRef, useState } from 'react'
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
import { toast } from '../../../lib/toast'
import { useMediaQuery } from '../../../lib/useMediaQuery'
import { useExercise, useSaveExercise } from '../../exercises/api'
import { ExerciseSheetFields } from '../../exercises/components/ExerciseSheetFields'
import { sheetToRequest, validateSheet } from '../../exercises/sheet'
import { Board } from '../board/Board'
import { SelectionBar } from '../components/SelectionBar'
import {
  StepInstructionField,
  StepNameField,
  StepPauseField,
  StepSpeedField,
} from '../components/StepSettings'
import { StepTimeline } from '../components/StepTimeline'
import { TemplatesDialog } from '../components/TemplatesDialog'
import { ToolPalette } from '../components/ToolPalette'
import {
  selectCanRedo,
  selectCanUndo,
  selectDirty,
  useEditorStore,
} from '../editorStore'

/**
 * Editor de un ejercicio: `/ejercicios/nuevo` o `/ejercicios/:id`.
 * Por ahora edita la ficha y el deporte (con deshacer/rehacer) y muestra la cancha; los elementos llegan en la 3.4.
 * Ocupa toda la pantalla, sin la navegación general (como en el diseño de Stitch).
 */
export function EditorPage() {
  const { id } = useParams()
  const exercise = useExercise(id)

  if (!id) return <ExerciseEditor exercise={null} />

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

  return <ExerciseEditor exercise={exercise.data} />
}

/** El editor en sí. `exercise` es el ejercicio de la API, o `null` si es nuevo. */
function ExerciseEditor({ exercise }) {
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams, setSearchParams] = useSearchParams()
  const isDesktop = useMediaQuery('(min-width: 1024px)')

  // Al abrir el editor, el store arranca con este ejercicio (y el historial vacío).
  // En un efecto de layout: corre antes de que se vea la pantalla, sin cambiar el store en pleno render.
  useLayoutEffect(() => {
    useEditorStore.getState().load(exercise)
    // Solo al abrir el editor.
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  // Si se pasa a otro ejercicio sin salir del editor, se carga ese. Al crear uno nuevo no:
  // el store ya tiene su id (markSaved) y se conserva el historial.
  const exerciseId = exercise?.id ?? null
  useEffect(() => {
    if (useEditorStore.getState().exerciseId !== exerciseId)
      useEditorStore.getState().load(exercise)
    // Solo al cambiar de ejercicio, no cuando se actualizan sus datos.
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [exerciseId])

  const sheet = useEditorStore((state) => state.sheet)
  const dirty = useEditorStore(selectDirty)
  const canUndo = useEditorStore(selectCanUndo)
  const canRedo = useEditorStore(selectCanRedo)
  const { setField, setSport, undo, redo, markSaved } =
    useEditorStore.getState()

  const [errors, setErrors] = useState({})
  const boardRef = useRef(null)
  const [toolsOpen, setToolsOpen] = useState(true)
  const save = useSaveExercise()

  // "Guardado" en el botón durante un momento, como en Stitch.
  const [justSaved, setJustSaved] = useState(false)
  useEffect(() => {
    if (!justSaved) return
    const timer = setTimeout(() => setJustSaved(false), 1500)
    return () => clearTimeout(timer)
  }, [justSaved])

  // Ficha: panel lateral en PC; en celular y tablet, panel que sube desde abajo.
  // El de abajo se abre con ?ficha=1 (entra al historial: "atrás" lo cierra).
  const [panelOpen, setPanelOpen] = useState(true)
  const sheetOpen = searchParams.get('ficha') === '1'
  // Ajustes del paso en celular: igual, con ?paso=1.
  const stepSettingsOpen = searchParams.get('paso') === '1'
  // Plantillas (PC y celular): con ?plantillas=1.
  const templatesOpen = searchParams.get('plantillas') === '1'
  const boardEmpty = useEditorStore(
    (state) => state.animation.elements.length === 0,
  )

  function openPanel(param) {
    if (searchParams.get(param) !== '1')
      setSearchParams({ [param]: '1' }, { state: { sheetPushed: true } })
  }

  function openSheet() {
    if (isDesktop) setPanelOpen(true)
    else openPanel('ficha')
  }

  function closeSheet() {
    if (location.state?.sheetPushed) navigate(-1)
    else setSearchParams({}, { replace: true })
  }

  // Avisar antes de salir con cambios sin guardar: dentro de la app…
  // (se lee el store en el momento, así después de crear y pasar a /ejercicios/:id ya no hay cambios)
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      selectDirty(useEditorStore.getState()) &&
      currentLocation.pathname !== nextLocation.pathname,
  )

  // …y al cerrar o recargar la pestaña (el navegador muestra su propio aviso).
  useEffect(() => {
    if (!dirty) return
    const warn = (event) => event.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  // Atajos: Ctrl+Z deshace; Ctrl+Y o Ctrl+Shift+Z rehacen (Cmd en Mac); Supr o Retroceso
  // eliminan el elemento seleccionado; Escape vuelve a "Mover" y quita la selección.
  // Dentro de un campo de texto no: ahí el teclado es del campo.
  useEffect(() => {
    function onKeyDown(event) {
      if (event.target.closest('input, textarea, select, [contenteditable]'))
        return
      if (event.target.closest('dialog')) return
      const editor = useEditorStore.getState()
      if (event.key === 'Escape') {
        editor.setTool('move')
        editor.select(null)
        return
      }
      if (
        (event.key === 'Delete' || event.key === 'Backspace') &&
        editor.selectedId
      ) {
        event.preventDefault()
        editor.removeSelected()
        return
      }
      if (!(event.ctrlKey || event.metaKey) || event.altKey) return
      const key = event.key.toLowerCase()
      if (key === 'z' && !event.shiftKey) {
        event.preventDefault()
        useEditorStore.getState().undo()
      } else if (key === 'y' || (key === 'z' && event.shiftKey)) {
        event.preventDefault()
        useEditorStore.getState().redo()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  function changeField(field, value) {
    // El deporte escala la pizarra y se puede deshacer.
    if (field === 'sport') setSport(value)
    else setField(field, value)
    setErrors((current) => ({ ...current, [field]: undefined }))
  }

  function handleSave() {
    const state = useEditorStore.getState()
    const found = validateSheet(state.sheet)
    setErrors(found)
    if (Object.keys(found).length > 0) {
      openSheet()
      return
    }

    const sent = { sheet: state.sheet, animation: state.animation }
    const body = sheetToRequest(state.sheet, {
      animation: state.animation,
      thumbnail: state.thumbnail,
    })
    const isNew = state.exerciseId === null

    save.mutate(
      { id: state.exerciseId, body },
      {
        onSuccess: (result) => {
          markSaved(result.id, sent)
          setJustSaved(true)
          // Recién creado: pasa a ser /ejercicios/:id (sin dejar /nuevo en el historial).
          if (isNew) navigate(`/ejercicios/${result.id}`, { replace: true })
        },
        onError: (error) => {
          // Los errores de la ficha van debajo de cada campo; los demás
          // (por ejemplo, la animación demasiado grande) van en un aviso.
          const fieldErrors = error.fieldErrors ?? {}
          const sheetErrors = Object.fromEntries(
            Object.entries(fieldErrors).filter(([field]) => field in sheet),
          )
          const otherError = Object.entries(fieldErrors).find(
            ([field]) => !(field in sheet),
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

  const title = sheet.title.trim() || 'Nuevo ejercicio'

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

  const undoButtons = (
    <>
      <IconButton
        icon="undo"
        label="Deshacer"
        title="Deshacer (Ctrl+Z)"
        disabled={!canUndo}
        onClick={undo}
      />
      <IconButton
        icon="redo"
        label="Rehacer"
        title="Rehacer (Ctrl+Y)"
        disabled={!canRedo}
        onClick={redo}
      />
    </>
  )

  const sheetFields = (
    <ExerciseSheetFields sheet={sheet} errors={errors} onChange={changeField} />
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
          <h1 className="truncate font-title text-title-md">{title}</h1>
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
          <h1 className="min-w-0 flex-1 truncate font-title text-title-md">
            {title}
          </h1>
          {saveButton}
        </div>
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <SecondaryButton size="sm" icon="assignment" onClick={openSheet}>
              Ficha técnica
            </SecondaryButton>
            <SecondaryButton
              size="sm"
              icon="dashboard_customize"
              onClick={() => openPanel('plantillas')}
            >
              Plantillas
            </SecondaryButton>
          </div>
          <div className="flex items-center gap-1.5">{undoButtons}</div>
        </div>
      </header>

      <div className="flex min-h-0 flex-1">
        {/* Herramientas en PC */}
        <aside
          aria-label="Herramientas de pizarra"
          className="hidden w-64 shrink-0 flex-col gap-gutter-md overflow-y-auto border-r border-dark-outline-variant bg-dark-surface-container-low p-gutter-md lg:flex"
        >
          <SecondaryButton
            size="sm"
            icon="dashboard_customize"
            onClick={() => openPanel('plantillas')}
          >
            Plantillas
          </SecondaryButton>
          <div className="flex items-center justify-between">
            <span className="font-label text-label-md text-dark-on-surface-variant">
              Elementos
            </span>
            <div className="flex items-center gap-1">{undoButtons}</div>
          </div>
          {isDesktop && <ToolPalette boardRef={boardRef} />}
        </aside>

        {/* Pizarra */}
        <main className="flex min-w-0 flex-1 flex-col gap-gutter-sm p-gutter-sm sm:p-gutter-md">
          <div className="relative min-h-0 w-full flex-1">
            <Board sport={sheet.sport} ref={boardRef} />
            <SelectionBar />
            {boardEmpty && (
              <button
                type="button"
                onClick={() => openPanel('plantillas')}
                className="absolute bottom-3 left-1/2 flex min-h-10 -translate-x-1/2 items-center gap-1.5 rounded-full border border-dark-outline-variant bg-dark-surface-container/90 px-4 font-label text-label-md whitespace-nowrap text-dark-on-surface shadow-lg hover:border-verde-cesped focus-visible:outline-2 focus-visible:outline-dark-primary"
              >
                <Icon name="dashboard_customize" className="text-[18px]" />
                Empezar con una plantilla
              </button>
            )}
          </div>
          <StepTimeline
            compact={!isDesktop}
            onOpenSettings={() => openPanel('paso')}
          />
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

      {/* Herramientas en celular y tablet: cajón abajo, como en Stitch */}
      {!isDesktop && (
        <div className="border-t border-dark-outline-variant bg-dark-surface-container-low px-3 pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))]">
          <div className="flex items-center justify-between">
            <span className="font-label text-label-md text-dark-on-surface-variant">
              Herramientas de pizarra
            </span>
            <button
              type="button"
              aria-expanded={toolsOpen}
              onClick={() => setToolsOpen((open) => !open)}
              className="flex min-h-9 items-center gap-1 rounded-md px-2 font-label text-label-md text-dark-on-surface-variant hover:bg-dark-surface-container-high"
            >
              <Icon
                name={toolsOpen ? 'expand_more' : 'expand_less'}
                className="text-[20px]"
              />
              {toolsOpen ? 'Ocultar' : 'Mostrar'}
            </button>
          </div>
          {toolsOpen && (
            <div className="pt-2">
              <ToolPalette boardRef={boardRef} compact />
            </div>
          )}
        </div>
      )}

      {!isDesktop && (
        <BottomSheet
          open={sheetOpen}
          onClose={closeSheet}
          title="Ficha técnica"
        >
          {sheetFields}
        </BottomSheet>
      )}

      {!isDesktop && (
        <BottomSheet
          open={stepSettingsOpen}
          onClose={closeSheet}
          title="Ajustes del paso"
        >
          <div className="flex flex-col gap-gutter-md">
            <StepNameField />
            <div className="flex flex-wrap items-center gap-gutter-sm">
              <StepSpeedField />
              <StepPauseField />
            </div>
            <StepInstructionField multiline />
          </div>
        </BottomSheet>
      )}

      <TemplatesDialog
        open={templatesOpen}
        onClose={closeSheet}
        sport={sheet.sport}
        compact={!isDesktop}
      />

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
