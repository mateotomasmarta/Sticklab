import { BrowserRouter, Route, Routes } from 'react-router'

// Página provisoria para verificar el esqueleto. Las vistas reales se suman desde la tarea 0.6.
function Inicio() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-2 bg-neutral-950 text-neutral-100">
      <h1 className="text-4xl font-bold">StickLab</h1>
      <p className="text-neutral-400">Frontend en construcción</p>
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
