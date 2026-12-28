import { negocio } from '../../../../negocio';
import { cuerpoDe, responderCon, type Llegada, type RutaPublica } from '../../../base/servidor';
import type { RutaDelPanel } from '../../../equipo/servidor';
import * as servicio from './servicio';

/** GET /fotos/<id>-<ancho>.<ext> */
async function servirFoto({ ctx, partes }: Llegada) {
  const m = partes[0].match(/^([\w-]{8,40})-(\d{2,4})\.(webp|jpg)$/);
  const archivo = m && (await servicio.archivoDeFoto(ctx, m[1], m[2], m[3]));
  if (!archivo) return new Response('No existe', { status: 404 });
  return new Response(archivo.body as unknown as ReadableStream, {
    headers: {
      'Content-Type': m[3] === 'jpg' ? 'image/jpeg' : 'image/webp',
      'Cache-Control': 'public, max-age=31536000, immutable',
      ETag: archivo.httpEtag,
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

/** Con las fotos del panel apagadas en la ficha (negocio.modulos.fotosDesdeElPanel), no hay R2 ni estas direcciones. */
const encendidas = negocio.modulos.fotosDesdeElPanel;

export const rutasDeFotos: RutaPublica[] = encendidas ? [{ camino: /^\/fotos\/(.*)$/, sinBase: 'no la usa', atender: servirFoto }] : [];

const CAMBIAR: RutaDelPanel['permisos'] = [{ uno: ['productos'], no: 'Tu rol no cambia las fotos.' }];
const DE_UN_PRODUCTO = /^\/admin\/api\/fotos\/([a-z0-9-]+)$/;
const UNA_FOTO = /^\/admin\/api\/fotos\/([a-z0-9-]+)\/([\w-]{8,40})$/;

export const rutasDeFotosEnElPanel: RutaDelPanel[] = !encendidas ? [] : [
  {
    metodo: 'GET',
    camino: DE_UN_PRODUCTO,
    permisos: CAMBIAR,
    atender: async ({ ctx, partes }) => responderCon(await servicio.fotosDe(ctx, partes[0])),
  },
  {
    metodo: 'POST',
    camino: DE_UN_PRODUCTO,
    permisos: CAMBIAR,
    async atender({ ctx, yo, partes, peticion }) {
      // Si lo que llega no es un formulario, queda vacío y el servicio dice qué falta.
      const f = await peticion.formData().catch(() => new FormData());
      const { alt, origen, permiso, pie, derecho, ancho, alto } = Object.fromEntries(f);
      const archivos = servicio.ANCHOS.map((w) => [w, f.get(`foto-${w}`)] as const).filter((x): x is [number, File] => !!x[1] && typeof x[1] === 'object');
      return responderCon(await servicio.subirFoto(ctx, yo, partes[0], { alt, origen, permiso, pie, derecho, ancho, alto, archivos }));
    },
  },
  {
    metodo: 'PUT',
    camino: /^\/admin\/api\/fotos\/([a-z0-9-]+)\/orden$/,
    permisos: CAMBIAR,
    atender: async ({ ctx, yo, partes, peticion }) => responderCon(await servicio.ordenarFotos(ctx, yo, partes[0], await cuerpoDe(peticion))),
  },
  {
    metodo: 'PATCH',
    camino: UNA_FOTO,
    permisos: CAMBIAR,
    atender: async ({ ctx, yo, partes, peticion }) => responderCon(await servicio.cambiarFoto(ctx, yo, partes[0], partes[1], await cuerpoDe(peticion))),
  },
  {
    metodo: 'DELETE',
    camino: UNA_FOTO,
    permisos: CAMBIAR,
    atender: async ({ ctx, yo, partes }) => responderCon(await servicio.borrarFoto(ctx, yo, partes[0], partes[1])),
  },
];
