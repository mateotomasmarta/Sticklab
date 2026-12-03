import { COURTS } from './animation'

// Plantillas para arrancar un ejercicio: formaciones de equipo y armados de ejercicios típicos.
// Posiciones en metros sobre la cancha acostada; el Equipo A defiende el arco de la izquierda y
// ataca hacia la derecha. Solo traen elementos (sin flechas ni zonas).
//
// - `kind: 'formation'`: un equipo (A); se puede poner solo o con el Equipo B enfrentado (espejado).
// - `kind: 'drill'`: un armado fijo con los dos equipos, bocha y conos.
//
// Elemento: { type, team?, number?, x, y }. Arqueros sin número.

const player = (team, number, x, y) => ({ type: 'player', team, number, x, y })
const goalkeeper = (team, x, y) => ({ type: 'goalkeeper', team, x, y })
const ball = (x, y) => ({ type: 'ball', x, y })
const cone = (x, y) => ({ type: 'cone', x, y })

/** Numera jugadores del equipo desde `first` en el orden en que vienen las posiciones. */
const line = (team, first, points) =>
  points.map(([x, y], index) => player(team, first + index, x, y))

const ROLLER = [
  {
    id: 'roller-121',
    kind: 'formation',
    name: '1-2-1 (rombo)',
    elements: [
      goalkeeper('A', 3.8, 10),
      ...line('A', 2, [
        [11, 10],
        [17, 5],
        [17, 15],
        [24, 10],
      ]),
    ],
  },
  {
    id: 'roller-22',
    kind: 'formation',
    name: '2-2 (cuadrado)',
    elements: [
      goalkeeper('A', 3.8, 10),
      ...line('A', 2, [
        [12, 6],
        [12, 14],
        [22, 6],
        [22, 14],
      ]),
    ],
  },
  {
    id: 'roller-112',
    kind: 'formation',
    name: '1-1-2',
    elements: [
      goalkeeper('A', 3.8, 10),
      ...line('A', 2, [
        [11, 10],
        [16, 10],
        [23, 6],
        [23, 14],
      ]),
    ],
  },
  {
    id: 'roller-2v1',
    kind: 'drill',
    name: '2 contra 1',
    elements: [
      ...line('A', 2, [
        [20, 6],
        [20, 14],
      ]),
      player('B', 2, 28, 10),
      goalkeeper('B', 36.2, 10),
      ball(21, 6.8),
    ],
  },
  {
    id: 'roller-3v2',
    kind: 'drill',
    name: '3 contra 2',
    elements: [
      ...line('A', 2, [
        [18, 10],
        [22, 4.5],
        [22, 15.5],
      ]),
      ...line('B', 2, [
        [28, 7],
        [28, 13],
      ]),
      goalkeeper('B', 36.2, 10),
      ball(19, 10.8),
    ],
  },
  {
    id: 'roller-rondo',
    kind: 'drill',
    name: 'Rondo 4 contra 2',
    elements: [
      cone(16, 6),
      cone(24, 6),
      cone(24, 14),
      cone(16, 14),
      ...line('A', 2, [
        [20, 6],
        [24, 10],
        [20, 14],
        [16, 10],
      ]),
      ...line('B', 2, [
        [19, 9],
        [21, 11],
      ]),
      ball(20, 6.9),
    ],
  },
]

