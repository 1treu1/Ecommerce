import { cuerpoDe, descarga, diasDe, json, responderCon } from '../../../base/servidor';
import type { RutaDelPanel } from '../../../equipo/servidor';
import * as servicio from './servicio';

type Requisito = Exclude<RutaDelPanel['permisos'], string>[number];
const VER: Requisito = { uno: ['pedidos'], no: 'Tu rol no ve los pedidos.' };
const EXPORTAR: Requisito = { uno: ['pedidos.todo'], no: 'Tu rol no puede exportar pedidos.' };
const COBRAR: Requisito = { uno: ['pedidos.todo'], no: 'Tu rol no registra pagos.' };
const ENVIAR: Requisito = { uno: ['pedidos.bodega'], no: 'Tu rol no cambia el envío.' };

const UNO = '/admin/api/pedidos/(\\d{6}-[A-Z2-9]{4})';

const busqueda = (url: URL): servicio.Busqueda => ({
  dias: diasDe(url, 90, 3660),
  estado: url.searchParams.get('estado'),
  texto: url.searchParams.get('q') ?? '',
  producto: url.searchParams.get('producto') ?? '',
  conPruebas: url.searchParams.get('pruebas') === '1',
});

const cambiar = (que: string, permisos: RutaDelPanel['permisos'], hacer: typeof servicio.agregarNota): RutaDelPanel => ({
  metodo: 'POST',
  camino: new RegExp(`^${UNO}/${que}$`),
  permisos,
  atender: async ({ ctx, yo, partes, peticion }) => responderCon(await hacer(ctx, yo, partes[0], await cuerpoDe(peticion))),
});

export const rutasDeGestion: RutaDelPanel[] = [
  { metodo: 'GET', camino: '/admin/api/pedidos', permisos: [VER], atender: async ({ ctx, yo, url }) => json(await servicio.lista(ctx, yo, busqueda(url))) },
  {
    metodo: 'GET',
    camino: '/admin/api/pedidos.csv',
    permisos: [VER, EXPORTAR],
    async atender({ ctx, yo, url }) {
      const { contenido, nombre } = await servicio.hoja(ctx, yo, busqueda(url));
      return descarga(contenido, nombre, 'text/csv; charset=utf-8');
    },
  },
  {
    metodo: 'GET',
    camino: new RegExp(`^${UNO}$`),
    permisos: [VER],
    atender: async ({ ctx, yo, partes }) => responderCon(await servicio.detalle(ctx, yo, partes[0])),
  },
  cambiar('estado', [VER], servicio.cambiarEstado),
  cambiar('nota', [VER], servicio.agregarNota),
  cambiar('pago', [VER, COBRAR], servicio.registrarPago),
  cambiar('envio', [VER, ENVIAR], servicio.cambiarEnvio),
];
