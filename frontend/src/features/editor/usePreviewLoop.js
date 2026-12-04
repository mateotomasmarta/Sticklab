import { useEffect } from 'react'
import { totalDuration } from './animation'
import { useEditorStore } from './editorStore'

/**
 * Bucle de la vista previa del editor: mientras hay `previewTime`, lo avanza con el reloj
 * (requestAnimationFrame). Al terminar la animación vuelve a editar el último paso.
 */
export function usePreviewLoop() {
  const previewing = useEditorStore((state) => state.previewTime !== null)

  useEffect(() => {
    if (!previewing) return
    let request
    let last = performance.now()
    const tick = (now) => {
      const state = useEditorStore.getState()
      if (state.previewTime === null) return
      const next = state.previewTime + (now - last) / 1000
      last = now
      if (next >= totalDuration(state.animation)) {
        state.stopPreview(state.animation.steps.length - 1)
        return
      }
      state.setPreviewTime(next)
      request = requestAnimationFrame(tick)
    }
    request = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(request)
  }, [previewing])
}
