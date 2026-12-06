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
// Plan B: calidad de la grabación (bits por segundo).
const RECORDER_BITRATE = 5_000_000
// Plan B: formatos que se prueban, en orden (MP4 primero).
const RECORDER_TYPES = [
  { mimeType: 'video/mp4;codecs=avc1.42E01E', extension: 'mp4' },
  { mimeType: 'video/mp4', extension: 'mp4' },
  { mimeType: 'video/webm;codecs=vp9', extension: 'webm' },
  { mimeType: 'video/webm;codecs=vp8', extension: 'webm' },
  { mimeType: 'video/webm', extension: 'webm' },
]

/** El navegador no puede generar video de ninguna de las dos formas. */
export class VideoNotSupportedError extends Error {
  constructor() {
    super(
      'Tu navegador no puede generar videos. Probá con Chrome, Edge o Safari actualizados.',
    )
    this.name = 'VideoNotSupportedError'
  }
}

/**
 * Cómo se va a generar el video en este navegador:
 * - `{ kind: 'encoder', codec, extension: 'mp4' }`: WebCodecs + Mediabunny, cuadro por cuadro (rápido).
 * - `{ kind: 'recorder', mimeType, extension }`: plan B, MediaRecorder grabando en tiempo real (MP4 o WebM).
 * - `null`: no se puede.
 */
export async function chooseVideoMethod() {
  if ('VideoEncoder' in window) {
    const codec = await getFirstEncodableVideoCodec(
      new Mp4OutputFormat().getSupportedVideoCodecs(),
      { width: VIDEO_WIDTH, height: VIDEO_HEIGHT },
    ).catch(() => null)
    if (codec) return { kind: 'encoder', codec, extension: 'mp4' }
  }
  return recorderMethod()
}

/**
 * Solo en desarrollo, para probar el plan B en un navegador que tiene WebCodecs: `?video=grabar` usa MediaRecorder
 * con el primer formato que acepte y `?video=webm`, MediaRecorder en WebM. En producción devuelve siempre null.
 */
export function devVideoMethod() {
  if (!import.meta.env.DEV) return null
  const choice = new URLSearchParams(window.location.search).get('video')
  if (choice === 'grabar') return recorderMethod()
  if (choice === 'webm') return recorderMethod({ only: 'webm' })
  return null
}

/** El plan B, si el navegador puede grabar un canvas: el primer formato que acepta MediaRecorder. */
export function recorderMethod({ only } = {}) {
  if (
    typeof MediaRecorder === 'undefined' ||
    typeof HTMLCanvasElement.prototype.captureStream !== 'function'
  )
    return null
  const type = RECORDER_TYPES.find(
    ({ mimeType, extension }) =>
      (!only || extension === only) && MediaRecorder.isTypeSupported(mimeType),
  )
  return type ? { kind: 'recorder', ...type } : null
}

/** Segundos que dura el video del ejercicio (con el momento quieto del final). */
export function videoSeconds(exercise) {
  const animation = parseAnimation(exercise.animation, exercise.sport)
  return stepTimings(animation).at(-1).end + END_HOLD_SECONDS
}

/**
 * Genera el video del ejercicio (1280 × 720, 30 fps, a velocidad 1x) con el método de `chooseVideoMethod`.
 * Cada cuadro sale del mismo motor que el reproductor y se dibuja en una pizarra aparte, fuera de la pantalla.
 * - `exercise`: el ejercicio completo (con `animation`, `sport` y `title`).
 * - `onProgress(0..1)`: avance. `signal`: AbortSignal para cancelar (lanza un AbortError).
 * Devuelve un Blob (`video/mp4`, o `video/webm` si el plan B solo puede eso).
 */
export async function exportVideo(
  exercise,
  method,
  { onProgress, signal } = {},
) {
  if (!method) throw new VideoNotSupportedError()
  const drawer = await createFrameDrawer(exercise)
  try {
    return method.kind === 'encoder'
      ? await encodeFrames(drawer, method, onProgress, signal)
      : await recordFrames(drawer, method, onProgress, signal)
  } finally {
    drawer.dispose()
  }
}

/**
 * Pizarra fuera de la pantalla y un canvas de 1280 × 720 donde `draw(segundos)` deja el cuadro de ese momento.
 */
