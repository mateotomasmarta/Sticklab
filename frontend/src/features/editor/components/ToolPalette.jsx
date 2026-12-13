import { useRef, useState } from 'react'
import { Icon } from '../../../components/Icon'
import { Menu, MenuItem } from '../../../components/Menu'
import { toast } from '../../../lib/toast'
import { TEAM_COLORS, TEAMS, teamColorsConfusable } from '../animation'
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
 * `layout`:
 * - 'grid' (PC): grilla de dos columnas con nombres y una sección de flechas.
 * - 'row' (celular parado): una fila que se desliza de costado; los colores quedan fijos a la derecha.
 * - 'column' (celular acostado): una columna angosta de íconos que se desliza; colores abajo.
 */
export function ToolPalette({ boardRef, layout = 'grid' }) {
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

  const toolProps = (toolKey) => ({
    type: 'button',
    'aria-pressed': tool === toolKey,
    onClick: () => onClick(toolKey),
    onPointerDown: (event) => onPointerDown(event, toolKey),
    onPointerMove,
    onPointerUp,
    onPointerCancel: () => {
      drag.current = null
      setGhost(null)
    },
  })
  const pressed = (active) =>
    active
      ? 'border-verde-cesped bg-dark-surface-container-high'
      : 'border-dark-outline-variant hover:bg-dark-surface-container-high'
  const base =
    'flex items-center rounded-md border font-label text-dark-on-surface transition-colors duration-state-change select-none focus-visible:outline-2 focus-visible:outline-dark-primary'

  const ghostIcon = ghost && (
    <div
      className="pointer-events-none fixed z-50 -translate-x-1/2 -translate-y-1/2 opacity-80"
      style={{ left: ghost.x, top: ghost.y }}
      aria-hidden="true"
    >
      <ToolIcon toolKey={ghost.toolKey} teams={teams} large />
    </div>
  )

  if (layout !== 'grid') {
    const row = layout === 'row'
    // En la fila, el dedo desliza de costado (y arrastra hacia la cancha, arriba);
    // en la columna, desliza hacia arriba y abajo (y arrastra hacia la derecha).
    const button = row
      ? `${base} min-h-14 w-[4.5rem] shrink-0 touch-pan-x flex-col justify-center gap-1 px-1 py-1.5 text-label-sm`
      : `${base} h-12 w-12 shrink-0 touch-pan-y justify-center`
    const divider = row
      ? 'mx-0.5 w-px shrink-0 self-stretch bg-dark-outline-variant'
      : 'my-0.5 h-px w-8 shrink-0 self-center bg-dark-outline-variant'
    return (
      <div
        className={`flex min-h-0 gap-2 ${row ? 'items-center' : 'h-full flex-col'}`}
      >
        <div
          className={`flex min-h-0 min-w-0 flex-1 gap-1.5 ${row ? 'overflow-x-auto pb-1' : 'flex-col items-center overflow-y-auto'}`}
        >
          {Object.entries(TOOLS).map(([toolKey, item]) => (
            <button
              key={toolKey}
              {...toolProps(toolKey)}
              aria-label={item.label}
              title={item.label}
              className={`${button} ${pressed(tool === toolKey)}`}
            >
              <ToolIcon toolKey={toolKey} teams={teams} />
              {row && (
                <span className="max-w-full truncate">
                  {item.short ?? item.label}
                </span>
              )}
            </button>
          ))}
          <span className={divider} aria-hidden="true" />
          {Object.entries(ARROW_TOOLS).map(([kind, item]) => (
            <button
              key={kind}
              type="button"
              aria-pressed={tool === kind}
              aria-label={item.full ?? item.label}
              title={item.full ?? item.label}
              onClick={() => useEditorStore.getState().setTool(kind)}
              className={`${button} ${pressed(tool === kind)}`}
            >
              <ArrowIcon kind={kind} className={row ? 'w-12' : 'w-9'} />
              {row && <span className="max-w-full truncate">{item.short}</span>}
            </button>
          ))}
        </div>
        <div
          className={`flex shrink-0 gap-1.5 ${row ? 'flex-col' : 'flex-col items-center'}`}
        >
          {TEAMS.map((team) => (
            <TeamColorPicker
              key={team}
              team={team}
              color={teams[team].color}
              small={row}
              menuClassName={
                row
                  ? 'bottom-full right-0 mb-1 w-44'
                  : 'bottom-0 left-full ml-1 w-44'
              }
            />
          ))}
        </div>
        {ghostIcon}
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-gutter-sm">
      <div className="grid grid-cols-2 gap-gutter-sm">
        {Object.entries(TOOLS).map(([toolKey, item]) => (
          <button
            key={toolKey}
            {...toolProps(toolKey)}
            className={`${base} min-h-12 touch-none gap-2 px-2.5 py-2 text-label-md ${pressed(tool === toolKey)}`}
          >
            <ToolIcon toolKey={toolKey} teams={teams} />
            {item.short ? (
              // Nombre corto a la vista ("Recta"); el lector de pantalla dice el completo.
              <span className="truncate" title={item.label}>
                <span className="sr-only">Línea </span>
                {item.short}
              </span>
            ) : (
              <span className="truncate">{item.label}</span>
            )}
          </button>
        ))}
      </div>

      <div className="flex flex-col gap-gutter-sm">
        <span className="font-label text-label-md text-dark-on-surface-variant">
          Flechas
        </span>
        <div className="grid grid-cols-1 gap-gutter-sm">
          {Object.entries(ARROW_TOOLS).map(([kind, item]) => (
            <button
              key={kind}
              type="button"
              aria-pressed={tool === kind}
              aria-label={item.full ?? item.label}
              title={item.full ?? item.label}
              onClick={() => useEditorStore.getState().setTool(kind)}
              className={`${base} min-h-11 justify-between gap-2 px-3 py-2 text-label-md ${pressed(tool === kind)}`}
            >
              <span className="truncate">{item.label}</span>
              <ArrowIcon kind={kind} />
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

      {ghostIcon}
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
function ArrowIcon({ kind, className = 'w-12' }) {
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
      className={`h-3 shrink-0 ${className}`}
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

/** Cambia el color de un equipo y avisa si queda difícil de distinguir del otro. */
function chooseTeamColor(team, color) {
  const store = useEditorStore.getState()
  store.setTeamColor(team, color)
  const other = store.animation.teams[team === 'A' ? 'B' : 'A'].color
  if (teamColorsConfusable(color, other))
    toast.info(
      color === other
        ? 'Los dos equipos quedaron del mismo color.'
        : `${TEAM_COLORS[color].label} y ${TEAM_COLORS[other].label.toLowerCase()} se confunden con daltonismo o al sol. Probá con colores más distintos, como granate y blanco.`,
    )
}

/** Circulito con el color de un equipo que abre la paleta. */
function TeamColorPicker({
  team,
  color,
  menuClassName = 'bottom-full left-0 mb-1 w-44',
  small = false,
}) {
  return (
    <Menu
      menuClassName={menuClassName}
      renderTrigger={({ toggle, triggerProps }) => (
        <button
          type="button"
          onClick={toggle}
          aria-label={`Color del Equipo ${team}: ${TEAM_COLORS[color].label}`}
          className={`flex items-center gap-1.5 rounded-full border border-dark-outline-variant px-2 font-label text-label-sm text-dark-on-surface hover:bg-dark-surface-container-high ${small ? 'min-h-7' : 'min-h-9 pointer-coarse:min-h-11'}`}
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
        <MenuItem key={key} onClick={() => chooseTeamColor(team, key)}>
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
