import { labelClasses } from '../../../components/fieldStyles'
import { NumberField } from '../../../components/NumberField'
import { SegmentedControl } from '../../../components/SegmentedControl'
import { SelectField } from '../../../components/SelectField'
import { TextArea } from '../../../components/TextArea'
import { TextField } from '../../../components/TextField'
import {
  CUSTOM_SIZE,
  ELEMENT_SIZES,
  elementSizeFactor,
  FRAMINGS,
} from '../../editor/animation'
import { CATEGORIES, objectiveOptions, SPORTS, toOptions } from '../labels'
import { DESCRIPTION_MAX_LENGTH } from '../sheet'

const sportOptions = toOptions(SPORTS)

const sizeOptions = [
  ...Object.entries(ELEMENT_SIZES).map(([value, { label }]) => ({
    value,
    label,
  })),
  // Con guion opcional: en el panel angosto se corta en dos renglones.
  { value: 'custom', label: 'Persona­lizado' },
]

/** Encuadres de la cancha que tiene el deporte (en patines no hay línea de 23). */
function framingOptions(sport) {
  return Object.entries(FRAMINGS)
    .filter(([, framing]) => framing.sports.includes(sport))
    .map(([value, { label }]) => ({ value, label }))
}

/**
 * Ajustes de la pizarra (sección "Pizarra" del panel del editor): deporte (Césped / Patines), cancha (qué
 * parte se ve) y tamaño de jugadores y bocha (Chico, Mediano, Grande o Personalizado con una barra).
 * Props: `sport` (de la ficha), `framing` y `elementSize` (de la animación) y `onChange(campo, valor)` con
 * 'sport', 'framing', 'elementSize' (clave o número) y, para la barra, 'elementSizeStart', 'elementSizeLive'
 * y 'elementSizeEnd' (deslizar es un solo paso de deshacer).
 */
export function BoardSettingsFields({ sport, framing, elementSize, onChange }) {
  const custom = typeof elementSize === 'number'
  return (
    <div className="flex flex-col gap-gutter-md">
      <Segmented
        label="Deporte"
        options={sportOptions}
        value={sport}
        onChange={(value) => onChange('sport', value)}
      />
      <Segmented
        label="Cancha"
        options={framingOptions(sport)}
        value={framing}
        onChange={(value) => onChange('framing', value)}
      />
      <div className="flex flex-col gap-2">
        <Segmented
          label="Tamaño de jugadores y bocha"
          options={sizeOptions}
          value={custom ? 'custom' : elementSize}
          // Personalizado arranca en el tamaño que se ve.
          onChange={(value) =>
            onChange(
              'elementSize',
              value === 'custom' ? elementSizeFactor(elementSize) : value,
            )
          }
        />
        {custom && (
          <label className="flex items-center gap-3">
            <span className="sr-only">Tamaño personalizado</span>
            <input
              type="range"
              min={CUSTOM_SIZE.min}
              max={CUSTOM_SIZE.max}
              step={CUSTOM_SIZE.step}
              value={elementSize}
              onFocus={() => onChange('elementSizeStart')}
              onBlur={() => onChange('elementSizeEnd')}
              onChange={(event) =>
                onChange('elementSizeLive', Number(event.target.value))
              }
              className="h-2 min-w-0 flex-1 cursor-pointer accent-verde-cesped"
            />
            <span className="w-11 shrink-0 text-right font-mono text-label-md text-dark-on-surface">
              {Math.round(elementSize * 100)} %
            </span>
          </label>
        )}
      </div>
    </div>
  )
}

function Segmented({ label, ...props }) {
  return (
    <div className="flex flex-col gap-1">
      <span className={labelClasses.sm}>{label}</span>
      <SegmentedControl label={label} size="sm" fullWidth {...props} />
    </div>
  )
}

/**
 * Campos de la ficha técnica (Stitch: panel "Ficha técnica" del editor), en tamaño compacto:
 * título, objetivo (agrupado, a todo el ancho), categoría, duración y descripción.
 * Props: `sheet` (ver sheet.js), `errors` (campo → mensaje) y `onChange(campo, valor)`.
 */
export function ExerciseSheetFields({ sheet, errors, onChange }) {
  const bind = (field) => ({
    value: sheet[field],
    onChange: (event) => onChange(field, event.target.value),
    error: errors[field],
    size: 'sm',
  })

  return (
    <div className="flex flex-col gap-gutter-md">
      <TextField label="Título" maxLength={150} {...bind('title')} />

      <SelectField
        label="Objetivo"
        placeholder="Sin definir"
        options={objectiveOptions}
        {...bind('objective')}
      />

      <div className="grid grid-cols-2 gap-gutter-sm">
        <SelectField
          label="Categoría"
          placeholder="Sin definir"
          options={toOptions(CATEGORIES)}
          {...bind('category')}
        />
        <NumberField
          label="Duración (min)"
          min={1}
          max={240}
          {...bind('durationMinutes')}
        />
      </div>

      <TextArea
        label="Descripción"
        rows={5}
        maxLength={DESCRIPTION_MAX_LENGTH}
        placeholder="Ej: Rondo 4 contra 2: el que pierde la bocha pasa al medio. Materiales: 8 conos y 4 pecheras."
        {...bind('description')}
      />
    </div>
  )
}
