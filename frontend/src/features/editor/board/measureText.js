let context = null

/** Ancho en píxeles de un texto con una fuente de canvas ('600 15px "Instrument Sans"'). */
export function measureText(text, font) {
  context ??= document.createElement('canvas').getContext('2d')
  context.font = font
  return context.measureText(text).width
}
