import { Menu, MenuDivider, MenuItem } from '../components/Menu'
import { useAuthStore } from '../features/auth/authStore'
import { useCurrentUser } from '../features/auth/useCurrentUser'

/**
 * Entrada "Perfil": abre un menú chico con nombre, email y "Cerrar sesión".
 * `renderTrigger` y `menuClassName` son los de {@link Menu} (cambian entre la barra lateral y la inferior).
 */
export function ProfileMenu({ renderTrigger, menuClassName }) {
  const user = useCurrentUser()
  const logout = useAuthStore((state) => state.logout)

  return (
    <Menu renderTrigger={renderTrigger} menuClassName={`w-64 ${menuClassName}`}>
      <div className="px-3.5 py-2">
        <p className="truncate font-label text-label-lg text-dark-on-surface">
          {user.name}
        </p>
        <p className="truncate font-body text-body-md text-dark-on-surface-variant">
          {user.email}
        </p>
      </div>
      <MenuDivider />
      {/* Sin sesión, RequireAuth lleva a /ingresar. */}
      <MenuItem icon="logout" onClick={logout}>
        Cerrar sesión
      </MenuItem>
    </Menu>
  )
}
