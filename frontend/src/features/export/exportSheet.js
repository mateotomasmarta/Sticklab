import { createElement } from 'react'
import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'
import logoMarkUrl from '../../assets/logo-mark.png'
import { parseAnimation, stepTimings } from '../editor/animation'
import { frameAt } from '../editor/playback'
import { CATEGORIES, OBJECTIVES, SPORTS } from '../exercises/labels'
import { StepStage } from './StepStage'

// La hoja se arma en "píxeles de hoja": una A4 a 150 ppp mide 1240 × 1754. Para el PDF se dibuja 1,5 veces más
// grande (225 ppp, nítido al imprimir); la imagen PNG va a 1x.
export const PAGE_WIDTH = 1240
export const PAGE_HEIGHT = 1754
export const PDF_SCALE = 1.5
const PNG_SCALE = 1
export const MARGIN = 72
export const CONTENT_WIDTH = PAGE_WIDTH - MARGIN * 2
const COLUMN_GAP = 40
const ROW_GAP = 44
const COLUMN_WIDTH = (CONTENT_WIDTH - COLUMN_GAP) / 2
// Dibujo de cada paso: cancha acostada, proporción 1,6.
const DRAWING_HEIGHT = Math.round(COLUMN_WIDTH / 1.6)
const DRAWING_PIXEL_RATIO = 2
const ELEMENT_SIZE = 16
const FOOTER_HEIGHT = 56

export const COLORS = {
  text: '#0f1510',
  muted: '#4a564b',
  line: '#d5dbd4',
  green: '#1F9D55',
  orange: '#f97316',
  white: '#ffffff',
}

export const FONTS = {
  brand: '400 24px "Alata"',
  title: '400 46px "Alata"',
  meta: '500 22px "Instrument Sans"',
  body: '400 20px "Instrument Sans"',
  stepName: '600 22px "Instrument Sans"',
  stepNumber: '600 17px "Spline Sans Mono"',
  instruction: '400 19px "Instrument Sans"',
  footer: '400 16px "Instrument Sans"',
}

/**
 * Exporta la ficha del ejercicio con un dibujo por paso.
 * - `format`: 'pdf' (hojas A4 verticales, 2 columnas, hasta 6 pasos por hoja) o 'png' (una sola lámina larga).
 * - `onProgress(0..1)`, `signal` (AbortSignal: lanza un AbortError).
 * Devuelve un Blob (`application/pdf` o `image/png`).
 */
export async function exportSheet(
  exercise,
  format,
  { onProgress, signal } = {},
) {
  await Promise.all(
    Object.values(FONTS).map((font) => document.fonts?.load(font)),
  )
  const logo = await loadImage(logoMarkUrl)
  throwIfAborted(signal)

  const drawings = await renderStepDrawings(exercise, (done) =>
    onProgress?.(done * 0.8),
  )
  throwIfAborted(signal)

  const blocks = sheetBlocks(exercise, drawings, logo)
  let blob
  if (format === 'pdf') {
    const pages = paginate(blocks)
    const { jsPDF } = await import('jspdf')
    const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })
    pages.forEach((page, index) => {
      throwIfAborted(signal)
      const canvas = drawPage(page, PAGE_HEIGHT, PDF_SCALE, {
        page: index + 1,
        pages: pages.length,
      })
      if (index > 0) pdf.addPage()
      pdf.addImage(canvas.toDataURL('image/jpeg', 0.9), 'JPEG', 0, 0, 210, 297)
      onProgress?.(0.8 + (0.2 * (index + 1)) / pages.length)
    })
    pdf.setProperties({ title: exercise.title, creator: 'StickLab' })
    blob = pdf.output('blob')
  } else {
    const placed = stack(blocks, MARGIN)
    const height = placed.end + FOOTER_HEIGHT + MARGIN / 2
    const canvas = drawPage(placed.items, height, PNG_SCALE, null)
    blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'))
    onProgress?.(1)
  }
  return blob
}

/** Nombre del archivo a partir del título: "Salida por banda" → "salida-por-banda.pdf". */
export function sheetFileName(title, format) {
  const slug = title
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
  return `${slug || 'ejercicio'}.${format}`
}

/** Un canvas por paso: el paso quieto al llegar, con sus flechas y el recorrido desde el anterior. */
async function renderStepDrawings(exercise, onProgress) {
  const animation = parseAnimation(exercise.animation, exercise.sport)
  const timings = stepTimings(animation)
  const drawer = createDrawer()
  const drawings = []

  try {
    for (let index = 0; index < animation.steps.length; index++) {
      drawings.push({
        step: animation.steps[index],
        index,
        canvas: await drawer.draw({
          animation,
          sport: exercise.sport,
          stepIndex: index,
          frame: frameAt(animation, timings[index].arrive, timings),
          width: COLUMN_WIDTH,
          height: DRAWING_HEIGHT,
        }),
      })
      onProgress((index + 1) / animation.steps.length)
    }
  } finally {
    drawer.close()
  }
  return drawings
}

