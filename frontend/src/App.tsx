import { BrowserRouter, Route, Routes } from 'react-router'

// Página provisoria que muestra los tokens del design system. Las vistas reales se suman desde la tarea 0.6.
function Inicio() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-gutter-lg p-page-margin">
      <h1 className="font-display text-display-lg-mobile text-dark-primary sm:text-display-lg">
        StickLab
      </h1>
      <p className="text-body-lg text-dark-on-surface-variant">
        Frontend en construcción
      </p>

      <div className="flex flex-wrap justify-center gap-gutter-sm">
        <span className="rounded-full bg-verde-cesped px-gutter-md py-gutter-xs text-label-md text-on-verde-cesped">
          Césped
        </span>
        <span className="rounded-full bg-azul-pista px-gutter-md py-gutter-xs text-label-md text-on-azul-pista">
          Patines
        </span>
        <span className="rounded-full bg-naranja-accion px-gutter-md py-gutter-xs text-label-md text-on-naranja-accion">
          Acción
        </span>
      </div>

      <div className="flex items-center gap-gutter-md rounded-lg border border-dark-outline-variant bg-dark-surface-container p-gutter-md">
        <button
          type="button"
          className="flex min-h-[48px] items-center gap-gutter-xs rounded-md bg-naranja-accion px-gutter-md text-label-lg text-on-naranja-accion transition-colors duration-state-change ease-state-change hover:bg-dark-tertiary-container"
        >
          <span className="material-symbols-outlined">play_arrow</span>
          Reproducir
        </button>
        <span className="font-mono text-mono-md text-dark-on-surface tabular-nums">
          Paso 1/4 · 1.0x
        </span>
      </div>
    </main>
  )
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Inicio />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App
