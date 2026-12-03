import { useEffect, useId, useRef, useState } from 'react'
import { BottomSheet } from '../../../components/BottomSheet'
import { GhostIconButton } from '../../../components/GhostIconButton'
import { PrimaryButton } from '../../../components/PrimaryButton'
import { SecondaryButton } from '../../../components/SecondaryButton'
import { SegmentedControl } from '../../../components/SegmentedControl'
import { toast } from '../../../lib/toast'
import { CourtThumbnail } from '../../exercises/components/CourtThumbnail'
import { COURTS, TEAM_COLORS } from '../animation'
import { useEditorStore } from '../editorStore'
import { TEMPLATES, templateElements } from '../templates'

const TEAM_OPTIONS = [
  { value: 'one', label: 'Un equipo' },
  { value: 'both', label: 'Los dos' },
]

/**
 * Plantillas para arrancar: formaciones y armados de ejercicio del deporte actual.
 * Si la pizarra ya tiene elementos, pregunta si reemplazarlos o agregar la plantilla.
 * En PC es una ventana centrada; en celular, un panel desde abajo (`compact`).
 */
export function TemplatesDialog({ open, onClose, sport, compact = false }) {
  const teams = useEditorStore((state) => state.animation.teams)
  const hasElements = useEditorStore(
    (state) => state.animation.elements.length > 0,
  )
  const [bothTeams, setBothTeams] = useState('one')
  const [chosen, setChosen] = useState(null)

  const templates = TEMPLATES[sport] ?? []
  const formations = templates.filter((item) => item.kind === 'formation')
  const drills = templates.filter((item) => item.kind === 'drill')

  function close() {
    setChosen(null)
    onClose()
  }

  function apply(template, replace) {
    useEditorStore
      .getState()
      .applyTemplate(templateElements(template, sport, bothTeams === 'both'), {
        replace,
      })
    toast.success(`Plantilla "${template.name}" en la pizarra`)
    close()
  }

  function choose(template) {
    if (hasElements) setChosen(template)
    else apply(template, false)
  }

  const content = chosen ? (
    <div className="flex flex-col gap-gutter-md">
      <p className="font-body text-body-lg text-pretty text-dark-on-surface-variant">
        La pizarra ya tiene elementos. ¿Querés reemplazarlos por la plantilla
        &quot;{chosen.name}&quot; o agregarla a lo que hay? Las flechas y las
        zonas quedan. Se puede deshacer.
      </p>
      <div className="flex flex-col-reverse gap-gutter-sm sm:flex-row sm:justify-end">
        <SecondaryButton onClick={() => setChosen(null)}>
          Volver
        </SecondaryButton>
        <SecondaryButton icon="add" onClick={() => apply(chosen, false)}>
          Agregar
        </SecondaryButton>
        <PrimaryButton icon="swap_horiz" onClick={() => apply(chosen, true)}>
          Reemplazar
        </PrimaryButton>
      </div>
    </div>
  ) : (
    <div className="flex flex-col gap-gutter-md">
      <TemplateSection
        title="Formaciones"
        action={
          <SegmentedControl
            label="Equipos de la formación"
            size="sm"
            options={TEAM_OPTIONS}
            value={bothTeams}
            onChange={setBothTeams}
          />
        }
      >
        {formations.map((template) => (
          <TemplateCard
            key={template.id}
            template={template}
            sport={sport}
            teams={teams}
            bothTeams={bothTeams === 'both'}
            onClick={() => choose(template)}
          />
        ))}
      </TemplateSection>
      <TemplateSection title="Armados de ejercicio">
        {drills.map((template) => (
          <TemplateCard
            key={template.id}
            template={template}
            sport={sport}
            teams={teams}
            onClick={() => choose(template)}
          />
        ))}
      </TemplateSection>
    </div>
  )

  const title = chosen ? 'Usar plantilla' : 'Plantillas'

  if (compact)
    return (
      <BottomSheet open={open} onClose={close} title={title}>
        {content}
      </BottomSheet>
    )
  return (
    <CenteredDialog open={open} onClose={close} title={title}>
      {content}
    </CenteredDialog>
  )
}

