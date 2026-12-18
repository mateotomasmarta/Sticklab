/**
 * Entradas de navegación principal (barra lateral en desktop, barra inferior en celular).
 * Las de `group: 'training'` van dentro de "Entrenamiento" en la barra lateral; `sideOnly` no va en la
 * barra inferior (no entra).
 */
export const navItems = [
  {
    to: '/biblioteca',
    icon: 'folder_open',
    label: 'Biblioteca',
    shortLabel: 'Biblioteca',
    group: 'training',
  },
  {
    to: '/sesiones',
    icon: 'calendar_today',
    label: 'Sesiones',
    shortLabel: 'Sesiones',
    group: 'training',
  },
  {
    to: '/ejercicios/nuevo',
    icon: 'add_circle',
    label: 'Nuevo ejercicio',
    shortLabel: 'Nuevo',
    accent: true,
    group: 'training',
  },
  {
    to: '/ejercicios/nuevo?asistente=1',
    icon: 'auto_awesome',
    label: 'Armar con IA',
    group: 'training',
    sideOnly: true,
  },
  {
    to: '/perfil',
    icon: 'person',
    label: 'Perfil',
    shortLabel: 'Perfil',
  },
]
