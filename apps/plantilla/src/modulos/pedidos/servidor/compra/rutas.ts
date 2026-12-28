import {
  conexionDe,
  cuerpoDe,
  esProblema,
  leerJson,
  mismoSitio,
  publico,
  responderCon,
  type Cuerpo,
  type Llegada,
  type Responder,
  type RutaPublica,
} from '../../../base/servidor';
import type { Pedido } from '../repositorio';
import * as servicio from './servicio';

/** Lo de un pedido no sale en buscadores. */
const privado: Responder = (datos, estado) => publico(datos, estado, { 'X-Robots-Tag': 'noindex' });

/** Las dos rutas del enlace de seguimiento. El número y el código llegan en el cuerpo, nunca en la dirección. */
const delEnlace = (camino: string, seguir: (l: Llegada, p: Pedido, e: Cuerpo) => Promise<Response>): RutaPublica => ({
  camino,
  metodo: 'POST',
  sinBase: () => privado({ error: 'No' }, 405),
  responder: privado,
  async atender(l) {
    const conexion = conexionDe(l.peticion);
    if (await servicio.consultaDemasiado(l.ctx, conexion)) return privado({ error: 'Demasiadas consultas' }, 429);
    const e = await cuerpoDe(l.peticion);
    const p = await servicio.pedidoDelEnlace(l.ctx, e);
    return esProblema(p) ? responderCon(p, privado) : seguir(l, p, e);
  },
});

export const rutasDeCompra: RutaPublica[] = [
  {
    camino: '/api/pedidos',
    sinBase: () => privado({ error: 'Sin base' }, 503),
    soloDesdeLaTienda: true,
    maximoBytes: 32768,
    responder: privado,
    async atender({ ctx, peticion }) {
      const e = await leerJson(peticion);
      if (!e) return privado({ error: 'No es JSON' }, 400);
      return responderCon(await servicio.crear(ctx, conexionDe(peticion), e), privado);
    },
  },
  delEnlace('/api/pedidos/estado', async ({ ctx }, p) => privado(await servicio.seguimiento(ctx, p))),
  delEnlace('/api/pedidos/estado/cancelar', async ({ ctx, peticion, url }, p, e) => {
    if (!mismoSitio(peticion, url)) return privado({ error: 'Solo desde la tienda' }, 403);
    return responderCon(await servicio.pedirCancelacion(ctx, p, e), privado);
  }),
];
