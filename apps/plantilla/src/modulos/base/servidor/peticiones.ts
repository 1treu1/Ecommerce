// Leer una petición: de dónde viene, quién la manda y qué trae.

/** Lo que se sabe de quien se conecta. La IP solo se guarda en la prueba de las autorizaciones. */
export interface Conexion {
  ip: string | null;
  navegador: string;
}

export const conexionDe = (peticion: Request): Conexion => ({
  ip: peticion.headers.get('cf-connecting-ip'),
  navegador: peticion.headers.get('user-agent') ?? '',
});

/** Los cambios solo se aceptan desde la propia tienda, no desde otro sitio. */
export function mismoSitio(peticion: Request, url: URL): boolean {
  const origen = peticion.headers.get('origin');
  return (!origen || origen === url.origin) && (peticion.headers.get('sec-fetch-site') ?? 'same-origin') === 'same-origin';
}

/** Lee una cookie. */
export function leerCookie(peticion: Request, nombre: string): string | null {
  for (const parte of (peticion.headers.get('cookie') ?? '').split(';')) {
    const [k, ...v] = parte.trim().split('=');
    if (k === nombre) return v.join('=');
  }
  return null;
}

/** Lo que llegó en JSON, sin revisar: cada campo se valida antes de usarlo. */
export type Cuerpo = Record<string, unknown>;
/** null si lo que llegó no es un objeto: ni un texto suelto ni un `null` sirven de pedido. */
export async function leerJson(peticion: Request): Promise<Cuerpo | null> {
  const r = await peticion.json().catch(() => null);
  return typeof r === 'object' ? (r as Cuerpo | null) : null;
}
/** Igual, pero si no sirve lo deja vacío: el servicio dice qué falta. */
export const cuerpoDe = async (peticion: Request): Promise<Cuerpo> => (await leerJson(peticion)) ?? {};

/** Los días que pide un reporte (?dias=), entre 1 y un máximo. */
export const diasDe = (url: URL, porDefecto: number, maximo: number) => Math.min(maximo, Math.max(1, Number(url.searchParams.get('dias')) || porDefecto));
