// La tabla de rutas públicas. Cada ruta dice qué exige, y eso se revisa aquí, una sola vez, antes de llamarla.
// Las del panel tienen su propia tabla, con permisos: src/modulos/equipo/servidor/panel/rutas.ts.
import type { ExecutionContext } from '@cloudflare/workers-types';
import { abrirContexto, type Contexto, type Entorno } from './entorno';
import { mismoSitio } from './peticiones';
import { publico, type Responder } from './respuestas';

export type Metodo = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

/** Lo que recibe la función que atiende una ruta. */
export interface Llegada {
  peticion: Request;
  url: URL;
  /** Lo que capturó el camino: en /fotos/([a-z]+), el nombre. */
  partes: string[];
  ctx: Contexto;
  /** Los archivos publicados (dist), para las rutas que los entregan cambiados. */
  archivos(peticion: Request): Promise<Response>;
}

export interface RutaPublica {
  camino: string | RegExp;
  /** Con otro método responde 405. Sin esto, la ruta recibe cualquiera. */
  metodo?: Metodo;
  /** Qué responde en una tienda recién creada, sin base. O se dice que esta ruta no la usa. */
  sinBase: (() => Response) | 'no la usa';
  /** Solo se acepta desde las páginas de la tienda. */
  soloDesdeLaTienda?: true;
  maximoBytes?: number;
  /** Cómo se responde lo que se rechaza aquí. */
  responder?: Responder;
  atender(l: Llegada): Response | Promise<Response>;
}

/** Si el camino es el de la ruta, lo que capturó; si no, null. */
export function partesDe(camino: string | RegExp, ruta: string): string[] | null {
  if (typeof camino === 'string') return camino === ruta ? [] : null;
  return camino.exec(ruta)?.slice(1) ?? null;
}

const pesa = (peticion: Request) => Number(peticion.headers.get('content-length') ?? 0);

export const llegada = (peticion: Request, url: URL, env: Entorno, ejecucion: ExecutionContext, partes: string[]): Llegada => ({
  peticion,
  url,
  partes,
  ctx: abrirContexto(env, url.origin, ejecucion),
  archivos: (p) => env.ASSETS.fetch(p),
});

/** Atiende una ruta pública. null si ninguna es la suya. */
export async function atenderPublica(rutas: RutaPublica[], peticion: Request, url: URL, env: Entorno, ejecucion: ExecutionContext): Promise<Response | null> {
  for (const r of rutas) {
    const partes = partesDe(r.camino, url.pathname);
    if (!partes) continue;
    const responder = r.responder ?? publico;
    if (r.metodo && peticion.method !== r.metodo) return responder({ error: 'No' }, 405);
    if (r.sinBase !== 'no la usa' && !env.BASE) return r.sinBase();
    if (r.soloDesdeLaTienda && !mismoSitio(peticion, url)) return responder({ error: 'Solo desde la tienda' }, 403);
    if (r.maximoBytes && pesa(peticion) > r.maximoBytes) return responder({ error: 'Muy grande' }, 413);
    return r.atender(llegada(peticion, url, env, ejecucion, partes));
  }
  return null;
}
