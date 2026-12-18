import { describe, expect, it } from 'vitest'
import { parseAnimation } from '../editor/animation'
import { emptySheet } from '../exercises/sheet'
import { fromAssistant } from './fromAssistant'

const current = {
  sheet: { ...emptySheet('ROLLER'), title: 'Viejo', category: 'U14' },
  animation: { ...parseAnimation(null, 'ROLLER'), framing: 'half' },
}

describe('fromAssistant', () => {
  it('arma la ficha y la pizarra, y descarta lo inválido', () => {
    const { sheet, animation } = fromAssistant(
      {
        sheet: {
          title: ' 2 contra 1 ',
          objective: 'OVERLOAD',
          category: 'NO_EXISTE',
          durationMinutes: 15,
        },
        animation: {
          elements: [
            { id: 'a1', type: 'player', team: 'A', number: 1 },
            { id: 'ball1', type: 'ball' },
            { id: 'x', type: 'dragon' },
          ],
          zones: [{ shape: 'rect', x: 1, y: 1, width: 5, height: 5 }],
          steps: [
            { positions: { a1: { x: 10, y: 10 }, ball1: { x: 10.6, y: 10 } } },
            { positions: { a1: { x: 500, y: 10 } }, pauseSeconds: 3 },
          ],
        },
      },
      current,
    )

    expect(sheet).toMatchObject({
      title: '2 contra 1',
      sport: 'ROLLER',
      objective: 'OVERLOAD',
      category: '',
      durationMinutes: '15',
      description: '', // no vino: queda como estaba
    })
    expect(animation.elements.map((e) => e.id)).toEqual(['a1', 'ball1'])
    expect(animation.zones).toHaveLength(1)
    expect(animation.framing).toBe('half') // no vino: queda como estaba
    // Fuera de la cancha se lleva al margen (40 + 2 m); la bocha sigue donde estaba.
    expect(animation.steps[1].positions.a1.x).toBe(42)
    expect(animation.steps[1].positions.ball1.x).toBe(10.6)
  })

  it('un ejercicio traído de otro deporte cambia el deporte', () => {
    const { sheet } = fromAssistant(
      {
        sheet: { title: 'Salida', sport: 'FIELD' },
        animation: { steps: [{}] },
      },
      current,
    )
    expect(sheet.sport).toBe('FIELD')
    expect(sheet.category).toBe('U14')
  })
})
