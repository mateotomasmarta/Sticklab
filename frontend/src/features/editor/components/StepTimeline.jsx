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
  horizontalListSortingStrategy,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { useEffect, useRef } from 'react'
import { GhostIconButton } from '../../../components/GhostIconButton'
import { IconButton } from '../../../components/IconButton'
import { Menu, MenuDivider, MenuItem } from '../../../components/Menu'
import { PlayButton } from '../../../components/PlayButton'
import { SecondaryButton } from '../../../components/SecondaryButton'
import { SegmentedControl } from '../../../components/SegmentedControl'
import { MAX_STEPS } from '../animation'
import { useEditorStore } from '../editorStore'
import { frameAt, stepStartTime } from '../playback'

/** Trayectorias de jugadores y bocha: ocultas, las de este paso o todo el recorrido. */
const TRAIL_OPTIONS = [
  { value: 'off', label: 'Ocultas' },
  { value: 'step', label: 'Este paso' },
  { value: 'all', label: 'Todo' },
]

// Textos de dnd-kit para lectores de pantalla.
const stepName = (steps, id) => {
  const index = steps.findIndex((step) => step.id === id)
  return `paso ${index + 1}`
}

/**
 * Línea de tiempo del editor (Stitch): controles (anterior, reproducir, siguiente, "Paso 1 / 4"),
 * trayectorias, "Ajustes del paso" (abre `onOpenSettings`: velocidad, pausa, nombre y consigna), "+ Paso", el menú ⋮
 * y la fila de pasos (tocar uno lo edita; se reordenan arrastrando). Los ajustes no van a la vista, así la
 * pizarra tiene más lugar.
 * `compact` (celular): más chica; trayectorias y "Ajustes del paso" van en el menú ⋮.
 * `dense` (celular acostado): además, controles y pasos en una sola fila.
 */
