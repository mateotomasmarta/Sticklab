import { GhostIconButton } from '../../../components/GhostIconButton'
import { SecondaryButton } from '../../../components/SecondaryButton'
import { toast } from '../../../lib/toast'
import { SegmentedControl } from '../../../components/SegmentedControl'
import {
  MAX_STEPS,
  MAX_TEXT_LENGTH,
  updateElement,
  ZONE_COLORS,
} from '../animation'
import {
  selectGroup,
  selectSelected,
  selectSelectedArrow,
  selectSelectedZone,
  selectStep,
  useEditorStore,
} from '../editorStore'
import { ARROW_TOOLS } from '../tools'
import { FloatingBar } from './FloatingBar'

const TYPE_LABELS = {
  player: 'Jugador',
  goalkeeper: 'Arquero',
  ball: 'Bocha',
  cone: 'Cono',
  hurdle: 'Valla',
  miniGoal: 'Mini arco',
  text: 'Texto',
}

const TEAM_OPTIONS = [
  { value: 'A', label: 'A' },
  { value: 'B', label: 'B' },
]

const ARROW_TEAM_OPTIONS = [
  { value: '', label: 'Libre' },
  { value: 'A', label: 'A' },
  { value: 'B', label: 'B' },
]

const ZONE_SHAPE_OPTIONS = [
  { value: 'rect', label: 'Rectángulo' },
  { value: 'ellipse', label: 'Elipse' },
]

const inputClass =
  'min-h-9 rounded-md border border-dark-outline-variant bg-dark-surface-container px-2.5 font-body text-body-md text-dark-on-surface placeholder:text-dark-on-surface-variant focus:border-dark-primary focus:ring-0'

const ZONE_CHOICES = [
  { value: 'start', label: 'Principio' },
  { value: 'middle', label: 'Medio' },
  { value: 'end', label: 'Final' },
  { value: 'point', label: 'Donde toqué' },
]

/**
 * Barra flotante sobre la pizarra con los datos del elemento seleccionado:
 * equipo y número (jugadores), equipo (arquero), texto del paso actual (textos), "Pasar a…" (bocha),
 * "Mover a…", "Visión" (cono de visión) y "Soltar bocha" si la tiene (jugadores y arqueros), eliminar y cerrar. Con varios elegidos, GroupBar. Mientras se elige el destino de un movimiento,
 * muestra qué tocar (y, en una zona, a qué parte va).
 * Escribir en un campo es un solo paso de deshacer (desde que se entra hasta que se sale del campo).
 */
