import logoMarkUrl from '../../assets/logo-mark.png'
import { parseAnimation } from '../editor/animation'
import { frameAt } from '../editor/playback'
import { CATEGORIES, OBJECTIVES, SPORTS } from '../exercises/labels'
import {
  COLORS,
  CONTENT_WIDTH,
  createDrawer,
  drawPage,
  FONTS,
  loadImage,
  MARGIN,
  PAGE_HEIGHT,
  paginate,
  PDF_SCALE,
  roundedRect,
  text,
  throwIfAborted,
  wrap,
} from './exportSheet'

// Dibujo de cada ejercicio a la izquierda (cancha acostada, proporción 1,6) y su ficha a la derecha.
const DRAWING_WIDTH = 460
const DRAWING_HEIGHT = Math.round(DRAWING_WIDTH / 1.6)
const COLUMN_GAP = 32
const INFO_X = MARGIN + DRAWING_WIDTH + COLUMN_GAP
const INFO_WIDTH = CONTENT_WIDTH - DRAWING_WIDTH - COLUMN_GAP
const DESCRIPTION_MAX_LINES = 16

const SESSION_FONTS = {
  exerciseTitle: '400 30px "Alata"',
  number: '600 18px "Spline Sans Mono"',
  noteLabel: '600 18px "Instrument Sans"',
  note: '400 19px "Instrument Sans"',
  textBlock: '400 21px "Instrument Sans"',
}
const NOTE_BACKGROUND = '#fff4e8'

/**
 * PDF de una sesión (hojas A4 verticales): los datos de la sesión arriba y, en orden, los bloques de texto y cada
 * ejercicio con su dibujo (el inicio con el recorrido de todos los pasos), su ficha y la nota de la sesión.
 * - `session`: la sesión completa con `items`; `fetchExercise(id)` trae un ejercicio completo (con animación).
 * - `onProgress(0..1)`, `signal` (AbortSignal: lanza un AbortError).
 * Devuelve un Blob `application/pdf`.
 */
export async function exportSession(
  session,
  fetchExercise,
  { onProgress, signal } = {},
) {
  await Promise.all(
    [...Object.values(FONTS), ...Object.values(SESSION_FONTS)].map((font) =>
      document.fonts?.load(font),
    ),
  )
  const logo = await loadImage(logoMarkUrl)
  throwIfAborted(signal)

  // Cada ejercicio se trae y se dibuja una sola vez, aunque esté repetido en la sesión.
  const ids = [
    ...new Set(
      session.items
        .filter((item) => item.type !== 'TEXT')
        .map((item) => item.exercise.id),
    ),
  ]
  const exercises = new Map()
  const drawer = createDrawer()
  try {
    for (const [done, id] of ids.entries()) {
      const exercise = await fetchExercise(id)
      throwIfAborted(signal)
      exercises.set(id, {
        exercise,
        drawing: await drawExercise(drawer, exercise),
      })
      onProgress?.(((done + 1) / Math.max(ids.length, 1)) * 0.8)
    }
  } finally {
    drawer.close()
  }
  throwIfAborted(signal)

  const measure = document.createElement('canvas').getContext('2d')
  const blocks = [headerBlock(measure, session, logo)]
  let number = 0
  for (const item of session.items) {
    if (item.type === 'TEXT') blocks.push(textBlock(measure, item.text))
    else {
      number += 1
      const { exercise, drawing } = exercises.get(item.exercise.id)
      blocks.push(exerciseBlock(measure, exercise, drawing, number, item.note))
    }
  }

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
  pdf.setProperties({ title: session.title, creator: 'StickLab' })
  return pdf.output('blob')
}

/** El inicio del ejercicio con el recorrido punteado de todos los pasos. */
function drawExercise(drawer, exercise) {
  const animation = parseAnimation(exercise.animation, exercise.sport)
  return drawer.draw({
    animation,
    sport: exercise.sport,
    stepIndex: 0,
    frame: frameAt(animation, 0),
    width: DRAWING_WIDTH,
    height: DRAWING_HEIGHT,
    trails: 'all',
  })
}

/** Logo, título y "02/12/2026 · Césped · Primera · 4 ejercicios · 55 min en total". */
function headerBlock(measure, session, logo) {
  const titleLines = wrap(measure, session.title, FONTS.title, CONTENT_WIDTH, 2)
  const count = session.items.filter((item) => item.type !== 'TEXT').length
  const [year, month, day] = session.date?.split('-') ?? []
  const meta = [
    session.date && `${day}/${month}/${year}`,
    SPORTS[session.sport],
    CATEGORIES[session.category],
    `${count} ${count === 1 ? 'ejercicio' : 'ejercicios'}`,
    `${session.totalMinutes} min en total`,
  ]
    .filter(Boolean)
    .join(' · ')

  const brandHeight = 44
  const titleLine = 56
  const height = brandHeight + 24 + titleLines.length * titleLine + 36 + 28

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
      text(ctx, meta, MARGIN, y + 24, FONTS.meta, COLORS.muted)
      ctx.fillStyle = COLORS.line
      ctx.fillRect(MARGIN, top + height - 2, CONTENT_WIDTH, 2)
    },
  }
}

