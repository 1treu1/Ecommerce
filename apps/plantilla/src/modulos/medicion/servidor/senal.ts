// Lo que manda el navegador (src/scripts/medicion.ts), revisado antes de guardarlo, y las cuentas del mapa de calor.

const BOT = /bot|crawl|spider|slurp|facebookexternalhit|whatsapp|preview|headless|lighthouse|pagespeed|monitor|curl|wget|python|axios|node-fetch/i;
/** Robots, vistas previas de enlaces y herramientas: no se cuentan. */
export const esRobot = (ua: string) => !ua || BOT.test(ua);

/** Por el ancho de la ventana, que es lo que decide cómo se ve la página (y el mapa de calor). */
export const dispositivo = (ancho: number) => (ancho < 768 ? 'movil' : ancho < 1024 ? 'tableta' : 'escritorio');

/** Texto corto y limpio, o null. */
function texto(v: unknown, max = 120): string | null {
  if (typeof v !== 'string') return null;
  const t = v
    .replace(/[\u0000-\u001f]/g, '')
    .trim()
    .slice(0, max);
  return t || null;
}

/** Número entero dentro de un rango, o null. */
function entero(v: unknown, min: number, max: number): number | null {
  const n = Math.round(Number(v));
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : null;
}

/** Solo el dominio de donde vino, si es otro sitio. */
export function referente(v: string, propio: string): string | null {
  try {
    const host = new URL(v).hostname.replace(/^www\./, '');
    return host && host !== propio.replace(/^www\./, '') ? host.slice(0, 80) : null;
  } catch {
    return null;
  }
}

type Punto = [tipo: 'c' | 'm', x: number, y: number, veces: number];

export interface Senal {
  id: string;
  sesion: string;
  ruta: string;
  ref: string;
  utm_fuente: string | null;
  utm_medio: string | null;
  utm_campana: string | null;
  idioma: string | null;
  ancho: number;
  alto: number;
  duracion: number | null;
  scroll: number | null;
  clics: [string, number][];
  puntos: Punto[];
  eventos: { n: string; v: number }[];
}

const lista = (v: unknown, tope: number): any[] => (Array.isArray(v) ? v.slice(0, tope) : []);

const clicsDe = (v: unknown) =>
  lista(v, 60)
    .map((c) => [texto(c?.[0], 60), entero(c?.[1], 1, 500)])
    .filter((c): c is [string, number] => !!c[0] && !!c[1]);

const puntosDe = (v: unknown) =>
  lista(v, 1500)
    .map((p) => [p?.[0] === 'c' ? 'c' : 'm', entero(p?.[1], 0, 100), entero(p?.[2], 0, 1000), entero(p?.[3], 1, 5000)])
    .filter((p): p is Punto => p[1] !== null && p[2] !== null && !!p[3]);

const eventosDe = (v: unknown) =>
  lista(v, 40)
    .map((e) => ({ n: texto(e?.n, 40), v: Number.isFinite(Number(e?.v)) ? Math.round(Number(e.v)) : 0 }))
    .filter((e): e is { n: string; v: number } => !!e.n && /^[a-z_]+$/.test(e.n));

/**
 * Una señal revisada: rutas propias, números en su rango y listas con tope.
 * Lo que no cuadra se descarta en vez de guardarse. null si no es una visita.
 */
export function limpiar(entrada: unknown): Senal | null {
  if (!entrada || typeof entrada !== 'object') return null;
  const m = entrada as Record<string, unknown>;
  const id = texto(m.id, 40);
  const sesion = texto(m.sesion, 40);
  const ruta = texto(m.ruta, 200);
  if (!id || !sesion || !ruta || !ruta.startsWith('/') || !/^[\w-]+$/.test(id) || !/^[\w-]+$/.test(sesion)) return null;
  const utm = (m.utm && typeof m.utm === 'object' ? m.utm : {}) as Record<string, unknown>;
  return {
    id,
    sesion,
    ruta,
    ref: typeof m.ref === 'string' ? m.ref.slice(0, 300) : '',
    utm_fuente: texto(utm.fuente, 60),
    utm_medio: texto(utm.medio, 60),
    utm_campana: texto(utm.campana, 80),
    idioma: texto(m.idioma, 20),
    ancho: entero(m.ancho, 0, 10000) ?? 0,
    alto: entero(m.alto, 0, 10000) ?? 0,
    duracion: entero(m.duracion, 0, 6 * 3600 * 1000),
    scroll: entero(m.scroll, 0, 100),
    clics: clicsDe(m.clics),
    puntos: puntosDe(m.puntos),
    eventos: eventosDe(m.eventos),
  };
}

/** Suma los puntos de muchas visitas en una sola cuadrícula para el mapa de calor: [x, y, veces]. */
export function sumarPuntos(filas: string[], tipo: 'c' | 'm'): [number, number, number][] {
  const celdas = new Map<number, number>();
  for (const fila of filas) {
    let puntos: unknown;
    try {
      puntos = JSON.parse(fila);
    } catch {
      continue;
    }
    if (!Array.isArray(puntos)) continue;
    for (const [t, x, y, n] of puntos as Punto[]) {
      if (t !== tipo) continue;
      const clave = x * 10000 + y;
      celdas.set(clave, (celdas.get(clave) ?? 0) + n);
    }
  }
  return [...celdas].map(([clave, n]) => [Math.floor(clave / 10000), clave % 10000, n]);
}