export function SelectionBar() {
  const element = useEditorStore(selectSelected)
  const arrow = useEditorStore(selectSelectedArrow)
  const zone = useEditorStore(selectSelectedZone)
  const step = useEditorStore(selectStep)
  const picking = useEditorStore((state) => state.picking)
  const grouped = useEditorStore((state) => state.selectedIds.length > 0)
  // ¿El elemento seleccionado tiene la bocha en este paso?
  const holdsBall = useEditorStore((state) =>
    Object.values(selectStep(state).holders ?? {}).includes(state.selectedId),
  )
  const curved = useEditorStore(
    (state) =>
      state.stepIndex > 0 &&
      Boolean(selectStep(state).positions[state.selectedId]?.via),
  )
  if (picking) return <PickBar picking={picking} />
  if (grouped) return <GroupBar />
  if (arrow) return <ArrowBar arrow={arrow} />
  if (zone) return <ZoneBar zone={zone} />
  if (!element) return null

  const store = useEditorStore.getState
  const hasTeam = element.type === 'player' || element.type === 'goalkeeper'
  // Para escribir: un solo cambio en el historial mientras el campo tiene el foco.
  const live = {
    onFocus: () => store().beginChange(),
    onBlur: () => store().endChange(),
  }

  return (
    <FloatingBar label={`${TYPE_LABELS[element.type]} seleccionado`}>
      <span className="shrink-0 font-label text-label-md text-dark-on-surface-variant">
        {TYPE_LABELS[element.type]}
      </span>

      {hasTeam && (
        <SegmentedControl
          label="Equipo"
          size="sm"
          options={TEAM_OPTIONS}
          value={element.team}
          onChange={(team) => store().updateElement(element.id, { team })}
        />
      )}

      {element.type === 'player' && (
        <input
          type="number"
          inputMode="numeric"
          min={0}
          max={99}
          aria-label="Número"
          placeholder="N.º"
          value={element.number ?? ''}
          onChange={(event) => {
            const value = event.target.value
            const number = value === '' ? null : Number.parseInt(value, 10)
            store().changeLive((current) =>
              updateElement(current, element.id, { number }),
            )
          }}
          className={`${inputClass} w-16 font-mono`}
          {...live}
        />
      )}

      {element.type === 'text' && (
        <input
          type="text"
          aria-label="Texto"
          placeholder="Escribí el texto"
          maxLength={MAX_TEXT_LENGTH}
          // Recién agregado (vacío): listo para escribir.
          autoFocus={!step.texts[element.id]}
          value={step.texts[element.id] ?? ''}
          onChange={(event) =>
            store().setTextLive(element.id, event.target.value)
          }
          className={`${inputClass} w-40 sm:w-56`}
          {...live}
        />
      )}

      {element.type === 'ball' && (
        <SecondaryButton
          size="sm"
          icon="call_made"
          title="Tocá después el jugador que recibe"
          onClick={() => store().startPicking('pass')}
        >
          Pasar a…
        </SecondaryButton>
      )}
      {hasTeam && (
        <SecondaryButton
          size="sm"
          icon="directions_run"
          title="Tocá después adónde va: un cono, una zona o un punto"
          onClick={() => store().startPicking('move')}
        >
          Mover a…
        </SecondaryButton>
      )}
      {hasTeam && (
        <SecondaryButton
          size="sm"
          icon={element.vision ? 'visibility_off' : 'visibility'}
          title={
            element.vision
              ? 'Quita el cono de visión'
              : 'Muestra hacia dónde mira: se gira y se ajusta con las manijas amarillas'
          }
          onClick={() => store().toggleVision(element.id)}
        >
          {element.vision ? 'Sin visión' : 'Visión'}
        </SecondaryButton>
      )}
      {holdsBall && (
        <SecondaryButton
          size="sm"
          icon="sports_hockey"
          title="Deja de tener la bocha desde este paso"
          onClick={() => store().releaseBall(element.id)}
        >
          Soltar bocha
        </SecondaryButton>
      )}

      <div className="flex shrink-0 items-center">
        {curved && (
          <GhostIconButton
            icon="horizontal_rule"
            label="Enderezar recorrido"
            title="Enderezar recorrido"
            onClick={() => store().straightenPath(element.id)}
          />
        )}
        <GhostIconButton
          icon="delete"
          label="Eliminar"
          title="Eliminar (Supr)"
          onClick={() => store().removeSelected()}
          className="text-dark-error"
        />
        <GhostIconButton
          icon="close"
          label="Quitar selección"
          title="Quitar selección (Esc)"
          onClick={() => store().select(null)}
        />
      </div>
    </FloatingBar>
  )
}

/**
 * Barra de la selección múltiple: cuántos hay, equipo (si hay jugadores o arqueros), alinear a lo ancho o
 * a lo largo, repartir (3 o más), espejar de banda a banda o de arco a arco, duplicar, eliminar y cerrar.
 * Cada botón es un paso de deshacer.
 */
