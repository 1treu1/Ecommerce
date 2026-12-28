// Si un texto se lee sobre su fondo (WCAG 2.1, criterio 1.4.3): 4,5 a 1 o más.
import type { Marca } from './esquema';

type Color = keyof Marca['colores'];
const MINIMO = 4.5;

const canal = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const luz = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => canal(parseInt(hex.slice(i, i + 2), 16) / 255));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

/** De 1 (iguales) a 21 (negro sobre blanco). */
export function contraste(a: string, b: string): number {
  const [clara, oscura] = [luz(a), luz(b)].sort((x, y) => y - x);
  return (clara + 0.05) / (oscura + 0.05);
}

/** Qué texto va sobre qué fondo en las páginas, las islas y el panel. */
const PAREJAS: [texto: Color, fondo: Color][] = [
  ['foreground', 'background'],
  // Los enlaces van en el color principal, sobre la página y sobre las tarjetas.
  ['primary', 'background'],
  ['primary', 'card'],
  ['foreground', 'card'],
  ['foreground', 'secondary'],
  ['card-foreground', 'card'],
  ['primary-foreground', 'primary'],
  ['secondary-foreground', 'secondary'],
  ['muted-foreground', 'muted'],
  ['foreground', 'muted'],
  ['muted-foreground', 'background'],
  ['muted-foreground', 'card'],
  ['accent-foreground', 'accent'],
  ['destructive', 'background'],
  ['destructive', 'card'],
  // El pie va al revés: el fondo de la página sobre el color del texto, con los títulos en el de acento.
  ['background', 'foreground'],
  ['accent', 'foreground'],
];

export const textosQueNoSeLeen = ({ colores }: Pick<Marca, 'colores'>) =>
  PAREJAS.map(([texto, fondo]) => ({ texto, fondo, contraste: contraste(colores[texto], colores[fondo]) })).filter((x) => x.contraste < MINIMO);
