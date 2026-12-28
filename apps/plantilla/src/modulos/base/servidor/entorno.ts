// Lo que Cloudflare le entrega al Worker y lo que de ahí necesita un caso de uso.
import type { D1Database, D1PreparedStatement, ExecutionContext, R2Bucket } from '@cloudflare/workers-types';

export type Base = D1Database;
/** Una sentencia lista para la base. Las que deben pasar juntas van en un solo `db.batch`. */
export type Sentencia = D1PreparedStatement;
/** Un pedazo de consulta que escribe el dueño de la tabla para que otro módulo lo use: `IN (SELECT …)`. */
export interface Subconsulta {
  sql: string;
  args: (string | number)[];
}

/** Las conexiones y los secretos, con los nombres de wrangler.jsonc. En un Worker recién creado puede faltar cualquiera. */
export interface Entorno {
  ASSETS: { fetch(peticion: Request): Promise<Response> };
  BASE?: D1Database;
  FOTOS?: R2Bucket;
  CLAVE_ADMIN?: string;
  FIRMA_ADMIN?: string;
  SELLO?: string;
}

/** Lo que recibe un servicio: con esto trabaja, sin saber nada de peticiones ni de respuestas. */
export interface Contexto {
  db: Base;
  /** El depósito de fotos. Si no se ha creado, la tienda sigue sin las fotos del panel. */
  fotos?: R2Bucket;
  secretos: { firma: string; sello: string; claveVieja?: string };
  /** La dirección de la tienda, sin barra al final: https://… */
  origen: string;
  /** Un archivo publicado (de dist), como texto. null si no está. */
  publicado(ruta: string): Promise<string | null>;
  /** Trabajo que puede terminar después de responder. */
  despues(tarea: Promise<unknown>): void;
}

export function abrirContexto(env: Entorno, origen: string, ejecucion: Pick<ExecutionContext, 'waitUntil'>): Contexto {
  return {
    // Quien atiende una ruta que usa la base revisa antes que exista (rutas.ts y el panel).
    db: env.BASE as Base,
    fotos: env.FOTOS,
    secretos: { firma: String(env.FIRMA_ADMIN), sello: String(env.SELLO ?? env.FIRMA_ADMIN), claveVieja: env.CLAVE_ADMIN },
    origen,
    async publicado(ruta) {
      const r = await env.ASSETS.fetch(new Request(new URL(ruta, origen)));
      return r.ok ? r.text() : null;
    },
    despues: (tarea) => ejecucion.waitUntil(tarea),
  };
}
