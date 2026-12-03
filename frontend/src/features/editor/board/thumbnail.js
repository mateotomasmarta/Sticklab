import { createElement } from 'react'
import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'
import { ThumbnailStage } from './ThumbnailStage'

// Se dibuja al doble (640 × 340) y se achica: los elementos quedan en proporción a una pizarra mediana.
const PIXEL_RATIO = 0.5

/**
 * Miniatura del ejercicio para la biblioteca: el primer paso (zonas, flechas y elementos) en la
 * cancha acostada, siempre del mismo tamaño (320 × 170), sin trayectorias ni selección.
 * Se dibuja en una pizarra aparte, fuera de la pantalla. Devuelve un data URL PNG.
 */
export async function renderThumbnail(animation, sport) {
  const container = document.createElement('div')
  const root = createRoot(container)
  let stage = null
  flushSync(() =>
    root.render(
      createElement(ThumbnailStage, {
        animation,
        sport,
        stageRef: (node) => {
          stage = node
        },
      }),
    ),
  )
  try {
    // react-konva arma los nodos de la pizarra después de montar el Stage.
    for (let tries = 0; tries < 10 && !(stage?.getLayers().length > 1); tries++)
      await new Promise((resolve) => requestAnimationFrame(resolve))
    if (!stage) return null
    return stage.toDataURL({ mimeType: 'image/png', pixelRatio: PIXEL_RATIO })
  } finally {
    root.unmount()
  }
}
