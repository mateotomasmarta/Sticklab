import { labelClasses } from '../../../components/fieldStyles'
import { NumberField } from '../../../components/NumberField'
import { SegmentedControl } from '../../../components/SegmentedControl'
import { SelectField } from '../../../components/SelectField'
import { TextArea } from '../../../components/TextArea'
import { TextField } from '../../../components/TextField'
import { CATEGORIES, OBJECTIVES, SPORTS, toOptions } from '../labels'
import { DESCRIPTION_MAX_LENGTH } from '../sheet'

const sportOptions = toOptions(SPORTS)

/**
 * Campos de la ficha técnica (Stitch: panel "Ficha técnica" del editor), en tamaño compacto:
 * título, deporte (Césped / Patines), objetivo, categoría, duración y descripción.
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