/** Bloque de texto de la sesión: recuadro claro con una franja naranja a la izquierda. */
function textBlock(measure, value) {
  const padding = 20
  const lineHeight = 30
  const lines = wrap(
    measure,
    value,
    SESSION_FONTS.textBlock,
    CONTENT_WIDTH - padding * 2 - 6,
  )
  const height = padding * 2 + lines.length * lineHeight - 6

  return {
    height,
    draw(ctx, top) {
      ctx.fillStyle = NOTE_BACKGROUND
      roundedRect(ctx, MARGIN, top, CONTENT_WIDTH, height, 10)
      ctx.fill()
      ctx.fillStyle = COLORS.orange
      roundedRect(ctx, MARGIN, top, 6, height, 3)
      ctx.fill()
      let y = top + padding
      for (const line of lines) {
        text(
          ctx,
          line,
          MARGIN + 6 + padding,
          y + 20,
          SESSION_FONTS.textBlock,
          COLORS.text,
        )
        y += lineHeight
      }
    },
  }
}

/** Ejercicio: dibujo a la izquierda; número, título, datos, nota de la sesión y descripción a la derecha. */
function exerciseBlock(measure, exercise, drawing, number, note) {
  const titleLines = wrap(
    measure,
    exercise.title,
    SESSION_FONTS.exerciseTitle,
    INFO_WIDTH - 48,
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
  const metaLines = meta ? wrap(measure, meta, FONTS.meta, INFO_WIDTH) : []
  const notePadding = 14
  const noteLines = note
    ? wrap(measure, note, SESSION_FONTS.note, INFO_WIDTH - notePadding * 2)
    : []
  const noteHeight = note ? notePadding * 2 + 24 + noteLines.length * 26 : 0
  const description = exercise.description?.trim()
    ? wrap(
        measure,
        exercise.description.trim(),
        FONTS.body,
        INFO_WIDTH,
        DESCRIPTION_MAX_LINES,
      )
    : []

  const titleLine = 38
  const metaLine = 30
  const bodyLine = 28
  const infoHeight =
    titleLines.length * titleLine +
    8 +
    metaLines.length * metaLine +
    (note ? 14 + noteHeight : 0) +
    (description.length ? 14 + description.length * bodyLine : 0)
  const height = Math.max(DRAWING_HEIGHT, infoHeight)

  return {
    height,
    draw(ctx, top) {
      ctx.save()
      roundedRect(ctx, MARGIN, top, DRAWING_WIDTH, DRAWING_HEIGHT, 12)
      ctx.clip()
      ctx.drawImage(drawing, MARGIN, top, DRAWING_WIDTH, DRAWING_HEIGHT)
      ctx.restore()

      // Número en un círculo verde y el título al lado.
      let y = top
      ctx.fillStyle = COLORS.green
      ctx.beginPath()
      ctx.arc(INFO_X + 17, y + 19, 17, 0, Math.PI * 2)
      ctx.fill()
      ctx.textAlign = 'center'
      text(
        ctx,
        String(number),
        INFO_X + 17,
        y + 25,
        SESSION_FONTS.number,
        COLORS.white,
      )
      ctx.textAlign = 'left'
      for (const line of titleLines) {
        text(
          ctx,
          line,
          INFO_X + 48,
          y + 30,
          SESSION_FONTS.exerciseTitle,
          COLORS.text,
        )
        y += titleLine
      }
      y += 8
      for (const line of metaLines) {
        text(ctx, line, INFO_X, y + 22, FONTS.meta, COLORS.muted)
        y += metaLine
      }
      if (note) {
        y += 14
        ctx.fillStyle = NOTE_BACKGROUND
        roundedRect(ctx, INFO_X, y, INFO_WIDTH, noteHeight, 10)
        ctx.fill()
        text(
          ctx,
          'Nota para esta sesión',
          INFO_X + notePadding,
          y + notePadding + 17,
          SESSION_FONTS.noteLabel,
          '#c2410c',
        )
        let noteY = y + notePadding + 24
        for (const line of noteLines) {
          text(
            ctx,
            line,
            INFO_X + notePadding,
            noteY + 20,
            SESSION_FONTS.note,
            COLORS.text,
          )
          noteY += 26
        }
        y += noteHeight
      }
      if (description.length) {
        y += 14
        for (const line of description) {
          text(ctx, line, INFO_X, y + 20, FONTS.body, COLORS.text)
          y += bodyLine
        }
      }
    },
  }
}
