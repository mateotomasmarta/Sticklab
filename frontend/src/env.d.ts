interface ImportMetaEnv {
  /**
   * URL del backend en producción, por ejemplo https://sticklab-api.onrender.com.
   * En desarrollo se deja vacía y las llamadas a /api pasan por el proxy de Vite.
   */
  readonly VITE_API_URL?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