export function StepTimeline({
  compact: compactProp = false,
  dense = false,
  onOpenSettings,
}) {
  const compact = compactProp || dense
  const steps = useEditorStore((state) => state.animation.steps)
  const stepIndex = useEditorStore((state) => state.stepIndex)
  const trails = useEditorStore((state) => state.trails)
  // Durante la vista previa, el paso que se está viendo.
  const previewStep = useEditorStore((state) =>
    state.previewTime === null
      ? null
      : frameAt(state.animation, state.previewTime).stepIndex,
  )
  const playing = previewStep !== null
  const shownStep = playing ? previewStep : stepIndex
  const store = useEditorStore.getState
  const count = steps.length
  const full = count >= MAX_STEPS

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    // En pantallas táctiles hay que mantener apretado: así la fila se sigue pudiendo deslizar.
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

  const accessibility = {
    screenReaderInstructions: {
      draggable:
        'Para mover el paso, apretá espacio, usá las flechas y apretá espacio de nuevo para soltarlo. Escape cancela.',
    },
    announcements: {
      onDragStart: ({ active }) => `Moviendo el ${stepName(steps, active.id)}.`,
      onDragOver: ({ active, over }) =>
        over
          ? `El ${stepName(steps, active.id)} está sobre el ${stepName(steps, over.id)}.`
          : undefined,
      onDragEnd: ({ over }) =>
        over
          ? `El paso quedó en el lugar del ${stepName(steps, over.id)}.`
          : 'El paso volvió a su lugar.',
      onDragCancel: () => 'Se canceló el movimiento.',
    },
  }

  function handleDragEnd({ active, over }) {
    if (!over || active.id === over.id) return
    const from = steps.findIndex((step) => step.id === active.id)
    const to = steps.findIndex((step) => step.id === over.id)
    store().moveStep(from, to)
  }

  // El paso actual siempre a la vista en la fila.
  const rowRef = useRef(null)
  useEffect(() => {
    rowRef.current
      ?.querySelector('[aria-current="step"]')
      ?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }, [stepIndex, count])

  const stepMenu = (
    <Menu
      menuClassName={`right-0 ${
        dense
          ? 'bottom-full mb-1 max-h-[calc(100dvh-5rem)] w-64 overflow-y-auto'
          : compact
            ? 'top-full mt-1 w-64'
            : 'bottom-full mb-1 w-56'
      }`}
      renderTrigger={({ toggle, triggerProps }) => (
        <GhostIconButton
          icon="more_vert"
          label="Opciones del paso"
          onClick={toggle}
          {...triggerProps}
        />
      )}
    >
      {compact && (
        <>
          <MenuItem icon="tune" onClick={onOpenSettings}>
            Ajustes del paso
          </MenuItem>
          <MenuDivider />
          <p className="px-3.5 pt-1 pb-0.5 font-label text-label-sm text-dark-on-surface-variant">
            Trayectorias
          </p>
          <div className="px-3 pb-2">
            <SegmentedControl
              label="Trayectorias"
              size="sm"
              fullWidth
              options={TRAIL_OPTIONS}
              value={trails}
              onChange={(value) => store().setTrails(value)}
            />
          </div>
          <MenuDivider />
        </>
      )}
      <MenuItem
        icon="arrow_back"
        disabled={stepIndex === 0}
        onClick={() => store().moveStep(stepIndex, stepIndex - 1)}
      >
        Mover antes
      </MenuItem>
      <MenuItem
        icon="arrow_forward"
        disabled={stepIndex === count - 1}
        onClick={() => store().moveStep(stepIndex, stepIndex + 1)}
      >
        Mover después
      </MenuItem>
      <MenuItem
        icon="content_copy"
        disabled={full}
        onClick={() => store().duplicateStep()}
      >
        Duplicar
      </MenuItem>
      <MenuDivider />
      <MenuItem
        icon="delete"
        danger
        disabled={count <= 1}
        onClick={() => store().removeStep()}
      >
        Eliminar paso
      </MenuItem>
    </Menu>
  )

  const controls = (
    <div
      className={`flex items-center ${compact ? 'gap-1' : 'flex-wrap gap-2'}`}
    >
      <IconButton
        icon="skip_previous"
        label="Paso anterior"
        size={compact ? 'sm' : 'md'}
        disabled={stepIndex === 0}
        onClick={() => store().setStepIndex(stepIndex - 1)}
      />
      <PlayButton
        size={compact ? 'sm' : 'md'}
        playing={playing}
        disabled={count < 2}
        title={
          count < 2
            ? 'Agregá un paso para ver la animación'
            : playing
              ? 'Pausar y volver a editar este paso'
              : 'Ver la animación desde este paso'
        }
        onClick={() => {
          const state = store()
          if (playing) {
            state.stopPreview(previewStep)
            return
          }
          // Desde el paso actual; si es el último, desde el principio.
          const from = stepIndex === count - 1 ? 0 : stepIndex
          state.startPreview(stepStartTime(state.animation, from))
        }}
      />
      <IconButton
        icon="skip_next"
        label="Paso siguiente"
        size={compact ? 'sm' : 'md'}
        disabled={stepIndex === count - 1}
        onClick={() => store().setStepIndex(stepIndex + 1)}
      />
      <span
        className={`ml-1 font-mono whitespace-nowrap text-dark-on-surface tabular-nums ${compact ? 'text-mono-sm' : 'text-mono-md'}`}
      >
        Paso {shownStep + 1} / {count}
      </span>
      {!compact && (
        <div className="ml-2 flex items-center gap-2">
          <span className="font-label text-label-md text-dark-on-surface-variant">
            Trayectorias
          </span>
          <SegmentedControl
            label="Trayectorias"
            size="sm"
            options={TRAIL_OPTIONS}
            value={trails}
            onChange={(value) => store().setTrails(value)}
          />
        </div>
      )}
    </div>
  )

  const actions = (
    <div
      className={`flex items-center ${compact ? 'gap-1' : 'flex-wrap gap-2'}`}
    >
      {!compact && (
        <SecondaryButton
          size="sm"
          icon="tune"
          title="Velocidad, pausa, nombre y consigna del paso"
          onClick={onOpenSettings}
        >
          Ajustes del paso
        </SecondaryButton>
      )}
      {compact ? (
        <IconButton
          icon="add"
          label="Agregar paso"
          size="sm"
          disabled={full}
          onClick={() => store().addStep()}
        />
      ) : (
        <SecondaryButton
          size="sm"
          icon="add"
          disabled={full}
          title={
            full
              ? `Hasta ${MAX_STEPS} pasos`
              : 'Agregar un paso después de este'
          }
          onClick={() => store().addStep()}
        >
          Paso
        </SecondaryButton>
      )}
      {stepMenu}
    </div>
  )

  const cards = (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      accessibility={accessibility}
      onDragEnd={handleDragEnd}
    >
      <SortableContext
        items={steps.map((step) => step.id)}
        strategy={horizontalListSortingStrategy}
      >
        <ol
          ref={rowRef}
          className="flex items-center gap-gutter-sm overflow-x-auto pb-1"
        >
          {steps.map((step, index) => (
            <StepCard
              key={step.id}
              step={step}
              index={index}
              current={index === shownStep}
            />
          ))}
        </ol>
      </SortableContext>
    </DndContext>
  )

  if (dense)
    return (
      <section
        aria-label="Pasos del ejercicio"
        className="flex items-center gap-2 rounded-md border border-dark-outline-variant bg-dark-surface-container p-1.5"
      >
        {controls}
        <div className="min-w-0 flex-1">{cards}</div>
        {actions}
      </section>
    )

  return (
    <section
      aria-label="Pasos del ejercicio"
      className={`flex flex-col border border-dark-outline-variant bg-dark-surface-container ${
        compact ? 'gap-2 rounded-md p-2' : 'gap-3 rounded-lg p-3'
      }`}
    >
      <div
        className={`flex items-center justify-between gap-gutter-sm ${compact ? '' : 'flex-wrap'}`}
      >
        {controls}
        {actions}
      </div>

      {cards}
    </section>
  )
}

