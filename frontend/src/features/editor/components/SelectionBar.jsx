import { GhostIconButton } from '../../../components/GhostIconButton'
import { SegmentedControl } from '../../../components/SegmentedControl'
import { MAX_TEXT_LENGTH, updateElement } from '../animation'
import {
  selectSelected,
  selectSelectedArrow,
  selectStep,
  useEditorStore,
} from '../editorStore'
import { ARROW_TOOLS } from '../tools'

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

const barClass =
  'absolute top-2 left-1/2 z-10 flex w-max max-w-[calc(100%-1rem)] -translate-x-1/2 flex-wrap items-center justify-center gap-2 rounded-lg border border-dark-outline-variant bg-dark-surface-container-highest py-1.5 pr-1.5 pl-3 shadow-lg'

const inputClass =
  'min-h-9 rounded-md border border-dark-outline-variant bg-dark-surface-container px-2.5 font-body text-body-md text-dark-on-surface placeholder:text-dark-on-surface-variant focus:border-dark-primary focus:ring-0'

/**
 * Barra flotante sobre la pizarra con los datos del elemento seleccionado:
 * equipo y número (jugadores), equipo (arquero), texto del paso actual (textos), eliminar y cerrar.
 * Escribir en un campo es un solo paso de deshacer (desde que se entra hasta que se sale del campo).
 */
export function SelectionBar() {
  const element = useEditorStore(selectSelected)
  const arrow = useEditorStore(selectSelectedArrow)
  const step = useEditorStore(selectStep)
  if (arrow) return <ArrowBar arrow={arrow} />
  if (!element) return null

  const store = useEditorStore.getState
  const hasTeam = element.type === 'player' || element.type === 'goalkeeper'
  // Para escribir: un solo cambio en el historial mientras el campo tiene el foco.
  const live = {
    onFocus: () => store().beginChange(),
    onBlur: () => store().endChange(),
  }

  return (
    <div
      role="toolbar"
      aria-label={`${TYPE_LABELS[element.type]} seleccionado`}
      className={barClass}
    >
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
    </div>
  )
}

/** Barra de una flecha seleccionada: tipo, equipo (salvo el tiro), enderezar, eliminar y cerrar. */
function ArrowBar({ arrow }) {
  const store = useEditorStore.getState
  return (
    <div role="toolbar" aria-label="Flecha seleccionada" className={barClass}>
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
    </div>
  )
}
