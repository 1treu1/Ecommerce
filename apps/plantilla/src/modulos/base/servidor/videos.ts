// Los videos se entregan por partes. Safari (iPhone, iPad y Mac) pide primero los bytes 0-1 y, si no recibe
// un 206 con solo ese pedazo, no reproduce el video. Los archivos de dist salen siempre enteros (200), así
// que aquí se corta el pedazo pedido. Los videos de la tienda son cortos (menos de 1 MB) y caben en memoria.

export const esVideo = (ruta: string) => ruta.endsWith('.mp4');

/**
 * Lee la cabecera Range ("bytes=a-b", "bytes=a-" o "bytes=-n") para un archivo de `total` bytes.
 * Devuelve [inicio, fin] (los dos incluidos), 'fuera' si el pedazo no existe, o null si no se entiende
 * (varios pedazos a la vez, otra unidad): en ese caso se manda el archivo entero, como permite la norma.
 */
export function rango(cabecera: string | null, total: number): [number, number] | 'fuera' | null {
  const m = /^bytes=(\d*)-(\d*)$/.exec((cabecera ?? '').trim());
  if (!m || (m[1] === '' && m[2] === '')) return null;
  let inicio: number;
  let fin: number;
  if (m[1] === '') {
    // Los últimos n bytes.
    const n = Number(m[2]);
    if (n === 0) return 'fuera';
    inicio = Math.max(0, total - n);
    fin = total - 1;
  } else {
    inicio = Number(m[1]);
    fin = m[2] === '' ? total - 1 : Math.min(Number(m[2]), total - 1);
  }
  if (inicio >= total || inicio > fin) return 'fuera';
  return [inicio, fin];
}

/** Toma la respuesta entera de un archivo y devuelve el pedazo que pidió el navegador. */
export async function porPartes(peticion: Request, respuesta: Response): Promise<Response> {
  if (respuesta.status !== 200) return respuesta; // 304, 404 o un 206 que ya venga cortado
  const cabeceras = new Headers(respuesta.headers);
  cabeceras.set('Accept-Ranges', 'bytes');
  const pedido = peticion.headers.get('Range');
  // If-Range: si el archivo cambió desde que lo empezó a bajar, va entero.
  const siRango = peticion.headers.get('If-Range');
  const vigente = !siRango || siRango === respuesta.headers.get('ETag');
  if (!pedido || peticion.method !== 'GET' || !vigente) return new Response(respuesta.body, { status: 200, headers: cabeceras });

  const cuerpo = await respuesta.arrayBuffer();
  const total = cuerpo.byteLength;
  const r = rango(pedido, total);
  if (r === null) return new Response(cuerpo, { status: 200, headers: cabeceras });
  if (r === 'fuera') {
    cabeceras.set('Content-Range', `bytes */${total}`);
    cabeceras.delete('Content-Length');
    return new Response(null, { status: 416, headers: cabeceras });
  }
  const [inicio, fin] = r;
  cabeceras.set('Content-Range', `bytes ${inicio}-${fin}/${total}`);
  cabeceras.set('Content-Length', String(fin - inicio + 1));
  return new Response(cuerpo.slice(inicio, fin + 1), { status: 206, headers: cabeceras });
}