// Césped: arcos en x = 0 y x = 91,4, en el medio del ancho (27,5). Postes a 1,83 m del centro.
const FIELD = [
  {
    id: 'field-433',
    kind: 'formation',
    name: '4-3-3',
    elements: [
      goalkeeper('A', 2.5, 27.5),
      ...line('A', 2, [
        [18, 8],
        [18, 20],
        [18, 35],
        [18, 47],
        [33, 14],
        [33, 27.5],
        [33, 41],
        [48, 9],
        [48, 27.5],
        [48, 46],
      ]),
    ],
  },
  {
    id: 'field-3331',
    kind: 'formation',
    name: '1-3-3-3 (con líbero)',
    elements: [
      goalkeeper('A', 2.5, 27.5),
      ...line('A', 2, [
        [11, 27.5],
        [21, 12],
        [21, 27.5],
        [21, 43],
        [34, 14],
        [34, 27.5],
        [34, 41],
        [48, 9],
        [48, 27.5],
        [48, 46],
      ]),
    ],
  },
  {
    id: 'field-442',
    kind: 'formation',
    name: '4-4-2',
    elements: [
      goalkeeper('A', 2.5, 27.5),
      ...line('A', 2, [
        [18, 8],
        [18, 20],
        [18, 35],
        [18, 47],
        [32, 8],
        [32, 20],
        [32, 35],
        [32, 47],
        [45, 20],
        [45, 35],
      ]),
    ],
  },
  {
    id: 'field-buildup',
    kind: 'drill',
    name: 'Salida desde el fondo',
    elements: [
      goalkeeper('A', 2.5, 27.5),
      ...line('A', 2, [
        [14, 8],
        [16, 20],
        [16, 35],
        [14, 47],
        [25, 27.5],
      ]),
      ...line('B', 9, [
        [30, 12],
        [32, 27.5],
        [30, 43],
      ]),
      ball(17, 21),
    ],
  },
  {
    id: 'field-pc-attack',
    kind: 'drill',
    name: 'Córner corto a favor',
    elements: shortCorner('A', 'B'),
  },
  {
    id: 'field-pc-defense',
    kind: 'drill',
    name: 'Córner corto en contra',
    // El mismo armado en el arco propio, con los equipos cambiados.
    elements: mirror(shortCorner('B', 'A'), COURTS.FIELD.length),
  },
  {
    id: 'field-rondo',
    kind: 'drill',
    name: 'Rondo 4 contra 2',
    elements: [
      cone(39.7, 21.5),
      cone(51.7, 21.5),
      cone(51.7, 33.5),
      cone(39.7, 33.5),
      ...line('A', 2, [
        [45.7, 21.5],
        [51.7, 27.5],
        [45.7, 33.5],
        [39.7, 27.5],
      ]),
      ...line('B', 2, [
        [44.5, 26.3],
        [46.9, 28.7],
      ]),
      ball(45.7, 22.5),
    ],
  },
]

/** Córner corto sobre el arco de la derecha: `attack` ataca y `defense` defiende. */
function shortCorner(attack, defense) {
  const end = COURTS.FIELD.length
  return [
    // Lanzador sobre la línea de fondo, a 10 m del poste.
    player(attack, 2, end, 27.5 + 1.83 + 10),
    ball(end - 0.6, 27.5 + 1.83 + 10),
    // Atacantes esperando afuera del área (14,63 m desde cada poste).
    ...line(attack, 3, [
      [75, 27.5],
      [75.5, 20.5],
      [75.5, 34.5],
      [79, 14.5],
    ]),
    goalkeeper(defense, end - 0.8, 27.5),
    // Defensores detrás de la línea de fondo.
    ...line(defense, 2, [
      [end + 1, 23.5],
      [end + 1, 31.5],
      [end + 2.5, 20],
      [end + 2.5, 35],
    ]),
  ]
}

/** Espeja un armado de izquierda a derecha. */
function mirror(elements, length) {
  return elements.map((element) => ({
    ...element,
    x: Math.round((length - element.x) * 100) / 100,
  }))
}

export const TEMPLATES = { ROLLER, FIELD }

/** Metros libres entre los dos equipos a cada lado de la mitad de la cancha. */
const HALF_GAP = { ROLLER: 3, FIELD: 6 }

/**
 * Elementos de una plantilla listos para agregar. Con `bothTeams` (formaciones), suma el
 * Equipo B espejado del otro lado; para que no se pisen, cada equipo se achica a su mitad
 * (los jugadores se acercan a su arco; el arquero queda donde está).
 */
export function templateElements(template, sport, bothTeams = false) {
  if (template.kind !== 'formation' || !bothTeams) return template.elements
  const { length } = COURTS[sport]
  const players = template.elements.filter((e) => e.type !== 'goalkeeper')
  const farthest = Math.max(...players.map((element) => element.x))
  const factor = Math.min(1, (length / 2 - HALF_GAP[sport]) / farthest)
  const own = template.elements.map((element) =>
    element.type === 'goalkeeper'
      ? element
      : { ...element, x: Math.round(element.x * factor * 100) / 100 },
  )
  const rival = mirror(own, length).map((element) => ({
    ...element,
    team: 'B',
  }))
  return [...own, ...rival]
}
