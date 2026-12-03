import { useState } from 'react'
import { AccentButton } from '../components/AccentButton'
import { Avatar } from '../components/Avatar'
import { Callout } from '../components/Callout'
import { Card } from '../components/Card'
import { FilterChip } from '../components/FilterChip'
import { GhostIconButton } from '../components/GhostIconButton'
import { IconButton } from '../components/IconButton'
import { Menu, MenuDivider, MenuItem } from '../components/Menu'
import { NumberField } from '../components/NumberField'
import { PlayButton } from '../components/PlayButton'
import { PrimaryButton } from '../components/PrimaryButton'
import { RoundButton } from '../components/RoundButton'
import { SearchField } from '../components/SearchField'
import { SecondaryButton } from '../components/SecondaryButton'
import { SegmentedControl } from '../components/SegmentedControl'
import { SelectField } from '../components/SelectField'
import { Tag } from '../components/Tag'
import { TextArea } from '../components/TextArea'
import { TextField } from '../components/TextField'

/**
 * Catálogo de los componentes base con sus variantes y estados.
 * Solo existe en desarrollo: http://localhost:5173/componentes (no se incluye en el build de producción).
 */
export function ComponentsPage() {
  const [court, setCourt] = useState('FIELD')
  const [mode, setMode] = useState('video')
  const [sport, setSport] = useState('')
  const [playing, setPlaying] = useState(false)

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-section p-page-margin">
      <header className="flex flex-col gap-1">
        <h1 className="font-display text-display-lg-mobile sm:text-display-lg">
          Componentes
        </h1>
        <p className="font-body text-body-md text-dark-on-surface-variant">
          Catálogo de desarrollo (no existe en producción). Todo está en
          src/components/.
        </p>
      </header>

      <Section title="Botones con texto" note="md 48px y sm 40px">
        <Row>
          <PrimaryButton icon="save">Guardar</PrimaryButton>
          <AccentButton icon="add">Nuevo ejercicio</AccentButton>
          <SecondaryButton icon="assignment">Ficha</SecondaryButton>
          <PrimaryButton loading>Guardando</PrimaryButton>
          <SecondaryButton disabled>Deshabilitado</SecondaryButton>
        </Row>
        <Row>
          <PrimaryButton size="sm" icon="add">
            Paso
          </PrimaryButton>
          <AccentButton size="sm" icon="add">
            Nuevo
          </AccentButton>
          <SecondaryButton size="sm" icon="ios_share">
            Exportar
          </SecondaryButton>
          <SecondaryButton size="sm" to="/biblioteca" icon="arrow_back">
            Link a la biblioteca
          </SecondaryButton>
        </Row>
      </Section>

      <Section title="Botones de solo ícono" note="sm 36px, md 40px y lg 44px">
        <Row>
          <IconButton icon="undo" label="Deshacer" size="sm" />
          <IconButton icon="redo" label="Rehacer" />
          <IconButton icon="arrow_back" label="Volver" size="lg" />
          <GhostIconButton icon="close" label="Cerrar" size="sm" />
          <GhostIconButton icon="more_vert" label="Opciones" />
          <GhostIconButton icon="arrow_upward" label="Subir" size="lg" />
        </Row>
      </Section>

      <Section
        title="Controles de reproducción"
        note="sm, md y lg (presentación)"
      >
        {['sm', 'md', 'lg'].map((size) => (
          <Row key={size}>
            <RoundButton
              icon="skip_previous"
              label="Paso anterior"
              size={size}
            />
            <PlayButton
              size={size}
              playing={playing}
              onClick={() => setPlaying((value) => !value)}
            />
            <RoundButton icon="skip_next" label="Paso siguiente" size={size} />
          </Row>
        ))}
      </Section>

      <Section title="Selección">
        <Row>
          <SegmentedControl
            label="Tipo de cancha"
            size="sm"
            value={court}
            onChange={setCourt}
            options={[
              { value: 'FIELD', label: 'Césped' },
              { value: 'ROLLER', label: 'Patines' },
            ]}
          />
          <SegmentedControl
            label="Tipo de cancha"
            value={court}
            onChange={setCourt}
            options={[
              { value: 'FIELD', label: 'Césped' },
              { value: 'ROLLER', label: 'Patines' },
            ]}
          />
          <SegmentedControl
            label="Modo de reproducción"
            size="lg"
            value={mode}
            onChange={setMode}
            options={[
              { value: 'video', label: 'Modo video', icon: 'movie' },
              { value: 'steps', label: 'Paso a paso', icon: 'stairs' },
            ]}
          />
        </Row>
        <SegmentedControl
          label="Modo de reproducción"
          fullWidth
          value={mode}
          onChange={setMode}
          options={[
            { value: 'video', label: 'Video', icon: 'movie' },
            { value: 'steps', label: 'Paso a paso', icon: 'stairs' },
          ]}
        />
        <Row>
          {[
            ['', 'Todos'],
            ['FIELD', 'Césped'],
            ['ROLLER', 'Patines'],
          ].map(([value, label]) => (
            <FilterChip
              key={value}
              selected={sport === value}
              onClick={() => setSport(value)}
            >
              {label}
            </FilterChip>
          ))}
        </Row>
      </Section>

      <Section title="Etiquetas y avatar">
        <Row>
          <Tag>Pase</Tag>
          <Tag mono>55 min total</Tag>
          <Tag variant="solid">Césped</Tag>
          <Avatar name="Lucas Martínez" size="sm" />
          <Avatar name="Lucas Martínez" />
        </Row>
      </Section>

      <Section title="Formularios" note="md (login) y sm (ficha del editor)">
        <SearchField
          label="Buscar ejercicio"
          placeholder="Buscar por nombre..."
        />
        <div className="grid gap-gutter-md sm:grid-cols-2">
          <TextField
            label="Correo electrónico"
            icon="mail"
            placeholder="entrenador@club.com.ar"
          />
          <TextField
            label="Contraseña"
            icon="lock"
            type="password"
            error="Ingresá tu contraseña."
          />
          <SelectField
            label="Intensidad"
            placeholder="Sin definir"
            options={[
              { value: 'LOW', label: 'Baja' },
              { value: 'MEDIUM', label: 'Media' },
              { value: 'HIGH', label: 'Alta' },
            ]}
          />
          <NumberField label="Duración (min)" min={0} defaultValue={15} />
        </div>
        <Card className="grid max-w-xs gap-gutter-md">
          <TextField
            size="sm"
            label="Título"
            defaultValue="Salida por banda derecha"
          />
          <div className="grid grid-cols-2 gap-gutter-sm">
            <SelectField
              size="sm"
              label="Deporte"
              options={[
                { value: 'FIELD', label: 'Césped' },
                { value: 'ROLLER', label: 'Patines' },
              ]}
            />
            <NumberField size="sm" label="Jugadores" defaultValue={10} />
          </div>
          <TextArea
            size="sm"
            label="Materiales"
            defaultValue="8 conos, 12 bochas, 4 pecheras."
          />
          <NumberField
            size="sm"
            label="Duración (min)"
            error="Tiene que ser mayor a 0."
          />
        </Card>
      </Section>

      <Section title="Contenedores y avisos">
        <div className="grid gap-gutter-md sm:grid-cols-2">
          <Card as="article" className="flex flex-col gap-3">
            <header className="flex items-start justify-between gap-2">
              <div className="flex flex-col gap-0.5">
                <span className="font-title text-title-md">
                  Salida por banda derecha
                </span>
                <span className="font-body text-body-md text-dark-on-surface-variant">
                  Césped · Primera
                </span>
              </div>
              <Menu
                renderTrigger={({ toggle, triggerProps }) => (
                  <GhostIconButton
                    icon="more_vert"
                    label="Opciones del ejercicio"
                    onClick={toggle}
                    {...triggerProps}
                  />
                )}
              >
                <MenuItem icon="edit">Editar</MenuItem>
                <MenuItem icon="content_copy">Duplicar</MenuItem>
                <MenuItem icon="movie">Exportar video</MenuItem>
                <MenuItem icon="picture_as_pdf">Exportar PDF</MenuItem>
                <MenuDivider />
                <MenuItem icon="delete" danger>
                  Eliminar
                </MenuItem>
              </Menu>
            </header>
            <footer className="flex items-center justify-between gap-2">
              <Tag>Pase</Tag>
              <span className="font-mono text-mono-sm text-dark-on-surface-variant tabular-nums">
                15 min
              </span>
            </footer>
          </Card>
          <Callout title="Consigna del paso">
            El 3 presiona al portador y cierra la línea de pase.
          </Callout>
        </div>
      </Section>
    </div>
  )
}

function Section({ title, note, children }) {
  return (
    <section className="flex flex-col gap-gutter-md">
      <div className="flex items-baseline gap-gutter-sm border-b border-dark-outline-variant pb-2">
        <h2 className="font-headline text-headline-md">{title}</h2>
        {note && (
          <span className="font-body text-body-md text-dark-on-surface-variant">
            {note}
          </span>
        )}
      </div>
      {children}
    </section>
  )
}

function Row({ children }) {
  return (
    <div className="flex flex-wrap items-center gap-gutter-sm">{children}</div>
  )
}