/** Tarjeta de un paso: número (y "Pausa"), velocidad y nombre. Se arrastra para reordenar. */
function StepCard({ step, index, current }) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: step.id })
  const paused = step.pauseSeconds != null

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`shrink-0 ${isDragging ? 'z-10 opacity-80' : ''}`}
    >
      <button
        type="button"
        aria-current={current ? 'step' : undefined}
        onClick={() => useEditorStore.getState().setStepIndex(index)}
        className={`flex w-32 touch-manipulation flex-col gap-1 rounded-md p-2 text-left select-none focus-visible:outline-2 focus-visible:outline-dark-primary ${
          current
            ? 'border-2 border-verde-cesped bg-dark-surface-container-high'
            : 'border border-dark-outline-variant bg-dark-surface-container-low hover:border-dark-outline'
        }`}
        {...attributes}
        {...listeners}
      >
        <span className="flex items-center justify-between gap-1.5">
          <span
            className={`font-mono text-mono-sm ${
              paused
                ? 'text-naranja-accion'
                : current
                  ? 'text-dark-primary'
                  : 'text-dark-on-surface-variant'
            }`}
          >
            {/* El nombre accesible es el texto visible ("Paso 2 · Pausa 1.0x Pase al 2"), así coincide con lo que se ve. */}
            <span className="sr-only">Paso </span>
            {index + 1}
            {paused && ' · Pausa'}
          </span>
          <span className="font-mono text-label-sm text-dark-on-surface-variant">
            {index === 0 ? 'Inicio' : `${step.speed.toFixed(1)}x`}
          </span>
        </span>
        <span className="truncate font-label text-label-sm text-dark-on-surface">
          {step.name || `Paso ${index + 1}`}
        </span>
      </button>
    </li>
  )
}
