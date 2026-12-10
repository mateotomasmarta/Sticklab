// Datos de las páginas legales (privacidad y términos). Completar los que están entre corchetes antes de
// publicar, y conviene que un abogado revise los textos.
// Si cambian los textos de fondo, subir TERMS_VERSION también en el backend (LegalTerms.CURRENT_VERSION):
// a quien aceptó la anterior se le vuelve a pedir al entrar.

export const LEGAL = {
  /** Quién es responsable de los datos (persona o club). */
  owner: '[NOMBRE DEL RESPONSABLE]',
  /** Email para consultas y para ejercer los derechos sobre los datos. */
  email: '[EMAIL DE CONTACTO]',
  /** Ciudad y provincia, para la jurisdicción de los términos. */
  city: '[CIUDAD, PROVINCIA]',
  /** Fecha de la versión vigente, como se muestra arriba de cada página. */
  updated: '10 de diciembre de 2026',
}

export const TERMS_VERSION = '2026-12-10'

/** Claves que la app guarda en el navegador (se listan en la política, sección cookies). */
export const STORAGE_KEYS = [
  {
    key: 'sticklab-auth',
    purpose:
      'Tu sesión: el token de acceso, cuándo vence y tu nombre y email, para no pedirte que ingreses cada vez.',
  },
  {
    key: 'sticklab-player',
    purpose: 'La velocidad y el bucle que elegiste en el reproductor.',
  },
  {
    key: 'sticklab-editor-bar',
    purpose: 'El lugar donde dejaste la barra flotante del editor.',
  },
  {
    key: 'sticklab-cookie-notice',
    purpose: 'Que ya viste el aviso de cookies, para no mostrarlo otra vez.',
  },
]
