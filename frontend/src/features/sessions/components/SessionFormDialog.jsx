import { useState } from 'react'
import { BottomSheet } from '../../../components/BottomSheet'
import { Dialog } from '../../../components/Dialog'
import { PrimaryButton } from '../../../components/PrimaryButton'
import { SecondaryButton } from '../../../components/SecondaryButton'
import { SelectField } from '../../../components/SelectField'
import { TextField } from '../../../components/TextField'
import { CATEGORIES, SPORTS, toOptions } from '../../exercises/labels'
import {
  TITLE_MAX_LENGTH,
  formFromSession,
  formToFields,
  validateForm,
} from '../sessionForm'

/**
 * Datos de una sesión: título (obligatorio), fecha, deporte y categoría.
 * Sirve para crear una sesión nueva (sin `session`) y para editar una.
 * `onSubmit(campos)` recibe los datos listos para la API. En celular es un panel desde abajo (`compact`).
 */
export function SessionFormDialog({
  open,
  session,
  compact = false,
  loading = false,
  onSubmit,
  onClose,
}) {
  const title = session ? 'Editar sesión' : 'Nueva sesión'
  const Container = compact ? BottomSheet : Dialog

  return (
    <Container open={open} onClose={onClose} title={title} className="max-w-lg">
      {/* Se vuelve a montar al abrir, así arranca con los datos de la sesión. */}
      {open && (
        <SessionForm
          session={session}
          loading={loading}
          onSubmit={onSubmit}
          onClose={onClose}
        />
      )}
    </Container>
  )
}

function SessionForm({ session, loading, onSubmit, onClose }) {
  const [form, setForm] = useState(() => formFromSession(session))
  const [errors, setErrors] = useState({})

  function set(name, value) {
    setForm((current) => ({ ...current, [name]: value }))
    if (errors[name]) setErrors((current) => ({ ...current, [name]: null }))
  }

  function handleSubmit(event) {
    event.preventDefault()
    const found = validateForm(form)
    setErrors(found)
    if (Object.keys(found).length === 0) onSubmit(formToFields(form))
  }

  return (
    <form
      noValidate
      onSubmit={handleSubmit}
      className="flex flex-col gap-gutter-md"
    >
      <TextField
        label="Título"
        placeholder="Ej.: Martes — Presión y transición"
        value={form.title}
        maxLength={TITLE_MAX_LENGTH}
        error={errors.title}
        autoFocus
        onChange={(event) => set('title', event.target.value)}
      />
      <TextField
        label="Fecha"
        type="date"
        value={form.date}
        onChange={(event) => set('date', event.target.value)}
      />
      <div className="grid grid-cols-1 gap-gutter-md sm:grid-cols-2">
        <SelectField
          label="Deporte"
          placeholder="Sin definir"
          options={toOptions(SPORTS)}
          value={form.sport}
          onChange={(event) => set('sport', event.target.value)}
        />
        <SelectField
          label="Categoría"
          placeholder="Sin definir"
          options={toOptions(CATEGORIES)}
          value={form.category}
          onChange={(event) => set('category', event.target.value)}
        />
      </div>
      <div className="flex flex-col-reverse gap-gutter-sm pt-gutter-sm sm:flex-row sm:justify-end">
        <SecondaryButton onClick={onClose} disabled={loading}>
          Cancelar
        </SecondaryButton>
        <PrimaryButton type="submit" loading={loading}>
          {session ? 'Guardar' : 'Crear sesión'}
        </PrimaryButton>
      </div>
    </form>
  )
}
