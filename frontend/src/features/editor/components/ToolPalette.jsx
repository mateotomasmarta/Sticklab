import { useRef, useState } from 'react'
import { Icon } from '../../../components/Icon'
import { Menu, MenuItem } from '../../../components/Menu'
import { TEAM_COLORS, TEAMS } from '../animation'
import { useEditorStore } from '../editorStore'
import { ARROW_TOOLS, TOOLS } from '../tools'

const DRAG_DISTANCE = 6

/**
 * Botones de herramientas de la pizarra.
 * - Tocar una herramienta la deja elegida: cada toque en la cancha agrega ese elemento
 *   (hasta elegir otra o "Mover").
 * - Arrastrar una herramienta hasta la cancha agrega el elemento donde se suelta.
 * - Las flechas (pase, conducción, desplazamiento, tiro) se eligen y se dibujan arrastrando en la cancha.
 * `boardRef`: la pizarra (para pasar el punto donde se suelta a metros).
 * `compact`: versión del cajón de celular (4 columnas, botones más bajos).
 */
export function ToolPalette({ boardRef, compact = false }) {
  const tool = useEditorStore((state) => state.tool)
  const teams = useEditorStore((state) => state.animation.teams)
  const [ghost, setGhost] = useState(null)
  const drag = useRef(null)

  function onPointerDown(event, toolKey) {
    // Mover y Zona no se arrastran: la zona se dibuja arrastrando en la cancha.
    if (!TOOLS[toolKey].element || event.button !== 0) return
    event.currentTarget.setPointerCapture(event.pointerId)
    drag.current = { toolKey, x: event.clientX, y: event.clientY, moved: false }
  }

  function onPointerMove(event) {
    const current = drag.current
    if (!current) return
    if (
      !current.moved &&
      Math.hypot(event.clientX - current.x, event.clientY - current.y) <
        DRAG_DISTANCE
    )
      return
    current.moved = true
    setGhost({ toolKey: current.toolKey, x: event.clientX, y: event.clientY })
  }

  function onPointerUp(event) {
    const current = drag.current
    if (!current) return
    if (current.moved) {
      const position = boardRef.current?.clientToWorld(
        event.clientX,
        event.clientY,
      )
      if (position)
        useEditorStore.getState().addFromTool(current.toolKey, position)
    }
    setGhost(null)
    // Si se arrastró, el click que sigue no tiene que elegir la herramienta.
    drag.current = current.moved ? { ignoreClick: true } : null
  }

  function onClick(toolKey) {
    if (drag.current?.ignoreClick) {
      drag.current = null
      return
    }
    drag.current = null
    useEditorStore.getState().setTool(toolKey)
  }

  return (
    <div className="flex flex-col gap-gutter-sm">
      <div
        className={`grid gap-gutter-sm ${compact ? 'grid-cols-4' : 'grid-cols-2'}`}
      >
        {Object.entries(TOOLS).map(([toolKey, item]) => (
          <button
            key={toolKey}
            type="button"
            aria-pressed={tool === toolKey}
            onClick={() => onClick(toolKey)}
            onPointerDown={(event) => onPointerDown(event, toolKey)}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={() => {
              drag.current = null
              setGhost(null)
            }}
            className={`flex touch-none items-center rounded-md border font-label text-dark-on-surface transition-colors duration-state-change select-none focus-visible:outline-2 focus-visible:outline-dark-primary ${
              compact
                ? 'min-h-11 flex-col justify-center gap-0.5 px-1 py-1.5 text-label-sm'
                : 'min-h-12 gap-2 px-2.5 py-2 text-label-md'
            } ${
              tool === toolKey
                ? 'border-verde-cesped bg-dark-surface-container-high'
                : 'border-dark-outline-variant hover:bg-dark-surface-container-high'
            }`}
          >
            <ToolIcon toolKey={toolKey} teams={teams} />
            <span className="truncate">{item.label}</span>
          </button>
        ))}
      </div>

      <div className="flex flex-col gap-gutter-sm">
        {!compact && (
          <span className="font-label text-label-md text-dark-on-surface-variant">
            Flechas
          </span>
        )}
        <div
          className={`grid gap-gutter-sm ${compact ? 'grid-cols-4' : 'grid-cols-1'}`}
        >
          {Object.entries(ARROW_TOOLS).map(([kind, item]) => (
            <button
              key={kind}
              type="button"
              aria-pressed={tool === kind}
              aria-label={item.full ?? item.label}
              title={item.full ?? item.label}
              onClick={() => useEditorStore.getState().setTool(kind)}
              className={`flex items-center rounded-md border font-label text-dark-on-surface transition-colors duration-state-change select-none focus-visible:outline-2 focus-visible:outline-dark-primary ${
                compact
                  ? 'min-h-11 flex-col justify-center gap-1 px-1 py-1.5 text-label-sm'
                  : 'min-h-11 justify-between gap-2 px-3 py-2 text-label-md'
              } ${
                tool === kind
                  ? 'border-verde-cesped bg-dark-surface-container-high'
                  : 'border-dark-outline-variant hover:bg-dark-surface-container-high'
              }`}
            >
              {!compact && <span className="truncate">{item.label}</span>}
              <ArrowIcon kind={kind} />
              {compact && <span className="truncate">{item.short}</span>}
            </button>
          ))}
        </div>
      </div>

      <div className="flex items-center gap-2">
        <span className="font-label text-label-sm text-dark-on-surface-variant">
          Colores
        </span>
        {TEAMS.map((team) => (
          <TeamColorPicker key={team} team={team} color={teams[team].color} />
        ))}
      </div>

      {ghost && (
        <div
          className="pointer-events-none fixed z-50 -translate-x-1/2 -translate-y-1/2 opacity-80"
          style={{ left: ghost.x, top: ghost.y }}
          aria-hidden="true"
        >
          <ToolIcon toolKey={ghost.toolKey} teams={teams} large />
        </div>
      )}
    </div>
  )
}