function TemplateSection({ title, action, children }) {
  return (
    <section className="flex flex-col gap-gutter-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-title text-title-md">{title}</h3>
        {action}
      </div>
      <div className="grid grid-cols-2 gap-gutter-sm sm:grid-cols-3">
        {children}
      </div>
    </section>
  )
}

/** Tarjeta de una plantilla: dibujo chico de la cancha con los elementos y el nombre. */
function TemplateCard({ template, sport, teams, bothTeams = false, onClick }) {
  const elements = templateElements(template, sport, bothTeams)
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex flex-col overflow-hidden rounded-md border border-dark-outline-variant bg-dark-surface-container-low text-left transition-colors duration-state-change hover:border-verde-cesped focus-visible:outline-2 focus-visible:outline-dark-primary"
    >
      <span className="relative block">
        <CourtThumbnail sport={sport} className="block h-auto w-full" />
        <TemplatePreview elements={elements} sport={sport} teams={teams} />
      </span>
      <span className="px-2.5 py-2 font-label text-label-md text-dark-on-surface">
        {template.name}
      </span>
    </button>
  )
}

// Misma caja que CourtThumbnail: la cancha ocupa de (8, 8) a (312, 162).
const BOX = { x: 8, y: 8, width: 304, height: 154 }

/** Elementos de la plantilla dibujados encima de la cancha chica. */
function TemplatePreview({ elements, sport, teams }) {
  const { length, width } = COURTS[sport]
  const toBox = ({ x, y }) => ({
    x: BOX.x + (x / length) * BOX.width,
    y: BOX.y + (y / width) * BOX.height,
  })
  return (
    <svg
      viewBox="0 0 320 170"
      className="absolute inset-0 h-full w-full"
      aria-hidden="true"
    >
      {elements.map((element, index) => {
        const { x, y } = toBox(element)
        if (element.type === 'ball')
          return <circle key={index} cx={x} cy={y} r="3" fill="#F97316" />
        if (element.type === 'cone')
          return (
            <path
              key={index}
              d={`M${x} ${y - 4.5} L${x + 4} ${y + 3.5} L${x - 4} ${y + 3.5} Z`}
              fill="#F97316"
            />
          )
        const color = TEAM_COLORS[teams[element.team].color].fill
        return element.type === 'goalkeeper' ? (
          <circle
            key={index}
            cx={x}
            cy={y}
            r="6"
            fill={color}
            stroke="#F1F5F9"
            strokeWidth="2"
          />
        ) : (
          <circle key={index} cx={x} cy={y} r="5.5" fill={color} />
        )
      })}
    </svg>
  )
}

/** Ventana centrada con título y botón de cerrar (PC). Usa <dialog>, como ConfirmDialog. */
function CenteredDialog({ open, onClose, title, children }) {
  const dialogRef = useRef(null)
  const titleId = useId()

  useEffect(() => {
    const dialog = dialogRef.current
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      onClick={(event) => {
        if (event.target === dialogRef.current) onClose()
      }}
      className="m-auto max-h-[85dvh] w-[calc(100%-2rem)] max-w-3xl rounded-xl border border-dark-outline-variant bg-dark-surface-container p-0 text-dark-on-surface backdrop:bg-black/60"
    >
      <div className="flex max-h-[85dvh] flex-col">
        <div className="flex items-center justify-between gap-2 border-b border-dark-outline-variant px-gutter-lg py-2">
          <h2 id={titleId} className="font-headline text-headline-md">
            {title}
          </h2>
          <GhostIconButton icon="close" label="Cerrar" onClick={onClose} />
        </div>
        <div className="overflow-y-auto p-gutter-lg">{children}</div>
      </div>
    </dialog>
  )
}
