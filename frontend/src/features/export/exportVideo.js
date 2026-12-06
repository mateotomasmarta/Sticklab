import {
  BufferTarget,
  CanvasSource,
  getFirstEncodableVideoCodec,
  Mp4OutputFormat,
  Output,
  Quality,
} from 'mediabunny'
import { createElement } from 'react'
import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'
import { parseAnimation, stepTimings } from '../editor/animation'
import { frameAt } from '../editor/playback'
import { VIDEO_HEIGHT, VIDEO_WIDTH, VideoStage } from './VideoStage'

export const VIDEO_FPS = 30
// Fuentes que usa VideoStage (los textos se dibujan en canvas).
const VIDEO_FONTS = [
  '400 34px "Alata"',
  '600 22px "Spline Sans Mono"',
  '500 22px "Spline Sans Mono"',
  '600 20px "Instrument Sans"',
  '400 24px "Instrument Sans"',
]

// Al final el último paso queda quieto un momento, así el video no corta de golpe.
const END_HOLD_SECONDS = 1
// Cada tantos cuadros se le deja un respiro al navegador para que la barra de progreso avance.
const FRAMES_PER_YIELD = 6

/** El navegador no puede generar video MP4 (sin WebCodecs o sin un códec que entre en MP4). */
export class VideoNotSupportedError extends Error {
  constructor() {
    super(
      'Tu navegador no puede generar videos. Probá con Chrome, Edge o Safari actualizados.',
    )
    this.name = 'VideoNotSupportedError'
  }
}

/** true si vale la pena intentar: el navegador tiene WebCodecs. */
export function canExportVideo() {
  return typeof window !== 'undefined' && 'VideoEncoder' in window
}

/**
 * Genera el video MP4 del ejercicio (1280 × 720, 30 fps, a velocidad 1x), dibujando cada cuadro en una pizarra
 * aparte (fuera de la pantalla) con el mismo motor que el reproductor.
 * - `exercise`: el ejercicio completo (con `animation`, `sport` y `title`).
 * - `onProgress(0..1)`: avance. `signal`: AbortSignal para cancelar (lanza un AbortError).
 * Devuelve un Blob `video/mp4`.
 */
export async function exportVideo(exercise, { onProgress, signal } = {}) {
  if (!canExportVideo()) throw new VideoNotSupportedError()

  const format = new Mp4OutputFormat()
  const codec = await getFirstEncodableVideoCodec(
    format.getSupportedVideoCodecs(),
    { width: VIDEO_WIDTH, height: VIDEO_HEIGHT },
  )
  if (!codec) throw new VideoNotSupportedError()

  const animation = parseAnimation(exercise.animation, exercise.sport)
  const timings = stepTimings(animation)
  const duration = timings.at(-1).end
  const frameCount = Math.ceil((duration + END_HOLD_SECONDS) * VIDEO_FPS)

  // Los textos se dibujan en canvas: las fuentes tienen que estar cargadas antes.
  await Promise.all(VIDEO_FONTS.map((font) => document.fonts?.load(font)))

  const canvas = document.createElement('canvas')
  canvas.width = VIDEO_WIDTH
  canvas.height = VIDEO_HEIGHT
  const context = canvas.getContext('2d')

  const container = document.createElement('div')
  const root = createRoot(container)
  let stage = null
  const renderFrame = (time) =>
    flushSync(() =>
      root.render(
        createElement(VideoStage, {
          animation,
          sport: exercise.sport,
          title: exercise.title,
          frame: frameAt(animation, time, timings),
          stageRef: (node) => {
            stage = node
          },
        }),
      ),
    )

  const output = new Output({ format, target: new BufferTarget() })
  const source = new CanvasSource(canvas, {
    codec,
    quality: new Quality('high'),
  })
  output.addVideoTrack(source, { frameRate: VIDEO_FPS })

  try {
    renderFrame(0)
    // react-konva arma los nodos de la pizarra después de montar el Stage.
    for (let tries = 0; tries < 10 && !(stage?.getLayers().length > 1); tries++)
      await nextFrame()
    if (!stage) throw new Error('No se pudo preparar la pizarra del video.')

    await output.start()

    for (let index = 0; index < frameCount; index++) {
      throwIfAborted(signal)
      renderFrame(Math.min(index / VIDEO_FPS, duration))
      // Se dibuja en el momento (sin esperar al próximo cuadro de pantalla) y se juntan las capas en el canvas.
      stage.draw()
      context.clearRect(0, 0, VIDEO_WIDTH, VIDEO_HEIGHT)
      for (const layer of stage.getLayers())
        context.drawImage(
          layer.getNativeCanvasElement(),
          0,
          0,
          VIDEO_WIDTH,
          VIDEO_HEIGHT,
        )
      await source.add(index / VIDEO_FPS, 1 / VIDEO_FPS)
      onProgress?.((index + 1) / frameCount)
      if (index % FRAMES_PER_YIELD === 0) await nextTask()
    }

    throwIfAborted(signal)
    await output.finalize()
    return new Blob([output.target.buffer], { type: 'video/mp4' })
  } catch (error) {
    if (output.state !== 'finalized' && output.state !== 'canceled')
      await output.cancel().catch(() => {})
    throw error
  } finally {
    root.unmount()
  }
}

/** Nombre del archivo a partir del título: "Salida por banda" → "salida-por-banda.mp4". */
export function videoFileName(title) {
  const slug = title
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
  return `${slug || 'ejercicio'}.mp4`
}

function throwIfAborted(signal) {
  if (signal?.aborted) throw new DOMException('Cancelado', 'AbortError')
}

function nextFrame() {
  return new Promise((resolve) => requestAnimationFrame(resolve))
}

function nextTask() {
  return new Promise((resolve) => setTimeout(resolve, 0))
}
