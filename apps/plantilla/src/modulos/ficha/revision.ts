// La revisión completa: la forma de los datos, lo que se contradice y lo que falta. La usan la construcción y el generador.
import { z } from 'astro/zod';
import { malEscrito, type FichaEntera } from './errores';
import { esquemaExpediente, esquemaMarca, esquemaNegocio, esquemaServicios, esquemaZonas } from './esquema';
import { enUnaFrase, loQueFalta, loQueFrena, type Pendiente } from './falta';

export interface Revision {
  /** Mal escrito: no se construye nunca. */
  errores: string[];
  /** Todo lo que falta. */
  falta: Pendiente[];
  /** Lo que falta y no deja estar en el estado que dice la ficha. */
  frenan: Pendiente[];
}

const PARTES = [
  ['negocio', 'src/negocio.ts', 'negocio', esquemaNegocio],
  ['expediente', 'src/negocio.ts', 'expediente', esquemaExpediente],
  ['zonas', 'src/data/envios.ts', 'zonas', esquemaZonas],
  ['servicios', 'src/data/envios.ts', 'servicios', esquemaServicios],
  ['marca', 'src/data/marca.ts', 'marca', esquemaMarca],
] as const;

/** «vendedor.correo» en `src/negocio.ts`: … */
const deLaForma = (f: FichaEntera): string[] =>
  PARTES.flatMap(([parte, archivo, nombre, esquema]) => {
    const r = (esquema as z.ZodType).safeParse(f[parte]);
    return r.success ? [] : r.error.issues.map((i) => `${i.message} (\`${[nombre, ...i.path].join('.')}\`, en \`${archivo}\`)`);
  });

export function revisar(f: FichaEntera, hoy: string): Revision {
  const errores = deLaForma(f);
  // Con la forma dañada, lo demás no se puede leer.
  if (errores.length) return { errores, falta: [], frenan: [] };
  const falta = loQueFalta(f, hoy);
  return { errores: malEscrito(f), falta, frenan: loQueFrena(falta, f.negocio.estado) };
}

const renglones = (titulo: string, lista: string[]) => (lista.length ? [titulo, ...lista.map((x) => `  • ${x}`)].join('\n') : '');

/** Por qué no se construye. null = se puede. */
export function motivoDelFreno(r: Revision, estado: string): string | null {
  const partes = [
    renglones('La ficha tiene datos que no cuadran:', r.errores),
    renglones(`La tienda no puede estar en «${estado}» todavía:`, r.frenan.map(enUnaFrase)),
  ].filter(Boolean);
  return partes.length ? partes.join('\n') : null;
}

/** Lo que falta y no frena, para mostrarlo al construir. */
export const avisos = (r: Revision) =>
  renglones('Qué falta (la tienda se construye igual):', r.falta.filter((p) => !r.frenan.includes(p)).map(enUnaFrase));