/**
 * Pizarra aparte, fuera de la pantalla, para dibujar pasos (`StepStage`) y pasarlos a canvas.
 * `draw(props)` devuelve el canvas (al doble de resolución); `close()` al terminar.
 */
export function createDrawer() {
  const root = createRoot(document.createElement('div'))
  return {
    async draw(props) {
      let stage = null
      flushSync(() =>
        root.render(
          createElement(StepStage, {
            elementSize: ELEMENT_SIZE,
            ...props,
            stageRef: (node) => {
              stage = node
            },
          }),
        ),
      )
      // react-konva arma los nodos de la pizarra después de montar el Stage.
      for (
        let tries = 0;
        tries < 10 && !(stage?.getLayers().length > 1);
        tries++
      )
        await nextFrame()
      if (!stage) throw new Error('No se pudo preparar la pizarra.')
      stage.draw()
      const canvas = stage.toCanvas({ pixelRatio: DRAWING_PIXEL_RATIO })
      await nextFrame()
      return canvas
    },
    close() {
      root.unmount()
    },
  }
}

/**
 * Bloques de la hoja, de arriba a abajo: la ficha y una fila por cada dos pasos.
 * Cada bloque sabe su alto y cómo dibujarse (`draw(ctx, y)`) en píxeles de hoja.
 */
function sheetBlocks(exercise, drawings, logo) {
  const measure = document.createElement('canvas').getContext('2d')
  const blocks = [headerBlock(measure, exercise, logo)]
  for (let index = 0; index < drawings.length; index += 2)
    blocks.push(rowBlock(measure, drawings.slice(index, index + 2)))
  return blocks
}

function headerBlock(measure, exercise, logo) {
  const titleLines = wrap(
    measure,
    exercise.title,
    FONTS.title,
    CONTENT_WIDTH,
    2,
  )
  const meta = [
    SPORTS[exercise.sport],
    OBJECTIVES[exercise.objective],
    CATEGORIES[exercise.category],
    exercise.durationMinutes && `${exercise.durationMinutes} min`,
  ]
    .filter(Boolean)
    .join(' · ')
  const description = exercise.description?.trim()
    ? wrap(measure, exercise.description.trim(), FONTS.body, CONTENT_WIDTH)
    : []

  const brandHeight = 44
  const titleLine = 56
  const bodyLine = 29
  const height =
    brandHeight +
    24 +
    titleLines.length * titleLine +
    (meta ? 36 : 0) +
    (description.length ? 18 + description.length * bodyLine : 0) +
    32

  return {
    height,
    draw(ctx, top) {
      let y = top
      ctx.drawImage(logo, MARGIN, y, brandHeight, brandHeight)
      text(
        ctx,
        'StickLab',
        MARGIN + brandHeight + 12,
        y + 31,
        FONTS.brand,
        COLORS.green,
      )
      y += brandHeight + 24
      for (const line of titleLines) {
        text(ctx, line, MARGIN, y + 44, FONTS.title, COLORS.text)
        y += titleLine
      }
      if (meta) {
        text(ctx, meta, MARGIN, y + 24, FONTS.meta, COLORS.muted)
        y += 36
      }
      if (description.length) {
        y += 18
        for (const line of description) {
          text(ctx, line, MARGIN, y + 21, FONTS.body, COLORS.text)
          y += bodyLine
        }
      }
      ctx.fillStyle = COLORS.line
      ctx.fillRect(MARGIN, top + height - 2, CONTENT_WIDTH, 2)
    },
  }
}

