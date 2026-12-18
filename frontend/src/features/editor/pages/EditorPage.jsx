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
import { Dialog } from '../../../components/Dialog'
import { GhostIconButton } from '../../../components/GhostIconButton'
import { Icon } from '../../../components/Icon'
import { IconButton } from '../../../components/IconButton'
import { PrimaryButton } from '../../../components/PrimaryButton'
import { SecondaryButton } from '../../../components/SecondaryButton'
import { toast } from '../../../lib/toast'
import { useMediaQuery } from '../../../lib/useMediaQuery'
import { useExercise, useSaveExercise } from '../../exercises/api'
import {
  BoardSettingsFields,
  ExerciseSheetFields,
} from '../../exercises/components/ExerciseSheetFields'
import { sheetToRequest, validateSheet } from '../../exercises/sheet'
import { countOutside } from '../animation'
import { Board } from '../board/Board'
import { renderThumbnail } from '../board/thumbnail'
import { PreviewInstruction } from '../components/PreviewInstruction'
import { usePreviewLoop } from '../usePreviewLoop'
import { SelectionBar } from '../components/SelectionBar'
import {
  StepInstructionField,
  StepNameField,
  StepPauseField,
  StepSpeedField,
} from '../components/StepSettings'
import { StepTimeline } from '../components/StepTimeline'
import { TemplatesDialog } from '../components/TemplatesDialog'
import { AssistantPanel } from '../../assistant/AssistantPanel'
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

/** Espera después del último cambio antes de guardar solo. */
const AUTOSAVE_DELAY = 2000

