import { labelClasses } from '../../../components/fieldStyles'
import { NumberField } from '../../../components/NumberField'
import { SegmentedControl } from '../../../components/SegmentedControl'
import { SelectField } from '../../../components/SelectField'
import { TextArea } from '../../../components/TextArea'
import { TextField } from '../../../components/TextField'
import { ELEMENT_SIZES, FRAMINGS } from '../../editor/animation'
import { CATEGORIES, OBJECTIVES, SPORTS, toOptions } from '../labels'
import { DESCRIPTION_MAX_LENGTH } from '../sheet'

const sportOptions = toOptions(SPORTS)

const sizeOptions = Object.entries(ELEMENT_SIZES).map(([value, { label }]) => ({
  value,
  label,
}))

/** Encuadres de la cancha que tiene el deporte (en patines no hay línea de 23). */
function framingOptions(sport) {
  return Object.entries(FRAMINGS)
    .filter(([, framing]) => framing.sports.includes(sport))
    .map(([value, { label }]) => ({ value, label }))
}

/**
 * Campos de la ficha técnica (Stitch: panel "Ficha técnica" del editor), en tamaño compacto:
 * título, deporte (Césped / Patines), cancha (qué parte se ve), tamaño de jugadores y bocha, objetivo,
 * categoría, duración y descripción.
 * Props: `sheet` (ver sheet.js), `framing` y `elementSize` (de la animación), `errors` (campo → mensaje) y
 * `onChange(campo, valor)` (también con 'framing' y 'elementSize').
 */
export function ExerciseSheetFields({
  sheet,
  framing,
  elementSize,
  errors,
  onChange,
}) {
  const bind = (field) => ({
    value: sheet[field],
    onChange: (event) => onChange(field, event.target.value),
    error: errors[field],
    size: 'sm',
  })

  return (
    <div className="flex flex-col gap-gutter-md">
      <TextField label="Título" maxLength={150} {...bind('title')} />

      <div className="flex flex-col gap-1">
        <span className={labelClasses.sm}>Deporte</span>
        <SegmentedControl
          label="Deporte"
          size="sm"
          fullWidth
          options={sportOptions}
          value={sheet.sport}
          onChange={(sport) => onChange('sport', sport)}
        />
      </div>

      <div className="flex flex-col gap-1">
        <span className={labelClasses.sm}>Cancha</span>
        <SegmentedControl
          label="Cancha"
          size="sm"
          fullWidth
          options={framingOptions(sheet.sport)}
          value={framing}
          onChange={(value) => onChange('framing', value)}
        />
      </div>

      <div className="flex flex-col gap-1">
        <span className={labelClasses.sm}>Tamaño de jugadores y bocha</span>
        <SegmentedControl
          label="Tamaño de jugadores y bocha"
          size="sm"
          fullWidth
          options={sizeOptions}
          value={elementSize}
          onChange={(value) => onChange('elementSize', value)}
        />
      </div>

      <div className="grid grid-cols-2 gap-gutter-sm">
        <SelectField
          label="Objetivo"
          placeholder="Sin definir"
          options={toOptions(OBJECTIVES)}
          {...bind('objective')}
        />
        <SelectField
          label="Categoría"
          placeholder="Sin definir"
          options={toOptions(CATEGORIES)}
          {...bind('category')}
        />
      </div>

      <NumberField
        label="Duración (min)"
        min={1}
        max={240}
        {...bind('durationMinutes')}
      />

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
