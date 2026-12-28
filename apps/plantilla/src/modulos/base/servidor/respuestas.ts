// Las respuestas, con sus cabeceras.

/** Lo del panel no se guarda en ninguna caché, no sale en buscadores y no se puede meter en otra página. */
export const PRIVADO = {
  'Cache-Control': 'no-store',
  'X-Robots-Tag': 'noindex, nofollow',
  'Referrer-Policy': 'same-origin',
  'X-Content-Type-Options': 'nosniff',
  'Content-Security-Policy': "frame-ancestors 'none'",
};

const JSON_UTF8 = { 'Content-Type': 'application/json; charset=utf-8' };

export type Responder = (datos: unknown, estado?: number) => Response;

/** Una respuesta del panel. */
export const json: Responder = (datos, estado = 200) => new Response(JSON.stringify(datos), { status: estado, headers: { ...PRIVADO, ...JSON_UTF8 } });

/** Una respuesta para la tienda. `cabeceras` agrega o cambia alguna. */
export const publico = (datos: unknown, estado = 200, cabeceras: Record<string, string> = {}) =>
  new Response(JSON.stringify(datos), { status: estado, headers: { ...JSON_UTF8, 'Cache-Control': 'no-store', ...cabeceras } });

/** Un error esperado: lo que devuelve un servicio cuando no puede hacer lo que le piden. */
export interface Problema {
  error: string;
  estado: number;
}
export const problema = (error: string, estado = 400): Problema => ({ error, estado });
export const esProblema = (r: unknown): r is Problema => typeof r === 'object' && r !== null && 'error' in r && 'estado' in r && typeof r.error === 'string';

/** Responde con lo que dio un servicio: los datos, o su error con el estado que le toca. */
export const responderCon = (r: object, responder: Responder = json) => (esProblema(r) ? responder({ error: r.error }, r.estado) : responder(r));

/** Lleva a otra página del panel. */
export function ir(a: string, cookies: string[] = []): Response {
  const cabeceras = new Headers({ ...PRIVADO, Location: a });
  for (const c of cookies) cabeceras.append('Set-Cookie', c);
  return new Response(null, { status: 303, headers: cabeceras });
}

/** Un archivo para descargar. */
export const descarga = (contenido: string, nombre: string, tipo: string) =>
  new Response(contenido, { headers: { 'Content-Type': tipo, 'Content-Disposition': `attachment; filename="${nombre}"`, 'Cache-Control': 'no-store' } });
