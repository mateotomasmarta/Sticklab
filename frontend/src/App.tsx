import { BrowserRouter, Navigate, Route, Routes } from 'react-router'
import { PlaceholderPage } from './components/PlaceholderPage'
import { LoginPage } from './features/auth/pages/LoginPage'
import { GuestOnly, RequireAuth } from './features/auth/RequireAuth'
import { EditorPage } from './features/editor/pages/EditorPage'
import { LibraryPage } from './features/exercises/pages/LibraryPage'
import { SessionsPage } from './features/sessions/pages/SessionsPage'
import { AppLayout } from './layouts/AppLayout'

/** Rutas en español porque el entrenador las ve en el navegador. */
function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<GuestOnly />}>
          <Route path="/ingresar" element={<LoginPage />} />
        </Route>
        <Route element={<RequireAuth />}>
          <Route path="/ejercicios/nuevo" element={<EditorPage />} />
          <Route element={<AppLayout />}>
            <Route path="/" element={<Navigate to="/biblioteca" replace />} />
            <Route path="/biblioteca" element={<LibraryPage />} />
            <Route path="/sesiones" element={<SessionsPage />} />
            <Route
              path="*"
              element={
                <PlaceholderPage
                  title="Página no encontrada"
                  icon="search_off"
                  message="La dirección que buscás no existe."
                />
              }
            />
          </Route>
        </Route>
      </Routes>
    </BrowserRouter>
  )
}

export default App
