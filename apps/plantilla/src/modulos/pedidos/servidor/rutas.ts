// Las rutas de pedidos: las de la tienda y las del panel.
import { diasDe, json } from '../../base/servidor';
import type { RutaDelPanel } from '../../equipo/servidor';
import { rutasDeCompra } from './compra/rutas';
import { rutasDeGestion } from './gestion/rutas';
import { ventas } from './ventas/servicio';

export const rutasDePedidos = rutasDeCompra;

export const rutasDePedidosEnElPanel: RutaDelPanel[] = [
  {
    metodo: 'GET',
    camino: '/admin/api/ventas',
    permisos: [{ uno: ['reportes'], no: 'Tu rol no ve las ventas.' }],
    atender: async ({ ctx, url }) => json(await ventas(ctx, diasDe(url, 30, 400))),
  },
  ...rutasDeGestion,
];