async function createFrameDrawer(exercise) {
  const animation = parseAnimation(exercise.animation, exercise.sport)
  const timings = stepTimings(animation)
  const duration = timings.at(-1).end

  // Los textos se dibujan en canvas: las fuentes tienen que estar cargadas antes.
  await Promise.all(VIDEO_FONTS.map((font) => document.fonts?.load(font)))

  const canvas = document.createElement('canvas')
  canvas.width = VIDEO_WIDTH
  canvas.height = VIDEO_HEIGHT
  const context = canvas.getContext('2d')

  const container = document.createElement('div')
  const root = createRoot(container)
  let stage = null
  const render = (time) =>
    flushSync(() =>
      root.render(
        createElement(VideoStage, {
          animation,
          sport: exercise.sport,
          title: exercise.title,
          frame: frameAt(animation, Math.min(time, duration), timings),
          stageRef: (node) => {
            stage = node
          },
        }),
      ),
    )

  render(0)
  // react-konva arma los nodos de la pizarra después de montar el Stage.
  for (let tries = 0; tries < 10 && !(stage?.getLayers().length > 1); tries++)
    await nextFrame()
  if (!stage) {
    root.unmount()
    throw new Error('No se pudo preparar la pizarra del video.')
  }

  return {
    canvas,
    totalSeconds: duration + END_HOLD_SECONDS,
    draw(time) {
      render(time)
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
    },
    dispose: () => root.unmount(),
  }
}

/** WebCodecs + Mediabunny: cada cuadro se codifica apenas se dibuja, más rápido que en tiempo real. */
async function encodeFrames(drawer, { codec }, onProgress, signal) {
  const frameCount = Math.ceil(drawer.totalSeconds * VIDEO_FPS)
  const output = new Output({
    format: new Mp4OutputFormat(),
    target: new BufferTarget(),
  })
  const source = new CanvasSource(drawer.canvas, {
    codec,
    quality: new Quality('high'),
  })
  output.addVideoTrack(source, { frameRate: VIDEO_FPS })

  try {
    await output.start()
    for (let index = 0; index < frameCount; index++) {
      throwIfAborted(signal)
      drawer.draw(index / VIDEO_FPS)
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
  }
}

/**
 * Plan B: MediaRecorder graba el canvas mientras la animación corre en tiempo real (tarda lo que dura el video).
 * Si la pestaña queda oculta, el navegador frena los cuadros y el video sale entrecortado: por eso el aviso.
 */
async function recordFrames(drawer, { mimeType }, onProgress, signal) {
  throwIfAborted(signal)
  drawer.draw(0)
  const stream = drawer.canvas.captureStream(VIDEO_FPS)
  const recorder = new MediaRecorder(stream, {
    mimeType,
    videoBitsPerSecond: RECORDER_BITRATE,
  })
  const chunks = []
  recorder.ondataavailable = (event) => {
    if (event.data.size > 0) chunks.push(event.data)
  }
  const stopped = new Promise((resolve, reject) => {
    recorder.onstop = resolve
    recorder.onerror = (event) =>
      reject(event.error ?? new Error('Error al grabar.'))
  })

  let frameId = null
  const stopAll = () => {
    cancelAnimationFrame(frameId)
    if (recorder.state !== 'inactive') recorder.stop()
    for (const track of stream.getTracks()) track.stop()
  }

  try {
    recorder.start(1000)
    const start = performance.now()
    await new Promise((resolve, reject) => {
      const onAbort = () => reject(new DOMException('Cancelado', 'AbortError'))
      signal?.addEventListener('abort', onAbort, { once: true })
      const tick = (now) => {
        const time = (now - start) / 1000
        drawer.draw(time)
        onProgress?.(Math.min(time / drawer.totalSeconds, 1))
        if (time >= drawer.totalSeconds) {
          signal?.removeEventListener('abort', onAbort)
          resolve()
        } else frameId = requestAnimationFrame(tick)
      }
      frameId = requestAnimationFrame(tick)
    })
    stopAll()
    await stopped
    // El tipo que de verdad usó el navegador, sin los códecs ("video/webm").
    const type = (recorder.mimeType || mimeType).split(';')[0]
    return new Blob(chunks, { type })
  } catch (error) {
    stopAll()
    throw error
  }
}

/** Nombre del archivo a partir del título: "Salida por banda" → "salida-por-banda.mp4". */
export function videoFileName(title, extension = 'mp4') {
  const slug = title
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
  return `${slug || 'ejercicio'}.${extension}`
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
