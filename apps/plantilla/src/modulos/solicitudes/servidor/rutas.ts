import { conexionDe, cuerpoDe, json, leerJson, publico, responderCon, type RutaPublica } from '../../base/servidor';
import type { RutaDelPanel } from '../../equipo/servidor';
import * as servicio from './servicio';

const NO = () => publico({ error: 'No' }, 405);

export const rutasDeSolicitudes: RutaPublica[] = [
  {
    camino: '/api/solicitudes',
    metodo: 'POST',
    sinBase: NO,
    soloDesdeLaTienda: true,
    maximoBytes: 16384,
    async atender({ ctx, peticion }) {
      const e = await leerJson(peticion);
      if (!e) return publico({ error: 'No es JSON' }, 400);
      return responderCon(await servicio.radicar(ctx, conexionDe(peticion), e), publico);
    },
  },
  {
    camino: '/api/solicitudes/estado',
    metodo: 'POST',
    sinBase: NO,
    async atender({ ctx, peticion }) {
      const e = await cuerpoDe(peticion);
      return responderCon(await servicio.seguimiento(ctx, conexionDe(peticion), String(e.r ?? ''), String(e.c ?? '')), publico);
    },
  },
];

const VER: RutaDelPanel['permisos'] = [{ uno: ['solicitudes'], no: 'Tu rol no ve las solicitudes.' }];
const UNA = '/admin/api/solicitudes/([A-Z]{1,3}-\\d{6}-[A-Z2-9]{4})';

export const rutasDeSolicitudesEnElPanel: RutaDelPanel[] = [
  {
    metodo: 'GET',
    camino: '/admin/api/solicitudes',
    permisos: VER,
    atender: async ({ ctx, url }) => json(await servicio.lista(ctx, url.searchParams.get('todas') === '1')),
  },
  {
    metodo: 'GET',
    camino: new RegExp(`^${UNA}$`),
    permisos: VER,
    atender: async ({ ctx, partes }) => responderCon(await servicio.detalle(ctx, partes[0])),
  },
  {
    metodo: 'POST',
    camino: new RegExp(`^${UNA}/estado$`),
    permisos: VER,
    atender: async ({ ctx, yo, partes, peticion }) => responderCon(await servicio.cambiarEstado(ctx, yo, partes[0], await cuerpoDe(peticion))),
  },
];