/** Fila con uno o dos pasos: dibujo, número y nombre, y la consigna debajo. */
function rowBlock(measure, drawings) {
  const instructionLine = 27
  const cells = drawings.map((drawing) => ({
    ...drawing,
    name:
      drawing.step.name ||
      (drawing.index === 0 ? 'Inicio' : `Paso ${drawing.index + 1}`),
    lines: drawing.step.instruction?.trim()
      ? wrap(
          measure,
          drawing.step.instruction.trim(),
          FONTS.instruction,
          COLUMN_WIDTH,
        )
      : [],
  }))
  const tallest = Math.max(...cells.map((cell) => cell.lines.length))
  const height =
    DRAWING_HEIGHT + 16 + 32 + (tallest ? 10 + tallest * instructionLine : 0)

  return {
    height,
    draw(ctx, top) {
      cells.forEach((cell, column) => {
        const x = MARGIN + column * (COLUMN_WIDTH + COLUMN_GAP)
        // Dibujo con las esquinas redondeadas.
        ctx.save()
        roundedRect(ctx, x, top, COLUMN_WIDTH, DRAWING_HEIGHT, 12)
        ctx.clip()
        ctx.drawImage(cell.canvas, x, top, COLUMN_WIDTH, DRAWING_HEIGHT)
        ctx.restore()

        // Número del paso en un círculo verde y el nombre al lado.
        const lineY = top + DRAWING_HEIGHT + 16 + 16
        ctx.fillStyle = COLORS.green
        ctx.beginPath()
        ctx.arc(x + 16, lineY, 16, 0, Math.PI * 2)
        ctx.fill()
        ctx.textAlign = 'center'
        text(
          ctx,
          String(cell.index + 1),
          x + 16,
          lineY + 6,
          FONTS.stepNumber,
          COLORS.white,
        )
        ctx.textAlign = 'left'
        text(ctx, cell.name, x + 44, lineY + 8, FONTS.stepName, COLORS.text)

        let y = top + DRAWING_HEIGHT + 16 + 32 + 10
        for (const line of cell.lines) {
          text(ctx, line, x, y + 20, FONTS.instruction, COLORS.muted)
          y += instructionLine
        }
      })
    },
  }
}

/** Reparte los bloques en hojas A4 (la ficha va solo en la primera). */
export function paginate(blocks) {
  const bottom = PAGE_HEIGHT - MARGIN - FOOTER_HEIGHT
  const pages = [[]]
  let y = MARGIN
  for (const block of blocks) {
    if (y + block.height > bottom && pages.at(-1).length > 0) {
      pages.push([])
      y = MARGIN
    }
    pages.at(-1).push({ block, y })
    y += block.height + ROW_GAP
  }
  return pages
}

/** Todos los bloques uno debajo del otro (para la imagen larga). */
function stack(blocks, start) {
  let y = start
  const items = blocks.map((block) => {
    const item = { block, y }
    y += block.height + ROW_GAP
    return item
  })
  return { items, end: y - ROW_GAP }
}

/** Dibuja una hoja blanca con sus bloques y el pie ("StickLab" y, en el PDF, "Página 1 de 2"). */
export function drawPage(items, height, scale, numbering) {
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(PAGE_WIDTH * scale)
  canvas.height = Math.round(height * scale)
  const ctx = canvas.getContext('2d')
  ctx.scale(scale, scale)
  ctx.fillStyle = COLORS.white
  ctx.fillRect(0, 0, PAGE_WIDTH, height)
  for (const { block, y } of items) block.draw(ctx, y)

  const footerY = height - MARGIN / 2 - 8
  ctx.fillStyle = COLORS.line
  ctx.fillRect(MARGIN, footerY - 30, CONTENT_WIDTH, 1)
  text(ctx, 'Hecho con StickLab', MARGIN, footerY, FONTS.footer, COLORS.muted)
  if (numbering) {
    ctx.textAlign = 'right'
    text(
      ctx,
      `Página ${numbering.page} de ${numbering.pages}`,
      PAGE_WIDTH - MARGIN,
      footerY,
      FONTS.footer,
      COLORS.muted,
    )
    ctx.textAlign = 'left'
  }
  return canvas
}

export function text(ctx, value, x, y, font, color) {
  ctx.font = font
  ctx.fillStyle = color
  ctx.fillText(value, x, y)
}

/** Corta un texto en renglones que entran en `width` (respeta los saltos de línea). Con `maxLines`, agrega "…". */
export function wrap(ctx, value, font, width, maxLines = Infinity) {
  ctx.font = font
  const lines = []
  for (const paragraph of value.split('\n')) {
    let line = ''
    for (const word of paragraph.split(/\s+/).filter(Boolean)) {
      const next = line ? `${line} ${word}` : word
      if (ctx.measureText(next).width <= width || !line) line = next
      else {
        lines.push(line)
        line = word
      }
    }
    lines.push(line)
  }
  if (lines.length > maxLines) {
    const kept = lines.slice(0, maxLines)
    let last = kept.at(-1)
    while (last && ctx.measureText(`${last}…`).width > width)
      last = last.slice(0, -1)
    kept[maxLines - 1] = `${last.trimEnd()}…`
    return kept
  }
  return lines
}

export function roundedRect(ctx, x, y, width, height, radius) {
  ctx.beginPath()
  ctx.roundRect(x, y, width, height, radius)
}

export function loadImage(src) {
  return new Promise((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = reject
    image.src = src
  })
}

export function throwIfAborted(signal) {
  if (signal?.aborted) throw new DOMException('Cancelado', 'AbortError')
}

export function nextFrame() {
  return new Promise((resolve) => requestAnimationFrame(resolve))
}