function GroupBar() {
  const store = useEditorStore.getState
  const count = useEditorStore((state) => {
    const group = selectGroup(state)
    return group.elementIds.length + group.arrowIds.length
  })
  // Los que se pueden alinear o repartir: elementos sin la bocha que lleva otro elegido.
  const movable = useEditorStore((state) => {
    const group = selectGroup(state)
    const holders = selectStep(state).holders ?? {}
    return group.elementIds.filter(
      (id) => !(holders[id] && group.elementIds.includes(holders[id])),
    ).length
  })
  // Equipo de los jugadores y arqueros elegidos: 'A', 'B', '' (mezclados) o null (no hay).
  const team = useEditorStore((state) => {
    const ids = new Set(selectGroup(state).elementIds)
    const teams = new Set(
      state.animation.elements
        .filter(
          (element) =>
            ids.has(element.id) &&
            (element.type === 'player' || element.type === 'goalkeeper'),
        )
        .map((element) => element.team),
    )
    if (teams.size === 0) return null
    return teams.size === 1 ? [...teams][0] : ''
  })

  const tools = [
    {
      icon: 'align_justify_center',
      label: 'Alinear a lo ancho',
      title:
        'Alinear en una línea a lo ancho de la cancha (como una línea de defensa)',
      onClick: () => store().alignGroup('across'),
      disabled: movable < 2,
    },
    {
      icon: 'align_vertical_center',
      label: 'Alinear a lo largo',
      title: 'Alinear en una línea a lo largo de la cancha',
      onClick: () => store().alignGroup('along'),
      disabled: movable < 2,
    },
    {
      icon: 'horizontal_distribute',
      label: 'Repartir',
      title: 'Repartir a la misma distancia (3 o más)',
      onClick: () => store().distributeGroup(),
      disabled: movable < 3,
    },
    {
      icon: 'flip',
      label: 'Espejar de banda a banda',
      title: 'Espejar de banda a banda',
      onClick: () => store().mirrorGroup('sides'),
      className: 'rotate-90',
    },
    {
      icon: 'flip',
      label: 'Espejar de arco a arco',
      title: 'Espejar de arco a arco',
      onClick: () => store().mirrorGroup('ends'),
    },
    {
      icon: 'content_copy',
      label: 'Duplicar',
      title: 'Duplicar',
      onClick: () => store().duplicateGroup(),
    },
  ]

  return (
    <FloatingBar label="Varios seleccionados">
      <span className="shrink-0 font-label text-label-md text-dark-on-surface-variant">
        {count} elegidos
      </span>

      {team !== null && (
        <SegmentedControl
          label="Equipo"
          size="sm"
          options={TEAM_OPTIONS}
          value={team}
          onChange={(value) => store().setGroupTeam(value)}
        />
      )}

      <div className="flex shrink-0 items-center">
        {tools.map((tool) => (
          <GhostIconButton
            key={tool.label}
            icon={tool.icon}
            label={tool.label}
            title={tool.title}
            onClick={tool.onClick}
            disabled={tool.disabled}
            className={tool.className ?? ''}
          />
        ))}
        <GhostIconButton
          icon="delete"
          label="Eliminar"
          title="Eliminar todos (Supr)"
          onClick={() => store().removeSelected()}
          className="text-dark-error"
        />
        <GhostIconButton
          icon="close"
          label="Quitar selección"
          title="Quitar selección (Esc)"
          onClick={() => store().select(null)}
        />
      </div>
    </FloatingBar>
  )
}

/**
 * Mientras se elige el destino de "Pasar a…" o "Mover a…": qué tocar y Cancelar (también Escape).
 * Si se tocó una zona, a qué parte de la zona va.
 */
function PickBar({ picking }) {
  const store = useEditorStore.getState
  const message =
    picking.kind === 'pass'
      ? 'Tocá el jugador que recibe (o un punto de la cancha)'
      : 'Tocá adónde va: un cono, una zona o cualquier punto'

  return (
    <FloatingBar label={picking.kind === 'pass' ? 'Pasar a' : 'Mover a'}>
      {picking.zone ? (
        <>
          <span className="shrink-0 font-label text-label-md text-dark-on-surface-variant">
            ¿A qué parte de la zona?
          </span>
          {ZONE_CHOICES.map((choice) => (
            <SecondaryButton
              key={choice.value}
              size="sm"
              onClick={() => {
                if (!store().finishZoneMove(choice.value))
                  toast.error(
                    `Ya hay ${MAX_STEPS} pasos: no se pueden agregar más.`,
                  )
              }}
            >
              {choice.label}
            </SecondaryButton>
          ))}
        </>
      ) : (
        <span
          role="status"
          className="font-label text-label-md text-dark-on-surface"
        >
          {message}
        </span>
      )}
      <GhostIconButton
        icon="close"
        label="Cancelar"
        title="Cancelar (Esc)"
        onClick={() => store().cancelPicking()}
      />
    </FloatingBar>
  )
}

