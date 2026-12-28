import { json, responderCon } from '../../../base/servidor';
import type { RutaDelPanel } from '../../../equipo/servidor';
import * as servicio from './servicio';

const PRODUCTO = /^\/admin\/api\/productos\/([a-z0-9-]+)$/;
const CAMBIAR: RutaDelPanel['permisos'] = [{ uno: ['productos'], no: 'Tu rol no cambia precios ni agotados.' }];

export const rutasDeProductos: RutaDelPanel[] = [
  {
    metodo: 'GET',
    camino: '/admin/api/productos',
    // Ver precios lo puede quien vende (para responder clientes); cambiarlos, solo quien tiene el permiso.
    permisos: [{ uno: ['productos', 'pedidos.todo'], no: 'Tu rol no ve los productos.' }],
    atender: async ({ ctx }) => json(await servicio.productos(ctx)),
  },
  {
    metodo: 'PUT',
    camino: PRODUCTO,
    permisos: CAMBIAR,
    async atender({ ctx, yo, partes, peticion }) {
      const entrada = await peticion.json().catch(() => undefined);
      return responderCon(await servicio.guardarProducto(ctx, yo, partes[0], entrada));
    },
  },
  {
    metodo: 'DELETE',
    camino: PRODUCTO,
    permisos: CAMBIAR,
    atender: async ({ ctx, yo, partes }) => responderCon(await servicio.guardarProducto(ctx, yo, partes[0], null)),
  },
];