/** Ícono de una herramienta: los equipos con su color y letra; la bocha, un círculo naranja. */
function ToolIcon({ toolKey, teams, large = false }) {
  const box = large ? 'h-9 w-9' : 'h-5 w-5'
  const element = TOOLS[toolKey].element

  if (element?.type === 'player') {
    const color = TEAM_COLORS[teams[element.team].color]
    return (
      <span
        className={`${box} flex shrink-0 items-center justify-center rounded-full border-2 border-dark-on-surface font-mono text-mono-sm`}
        style={{ backgroundColor: color.fill, color: color.text }}
      >
        {element.team}
      </span>
    )
  }
  if (toolKey === 'ball') {
    return (
      <span className={`${box} flex shrink-0 items-center justify-center`}>
        <span
          className={`${large ? 'h-4 w-4' : 'h-3 w-3'} rounded-full border-2 border-white bg-naranja-accion`}
        />
      </span>
    )
  }
  return (
    <Icon
      name={TOOLS[toolKey].icon}
      className={`${large ? 'text-[32px]' : 'text-[20px]'} shrink-0 ${element ? 'text-dark-on-surface-variant' : ''}`}
    />
  )
}

/** Dibujito del trazo de cada flecha (como en Stitch). */
function ArrowIcon({ kind }) {
  const head = (color, width = 2) => (
    <path
      d="M38 2 L44 6 L38 10"
      stroke={color}
      strokeWidth={width}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  )
  return (
    <svg
      viewBox="0 0 48 12"
      className="h-3 w-12 shrink-0"
      fill="none"
      aria-hidden="true"
    >
      {kind === 'pass' && (
        <>
          <line x1="2" y1="6" x2="42" y2="6" stroke="#DEE4DB" strokeWidth="2" />
          {head('#DEE4DB')}
        </>
      )}
      {kind === 'dribble' && (
        <>
          <path
            d="M2 6 Q8 1 14 6 T26 6 T38 6 L43 6"
            stroke="#6ADD8D"
            strokeWidth="2"
          />
          {head('#6ADD8D')}
        </>
      )}
      {kind === 'run' && (
        <>
          <line
            x1="2"
            y1="6"
            x2="42"
            y2="6"
            stroke="#BDCABC"
            strokeWidth="2"
            strokeDasharray="4 3"
          />
          {head('#BDCABC')}
        </>
      )}
      {kind === 'shot' && (
        <>
          <line x1="2" y1="6" x2="42" y2="6" stroke="#F97316" strokeWidth="3" />
          {head('#F97316', 2.5)}
        </>
      )}
    </svg>
  )
}

/** Circulito con el color de un equipo que abre la paleta. */
function TeamColorPicker({ team, color }) {
  return (
    <Menu
      menuClassName="bottom-full left-0 mb-1 w-44"
      renderTrigger={({ toggle, triggerProps }) => (
        <button
          type="button"
          onClick={toggle}
          aria-label={`Color del Equipo ${team}: ${TEAM_COLORS[color].label}`}
          className="flex min-h-9 items-center gap-1.5 rounded-full border border-dark-outline-variant px-2 font-label text-label-sm text-dark-on-surface hover:bg-dark-surface-container-high"
          {...triggerProps}
        >
          <span
            className="h-4 w-4 rounded-full border border-dark-on-surface"
            style={{ backgroundColor: TEAM_COLORS[color].fill }}
          />
          {team}
        </button>
      )}
    >
      {Object.entries(TEAM_COLORS).map(([key, option]) => (
        <MenuItem
          key={key}
          onClick={() => useEditorStore.getState().setTeamColor(team, key)}
        >
          <span className="flex items-center gap-2">
            <span
              className="h-4 w-4 rounded-full border border-dark-on-surface"
              style={{ backgroundColor: option.fill }}
            />
            {option.label}
            {key === color && (
              <Icon name="check" className="ml-auto text-[18px]" />
            )}
          </span>
        </MenuItem>
      ))}
    </Menu>
  )
}