/** Barra de una flecha seleccionada: tipo, equipo (salvo el tiro), enderezar, eliminar y cerrar. */
function ArrowBar({ arrow }) {
  const store = useEditorStore.getState
  return (
    <FloatingBar label="Flecha seleccionada">
      <select
        aria-label="Tipo de flecha"
        value={arrow.kind}
        onChange={(event) =>
          store().updateArrow(arrow.id, { kind: event.target.value })
        }
        className={`${inputClass} w-auto py-1 pr-8`}
      >
        {Object.entries(ARROW_TOOLS).map(([kind, item]) => (
          <option key={kind} value={kind}>
            {item.full ?? item.label}
          </option>
        ))}
      </select>

      {arrow.kind !== 'shot' && (
        <SegmentedControl
          label="Equipo"
          size="sm"
          options={ARROW_TEAM_OPTIONS}
          value={arrow.team ?? ''}
          onChange={(team) =>
            store().updateArrow(arrow.id, { team: team || null })
          }
        />
      )}

      <div className="flex shrink-0 items-center">
        {arrow.via && (
          <GhostIconButton
            icon="horizontal_rule"
            label="Enderezar"
            title="Enderezar"
            onClick={() => store().updateArrow(arrow.id, { via: null })}
          />
        )}
        <GhostIconButton
          icon="delete"
          label="Eliminar"
          title="Eliminar (Supr)"
          onClick={() => store().removeSelected()}
          className="text-dark-error"
        />
        <GhostIconButton
          icon="close"
          label="Quitar selección"
          title="Quitar selección (Esc)"
          onClick={() => store().select(null)}
        />
      </div>
    </FloatingBar>
  )
}

/** Barra de una zona seleccionada: forma, color, eliminar y cerrar. */
function ZoneBar({ zone }) {
  const store = useEditorStore.getState
  return (
    <FloatingBar label="Zona seleccionada">
      <span className="shrink-0 font-label text-label-md text-dark-on-surface-variant">
        Zona
      </span>

      <SegmentedControl
        label="Forma"
        size="sm"
        options={ZONE_SHAPE_OPTIONS}
        value={zone.shape}
        onChange={(shape) => store().updateZone(zone.id, { shape })}
      />

      <div role="group" aria-label="Color" className="flex items-center gap-1">
        {Object.entries(ZONE_COLORS).map(([key, option]) => (
          <button
            key={key}
            type="button"
            aria-pressed={zone.color === key}
            aria-label={option.label}
            title={option.label}
            onClick={() => store().updateZone(zone.id, { color: key })}
            className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-dark-surface-container-high focus-visible:outline-2 focus-visible:outline-dark-primary"
          >
            <span
              className={`h-5 w-5 rounded-full border-2 ${
                zone.color === key
                  ? 'border-dark-on-surface'
                  : 'border-transparent'
              }`}
              style={{ backgroundColor: option.fill }}
            />
          </button>
        ))}
      </div>

      <div className="flex shrink-0 items-center">
        <GhostIconButton
          icon="delete"
          label="Eliminar"
          title="Eliminar (Supr)"
          onClick={() => store().removeSelected()}
          className="text-dark-error"
        />
        <GhostIconButton
          icon="close"
          label="Quitar selección"
          title="Quitar selección (Esc)"
          onClick={() => store().select(null)}
        />
      </div>
    </FloatingBar>
  )
}