/** El editor en sí. `exercise` es el ejercicio de la API, o `null` si es nuevo. */
function ExerciseEditor({ exercise }) {
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams, setSearchParams] = useSearchParams()
  const isDesktop = useMediaQuery('(min-width: 1024px)')
  // Celular acostado: barra en una fila y herramientas en una columna a la izquierda.
  const isLandscape =
    useMediaQuery('(orientation: landscape) and (max-height: 500px)') &&
    !isDesktop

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

  usePreviewLoop()
  const savedId = useEditorStore((state) => state.exerciseId)
  const animation = useEditorStore((state) => state.animation)
  const changing = useEditorStore((state) => state.pending !== null)
  // Mientras se arma la miniatura y se manda (para no guardar dos veces a la vez).
  const [saving, setSaving] = useState(false)
  // Lo último que no se pudo guardar solo: no se reintenta hasta el próximo cambio.
  const autoFailed = useRef(null)
  const savingRef = useRef(false)
  // El último handleSave, para el atajo Ctrl+S (que se registra una sola vez).
  const saveRef = useRef(null)

  // Guardado automático: 2 s después del último cambio, si el ejercicio ya existe
  // (el primero se guarda a mano: pide título). No en pleno arrastre.
  useEffect(() => {
    if (!dirty || !savedId || saving || changing) return
    const failed = autoFailed.current
    if (failed && failed.sheet === sheet && failed.animation === animation)
      return
    const timer = setTimeout(() => handleSave({ auto: true }), AUTOSAVE_DELAY)
    return () => clearTimeout(timer)
    // handleSave lee el store en el momento.
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [dirty, savedId, saving, changing, sheet, animation])

  // Ficha: panel lateral en PC; en celular y tablet, panel que sube desde abajo.
  // El de abajo se abre con ?ficha=1 (entra al historial: "atrás" lo cierra).
  const [panelOpen, setPanelOpen] = useState(true)
  // Qué muestra el panel de PC: la ficha o el asistente de IA.
  const [panelView, setPanelView] = useState(() =>
    searchParams.get('asistente') === '1' ? 'assistant' : 'sheet',
  )
  const sheetOpen = searchParams.get('ficha') === '1'
  // Asistente en celular y tablet: con ?asistente=1.
  const assistantOpen = searchParams.get('asistente') === '1'
  // Ajustes del paso en celular: igual, con ?paso=1.
  const stepSettingsOpen = searchParams.get('paso') === '1'
  // Plantillas (PC y celular): con ?plantillas=1.
  const templatesOpen = searchParams.get('plantillas') === '1'

  function openPanel(param) {
    if (searchParams.get(param) !== '1')
      setSearchParams({ [param]: '1' }, { state: { sheetPushed: true } })
  }

  function openSheet() {
    if (isDesktop) {
      setPanelOpen(true)
      setPanelView('sheet')
    } else openPanel('ficha')
  }

  function openAssistant() {
    if (isDesktop) {
      setPanelOpen(true)
      setPanelView('assistant')
    } else openPanel('asistente')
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
      // Ctrl+S guarda (también desde un campo) en lugar de "Guardar página" del navegador.
      if (
        (event.ctrlKey || event.metaKey) &&
        !event.altKey &&
        event.key.toLowerCase() === 's'
      ) {
        event.preventDefault()
        if (!event.target.closest('dialog')) saveRef.current()
        return
      }
      if (event.target.closest('input, textarea, select, [contenteditable]'))
        return
      if (event.target.closest('dialog')) return
      const editor = useEditorStore.getState()
      // Enter termina la línea curva que se está dibujando.
      if (event.key === 'Enter' && editor.lineDraft) {
        event.preventDefault()
        editor.finishLineDraft()
        return
      }
      if (event.key === 'Escape') {
        if (editor.picking) {
          editor.cancelPicking()
          return
        }
        editor.setTool('move')
        editor.select(null)
        return
      }
      if (
        (event.key === 'Delete' || event.key === 'Backspace') &&
        (editor.selectedId || editor.selectedIds.length)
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
    // El deporte, la cancha y el tamaño cambian la pizarra y se pueden deshacer.
    if (field === 'sport') setSport(value)
    else if (field === 'framing') {
      useEditorStore.getState().setFraming(value)
      const outside = countOutside(
        useEditorStore.getState().animation,
        sheet.sport,
        value,
      )
      if (outside > 0)
        toast.error(
          outside === 1
            ? 'Hay 1 elemento fuera de la vista: no se ve hasta volver a la cancha entera.'
            : `Hay ${outside} elementos fuera de la vista: no se ven hasta volver a la cancha entera.`,
          { action: { label: 'Deshacer', onClick: () => undo() } },
        )
    } else if (field === 'elementSize')
      useEditorStore.getState().setElementSize(value)
    else if (field === 'elementSizeLive')
      useEditorStore.getState().setElementSizeLive(value)
    else if (field === 'elementSizeStart')
      useEditorStore.getState().beginChange()
    else if (field === 'elementSizeEnd') useEditorStore.getState().endChange()
    else setField(field, value)
    setErrors((current) => ({ ...current, [field]: undefined }))
  }

  /**
   * Guarda ficha, animación y miniatura (POST la primera vez, después PUT).
   * `auto`: guardado automático; si la ficha tiene errores no hace nada (se ven al guardar a mano)
   * y un error del servidor avisa una sola vez hasta que se guarde bien.
   */
  async function handleSave({ auto = false } = {}) {
    if (savingRef.current) return
    const state = useEditorStore.getState()
    const found = validateSheet(state.sheet)
    if (Object.keys(found).length > 0) {
      if (auto) return
      setErrors(found)
      openSheet()
      return
    }
    if (!auto) setErrors({})

    savingRef.current = true
    setSaving(true)
    let thumbnail = state.thumbnail
    try {
      thumbnail =
        (await renderThumbnail(state.animation, state.sheet.sport)) ?? thumbnail
    } catch {
      // Sin miniatura nueva se guarda igual, con la anterior.
    }

    const sent = { sheet: state.sheet, animation: state.animation, thumbnail }
    const body = sheetToRequest(state.sheet, {
      animation: state.animation,
      thumbnail,
    })
    const isNew = state.exerciseId === null

    save.mutate(
      { id: state.exerciseId, body },
      {
        onSettled: () => {
          savingRef.current = false
          setSaving(false)
        },
        onSuccess: (result) => {
          autoFailed.current = null
          markSaved(result.id, sent)
          // Recién creado: pasa a ser /ejercicios/:id (sin dejar /nuevo en el historial).
          if (isNew) navigate(`/ejercicios/${result.id}`, { replace: true })
        },
        onError: (error) => {
          if (auto) {
            const repeated = autoFailed.current !== null
            autoFailed.current = sent
            if (!repeated)
              toast.error(
                `No se pudo guardar automáticamente: ${error.message}`,
              )
            return
          }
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

  useEffect(() => {
    saveRef.current = handleSave
  })

  const title = sheet.title.trim() || 'Nuevo ejercicio'
  // Guardado y sin cambios: el botón lo muestra (también después del guardado automático).
  const upToDate = savedId !== null && !dirty && !saving

  const saveButton = (
    <PrimaryButton
      size="sm"
      icon={upToDate ? 'check' : 'save'}
      loading={saving}
      title="Guardar (Ctrl+S). Con el ejercicio creado, también se guarda solo."
      onClick={() => handleSave()}
      className="shrink-0"
    >
      {upToDate ? 'Guardado' : 'Guardar'}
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

  // Ver en el reproductor: solo si el ejercicio ya existe. Lo que no se guardó lo frena el aviso de salir.
  const playerPath = savedId && `/ejercicios/${savedId}/ver`
  const playerState = savedId && { from: `/ejercicios/${savedId}` }

  // Panel de la derecha (o BottomSheet en celular): "Pizarra" (deporte, cancha, tamaño) y "Ficha técnica".
  const boardFields = (
    <BoardSettingsFields
      sport={sheet.sport}
      framing={animation.framing}
      elementSize={animation.elementSize}
      onChange={changeField}
    />
  )
  const sheetFields = (
    <ExerciseSheetFields sheet={sheet} errors={errors} onChange={changeField} />
  )

  // Velocidad, pausa, nombre y consigna del paso actual (ventana en PC, panel de abajo en celular).
  const stepSettings = (
    <div className="flex flex-col gap-gutter-md">
      <StepNameField />
      <div className="flex flex-wrap items-center gap-gutter-sm">
        <StepSpeedField />
        <StepPauseField />
      </div>
      <StepInstructionField multiline />
    </div>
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
            icon="auto_awesome"
            aria-pressed={panelOpen && panelView === 'assistant'}
            onClick={openAssistant}
          >
            Asistente
          </SecondaryButton>
          <SecondaryButton
            size="sm"
            icon="assignment"
            aria-expanded={panelOpen}
            onClick={() =>
              panelOpen && panelView === 'assistant'
                ? setPanelView('sheet')
                : setPanelOpen((open) => !open)
            }
          >
            Ficha
          </SecondaryButton>
          {playerPath && (
            <SecondaryButton
              size="sm"
              icon="play_circle"
              to={playerPath}
              state={playerState}
            >
              Ver
            </SecondaryButton>
          )}
          {saveButton}
        </div>
      </header>

      {/* Barra de arriba en celular acostado: una fila, con íconos */}
      {isLandscape && (
        <header className="flex items-center gap-2 border-b border-dark-outline-variant bg-dark-surface-container-low px-3 py-1.5 pr-[max(0.75rem,env(safe-area-inset-right))] pl-[max(0.75rem,env(safe-area-inset-left))]">
          <IconButton
            to="/biblioteca"
            icon="arrow_back"
            label="Volver a la biblioteca"
            className="shrink-0"
          />
          <h1 className="min-w-0 flex-1 truncate font-title text-title-md">
            {title}
          </h1>
          <IconButton
            icon="auto_awesome"
            label="Asistente"
            title="Asistente"
            onClick={openAssistant}
          />
          <IconButton
            icon="assignment"
            label="Ficha técnica"
            title="Ficha técnica"
            onClick={openSheet}
          />
          <IconButton
            icon="dashboard_customize"
            label="Plantillas"
            title="Plantillas"
            onClick={() => openPanel('plantillas')}
          />
          {playerPath && (
            <IconButton
              icon="play_circle"
              label="Ver en el reproductor"
              title="Ver en el reproductor"
              to={playerPath}
              state={playerState}
            />
          )}
          {undoButtons}
          {saveButton}
        </header>
      )}

      {/* Barra de arriba en celular y tablet: dos filas */}
      <header
        className={`flex-col gap-2.5 border-b border-dark-outline-variant bg-dark-surface-container-low px-3 py-2.5 lg:hidden ${isLandscape ? 'hidden' : 'flex'}`}
      >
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
            {/* En pantallas angostas, Ficha y Plantillas solo con ícono para que entre Asistente. */}
            <SecondaryButton size="sm" icon="assignment" onClick={openSheet}>
              <span className="max-sm:sr-only">Ficha técnica</span>
            </SecondaryButton>
            <SecondaryButton
              size="sm"
              icon="auto_awesome"
              onClick={openAssistant}
            >
              Asistente
            </SecondaryButton>
            <SecondaryButton
              size="sm"
              icon="dashboard_customize"
              onClick={() => openPanel('plantillas')}
            >
              <span className="max-sm:sr-only">Plantillas</span>
            </SecondaryButton>
          </div>
          <div className="flex items-center gap-1.5">
            {playerPath && (
              <IconButton
                icon="play_circle"
                label="Ver en el reproductor"
                title="Ver en el reproductor"
                to={playerPath}
                state={playerState}
              />
            )}
            {undoButtons}
          </div>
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
            Empezar con una plantilla
          </SecondaryButton>
          <div className="flex items-center justify-between">
            <span className="font-label text-label-md text-dark-on-surface-variant">
              Elementos
            </span>
            <div className="flex items-center gap-1">{undoButtons}</div>
          </div>
          {isDesktop && <ToolPalette boardRef={boardRef} />}
        </aside>

        {/* Herramientas en celular acostado: columna de íconos */}
        {isLandscape && (
          <aside
            aria-label="Herramientas de pizarra"
            className="flex w-[4.5rem] shrink-0 flex-col border-r border-dark-outline-variant bg-dark-surface-container-low py-2 pl-[env(safe-area-inset-left)]"
          >
            <ToolPalette boardRef={boardRef} layout="column" />
          </aside>
        )}

        {/* Pizarra */}
        <main
          id="contenido"
          tabIndex={-1}
          className={`flex min-w-0 flex-1 flex-col outline-none ${isLandscape ? 'gap-1.5 p-1.5 pr-[max(0.375rem,env(safe-area-inset-right))]' : 'gap-gutter-sm p-gutter-sm sm:p-gutter-md'}`}
        >
          <div className="relative min-h-0 w-full flex-1">
            <Board sport={sheet.sport} ref={boardRef} />
            <SelectionBar />
            <PreviewInstruction />
          </div>
          <StepTimeline
            compact={!isDesktop}
            dense={isLandscape}
            onOpenSettings={() => openPanel('paso')}
          />
        </main>

        {isDesktop && panelOpen && panelView === 'assistant' && (
          <aside
            aria-label="Asistente"
            className="flex w-80 shrink-0 flex-col gap-gutter-md border-l border-dark-outline-variant bg-dark-surface-container-low p-gutter-md"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-headline text-headline-md">Asistente</h2>
              <div className="flex items-center gap-1">
                <GhostIconButton
                  icon="assignment"
                  label="Ver la ficha"
                  title="Ver la ficha"
                  size="sm"
                  onClick={() => setPanelView('sheet')}
                />
                <GhostIconButton
                  icon="close"
                  label="Cerrar panel"
                  size="sm"
                  onClick={() => setPanelOpen(false)}
                />
              </div>
            </div>
            <AssistantPanel />
          </aside>
        )}
        {isDesktop && panelOpen && panelView === 'sheet' && (
          <aside
            aria-label="Ficha del ejercicio"
            className="flex w-72 shrink-0 flex-col gap-gutter-md overflow-y-auto border-l border-dark-outline-variant bg-dark-surface-container-low p-gutter-md"
          >
            <SecondaryButton
              size="sm"
              icon="auto_awesome"
              onClick={() => setPanelView('assistant')}
            >
              Asistente
            </SecondaryButton>
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-headline-md">Pizarra</h2>
              <GhostIconButton
                icon="close"
                label="Cerrar panel"
                size="sm"
                onClick={() => setPanelOpen(false)}
              />
            </div>
            {boardFields}
            <h2 className="mt-gutter-sm border-t border-dark-outline-variant pt-gutter-md font-headline text-headline-md">
              Ficha técnica
            </h2>
            {sheetFields}
          </aside>
        )}
      </div>

      {/* Herramientas en celular y tablet: cajón abajo, como en Stitch */}
      {!isDesktop && !isLandscape && (
        <div className="border-t border-dark-outline-variant bg-dark-surface-container-low px-3 pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))]">
          <div className="flex items-center justify-between">
            <span className="font-label text-label-md text-dark-on-surface-variant">
              Herramientas de pizarra
            </span>
            <button
              type="button"
              aria-expanded={toolsOpen}
              onClick={() => setToolsOpen((open) => !open)}
              className="flex min-h-9 items-center gap-1 rounded-md px-2 font-label text-label-md text-dark-on-surface-variant hover:bg-dark-surface-container-high pointer-coarse:min-h-11"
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
              <ToolPalette boardRef={boardRef} layout="row" />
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
          <div className="flex flex-col gap-gutter-md">
            <h3 className="font-label text-label-md text-dark-on-surface-variant uppercase">
              Pizarra
            </h3>
            {boardFields}
            <h3 className="mt-gutter-sm border-t border-dark-outline-variant pt-gutter-md font-label text-label-md text-dark-on-surface-variant uppercase">
              Ficha técnica
            </h3>
            {sheetFields}
          </div>
        </BottomSheet>
      )}

      {!isDesktop && (
        <BottomSheet
          open={assistantOpen}
          onClose={closeSheet}
          title="Asistente"
        >
          <div className="flex h-[60dvh] flex-col">
            <AssistantPanel />
          </div>
        </BottomSheet>
      )}

      {isDesktop ? (
        <Dialog
          open={stepSettingsOpen}
          onClose={closeSheet}
          title="Ajustes del paso"
          className="max-w-lg"
        >
          {stepSettings}
        </Dialog>
      ) : (
        <BottomSheet
          open={stepSettingsOpen}
          onClose={closeSheet}
          title="Ajustes del paso"
        >
          {stepSettings}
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
