import { NumberField } from '../../../components/NumberField'
import { SelectField } from '../../../components/SelectField'
import { TextArea } from '../../../components/TextArea'
import { TextField } from '../../../components/TextField'
import { CATEGORIES, INTENSITIES, OBJECTIVES, toOptions } from '../labels'

/**
 * Campos de la ficha técnica (Stitch: panel "Ficha técnica" del editor), en tamaño compacto.
 * El deporte no está acá: se elige con Césped / Patines en la barra del editor.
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

      <div className="grid grid-cols-2 gap-gutter-sm">
        <NumberField label="Jugadores" min={1} max={50} {...bind('players')} />
        <NumberField
          label="Duración (min)"
          min={1}
          max={240}
          {...bind('durationMinutes')}
        />
      </div>

      <SelectField
        label="Intensidad"
        placeholder="Sin definir"
        options={toOptions(INTENSITIES)}
        {...bind('intensity')}
      />

      <TextArea
        label="Materiales"
        rows={3}
        maxLength={1000}
        placeholder="Ej: 8 conos, 12 bochas, 4 pecheras."
        {...bind('materials')}
      />
    </div>
  )
}
