// Pasa lo que armó el asistente a la ficha y la pizarra del editor, con los mismos controles que un
// ejercicio guardado (parseAnimation descarta lo inválido y completa lo que falta).

import { parseAnimation } from '../editor/animation'
import { CATEGORIES, OBJECTIVES, SPORTS } from '../exercises/labels'
import { DESCRIPTION_MAX_LENGTH } from '../exercises/sheet'

/**
 * `result`: { sheet, animation } que devolvió el asistente. `current`: { sheet, animation } del editor.
 * Lo que el asistente no mandó queda como estaba; lo que mandó mal queda vacío.
 */
export function fromAssistant(result, current) {
  const raw = isObject(result.sheet) ? result.sheet : {}
  // El deporte solo cambia al traer un ejercicio guardado de otro deporte.
  const sport = SPORTS[raw.sport] ? raw.sport : current.sheet.sport
  const pick = (field, valid, toText = String) => {
    const value = raw[field]
    if (value === undefined) return current.sheet[field]
    return value !== null && valid(value) ? toText(value) : ''
  }

  const sheet = {
    title: pick(
      'title',
      (v) => typeof v === 'string',
      (v) => v.trim().slice(0, 150),
    ),
    sport,
    objective: pick('objective', (v) => v in OBJECTIVES),
    category: pick('category', (v) => v in CATEGORIES),
    durationMinutes: pick(
      'durationMinutes',
      (v) => Number.isInteger(v) && v >= 1 && v <= 240,
    ),
    description: pick(
      'description',
      (v) => typeof v === 'string',
      (v) => v.trim().slice(0, DESCRIPTION_MAX_LENGTH),
    ),
  }

  const data = isObject(result.animation) ? result.animation : {}
  const { framing, elementSize, teams } = current.animation
  const animation = parseAnimation(
    {
      framing,
      elementSize,
      teams,
      ...data,
      // Zonas y líneas sin id se perderían: se les pone uno.
      zones: withIds(data.zones, 'z'),
      lines: withIds(data.lines, 'l'),
    },
    sport,
  )
  return { sheet, animation }
}

function withIds(list, prefix) {
  if (!Array.isArray(list)) return list
  return list.map((item, index) =>
    isObject(item) && typeof item.id !== 'string'
      ? { ...item, id: `${prefix}-ia-${index}` }
      : item,
  )
}

function isObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}
