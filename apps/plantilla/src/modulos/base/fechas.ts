// Días hábiles en Colombia: lunes a viernes, sin festivos.
// Las fechas se manejan en UTC a medianoche para que no dependan de la zona horaria del cliente.

const DIA = 86_400_000;

const dia = (año: number, mes: number, d: number) => new Date(Date.UTC(año, mes - 1, d));
const mas = (f: Date, dias: number) => new Date(f.getTime() + dias * DIA);
const clave = (f: Date) => f.toISOString().slice(0, 10);

/** El día de hoy en Colombia. */
export function hoyEnColombia(ahora = new Date()): Date {
  const [a, m, d] = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Bogota' }).format(ahora).split('-').map(Number);
  return dia(a, m, d);
}

function domingoDePascua(año: number): Date {
  const a = año % 19;
  const b = Math.floor(año / 100);
  const c = año % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const n = h + l - 7 * m + 114;
  return dia(año, Math.floor(n / 31), (n % 31) + 1);
}

/** Pasa la fecha al lunes siguiente, si no cae en lunes (Ley 51 de 1983). */
const alLunes = (f: Date) => mas(f, (8 - f.getUTCDay()) % 7);

const porAño = new Map<number, Set<string>>();

export function festivos(año: number): Set<string> {
  const guardado = porAño.get(año);
  if (guardado) return guardado;

  const pascua = domingoDePascua(año);
  const lista = [
    dia(año, 1, 1),
    dia(año, 5, 1),
    dia(año, 7, 20),
    dia(año, 8, 7),
    dia(año, 12, 8),
    dia(año, 12, 25),
    mas(pascua, -3), // Jueves Santo
    mas(pascua, -2), // Viernes Santo
    alLunes(dia(año, 1, 6)),
    alLunes(dia(año, 3, 19)),
    alLunes(dia(año, 6, 29)),
    alLunes(dia(año, 8, 15)),
    alLunes(dia(año, 10, 12)),
    alLunes(dia(año, 11, 1)),
    alLunes(dia(año, 11, 11)),
    mas(pascua, 43), // Ascensión
    mas(pascua, 64), // Corpus Christi
    mas(pascua, 71), // Sagrado Corazón
  ];
  const claves = new Set(lista.map(clave));
  porAño.set(año, claves);
  return claves;
}

export function esHabil(f: Date): boolean {
  const semana = f.getUTCDay();
  return semana !== 0 && semana !== 6 && !festivos(f.getUTCFullYear()).has(clave(f));
}

/** El enésimo día hábil después de `desde`. */
export function sumarHabiles(desde: Date, dias: number): Date {
  let f = desde;
  for (let faltan = dias; faltan > 0;) {
    f = mas(f, 1);
    if (esHabil(f)) faltan--;
  }
  return f;
}

const formato = new Intl.DateTimeFormat('es-CO', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  timeZone: 'UTC',
});

/** "viernes 11 de diciembre" */
export const enPalabras = (f: Date) => formato.format(f).replace(',', '');

/** Cuándo confirmamos, cuándo sale y entre qué fechas llega un pedido hecho en `pedido`. */
export function calendario(pedido: Date, [minimo, maximo]: [number, number]) {
  return {
    sale: sumarHabiles(pedido, 1),
    desde: sumarHabiles(pedido, minimo),
    hasta: sumarHabiles(pedido, maximo),
  };
}

/** Día y hora en Colombia (UTC-5 todo el año) para un instante en milisegundos. */
export function enColombia(ms: number): { dia: string; hora: number } {
  const d = new Date(ms - 5 * 3600 * 1000);
  return { dia: d.toISOString().slice(0, 10), hora: d.getUTCHours() };
}

/** El día de Colombia de hace n días, para filtrar por rango. */
export const diaHace = (ms: number, n: number) => enColombia(ms - n * DIA).dia;
