// Los cuartos de la casa, en el orden en que se recorren.
// `vista` es el pedazo del dibujo de la casa que se muestra: [x, y, ancho, alto].

export const cuartos = {
  cocina: {
    nombre: 'Cocina',
    frase: 'Todo a la vista, sin desocupar la alacena.',
    fondo: '#f4d588',
    vista: [248, 214, 390, 510],
  },
  ropas: {
    nombre: 'Zona de ropas',
    frase: 'Lavas, secas y barres en dos metros.',
    fondo: '#bcd0b0',
    vista: [14, 290, 268, 351],
  },
  alcoba: {
    nombre: 'Alcoba',
    frase: 'Lo de todos los días, a la mano. Lo demás, sellado.',
    fondo: '#e3a9a3',
    vista: [22, 0, 390, 510],
  },
  bano: {
    nombre: 'Baño',
    frase: 'El champú, fuera del piso.',
    fondo: '#c5d4ee',
    vista: [378, 60, 268, 351],
  },
} as const;

export type IdCuarto = keyof typeof cuartos;
export const idsCuartos = Object.keys(cuartos) as [IdCuarto, ...IdCuarto[]];
