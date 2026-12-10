import { lazy, Suspense } from 'react'
import {
  createBrowserRouter,
  createRoutesFromElements,
  Navigate,
  Route,
  RouterProvider,
} from 'react-router'
import { PlaceholderPage } from './components/PlaceholderPage'
import { Toaster } from './components/Toaster'
import { LoginPage } from './features/auth/pages/LoginPage'
import { GuestOnly, RequireAuth } from './features/auth/RequireAuth'
import { EditorPage } from './features/editor/pages/EditorPage'
import { LibraryPage } from './features/exercises/pages/LibraryPage'
import { ProfilePage } from './features/profile/ProfilePage'
import { PlayerPage } from './features/player/pages/PlayerPage'
import { SessionsPage } from './features/sessions/pages/SessionsPage'
import { PrivacyPage } from './features/legal/PrivacyPage'
import { TermsPage } from './features/legal/TermsPage'
import { AppLayout } from './layouts/AppLayout'
import { RootLayout } from './layouts/RootLayout'

// Catálogo de componentes: solo en desarrollo. En el build de producción
// import.meta.env.DEV es false, así que esta página ni se incluye.
const ComponentsPage = import.meta.env.DEV
  ? lazy(() =>
      import('./dev/ComponentsPage').then((module) => ({
        default: module.ComponentsPage,
      })),
    )
  : null

/*
 * Rutas en español porque el entrenador las ve en el navegador.
 * Se usa el "data router" (createBrowserRouter) porque el editor necesita useBlocker
 * para avisar de cambios sin guardar.
 */
const router = createBrowserRouter(
  createRoutesFromElements(
    <Route element={<RootLayout />}>
      {ComponentsPage && (
        <Route
          path="/componentes"
          element={
            <Suspense>
              <ComponentsPage />
            </Suspense>
          }
        />
      )}
      {/* Páginas legales: con o sin sesión. */}
      <Route path="/privacidad" element={<PrivacyPage />} />
      <Route path="/terminos" element={<TermsPage />} />
      <Route element={<GuestOnly />}>
        <Route path="/ingresar" element={<LoginPage />} />
      </Route>
      <Route element={<RequireAuth />}>
        <Route path="/ejercicios/nuevo" element={<EditorPage />} />
        <Route path="/ejercicios/:id" element={<EditorPage />} />
        <Route path="/ejercicios/:id/ver" element={<PlayerPage />} />
        <Route element={<AppLayout />}>
          <Route path="/" element={<Navigate to="/biblioteca" replace />} />
          <Route path="/biblioteca" element={<LibraryPage />} />
          <Route path="/sesiones" element={<SessionsPage />} />
          <Route path="/perfil" element={<ProfilePage />} />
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
    </Route>,
  ),
)

function App() {
  return (
    <>
      <RouterProvider router={router} />
      <Toaster />
    </>
  )
}

export default App
