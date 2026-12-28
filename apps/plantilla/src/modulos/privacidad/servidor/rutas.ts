import { cuerpoDe, descarga, esProblema, json, responderCon } from '../../base/servidor';
import type { RutaDelPanel } from '../../equipo/servidor';
import { negocio } from '../../../negocio';
import * as servicio from './servicio';

const DATOS: RutaDelPanel['permisos'] = [{ uno: ['datos'], no: 'Tu rol no maneja datos personales.' }];
const celularDe = (url: URL) => url.searchParams.get('celular') ?? '';

const cambiar = (que: string, hacer: typeof servicio.anonimizar): RutaDelPanel => ({
  metodo: 'POST',
  camino: `/admin/api/datos/${que}`,
  permisos: DATOS,
  atender: async ({ ctx, yo, peticion }) => responderCon(await hacer(ctx, yo, await cuerpoDe(peticion))),
});

export const rutasDePrivacidad: RutaDelPanel[] = [
  {
    metodo: 'GET',
    camino: '/admin/api/datos',
    permisos: DATOS,
    atender: async ({ ctx, yo, url }) => responderCon(await servicio.buscar(ctx, yo, celularDe(url))),
  },
  {
    metodo: 'GET',
    camino: '/admin/api/datos/exportar',
    permisos: DATOS,
    async atender({ ctx, yo, url }) {
      const r = await servicio.exportar(ctx, yo, celularDe(url));
      return esProblema(r) ? responderCon(r) : descarga(r.contenido, r.nombre, 'application/json; charset=utf-8');
    },
  },
  {
    metodo: 'GET',
    camino: '/admin/api/datos/consentimientos',
    permisos: DATOS,
    atender: async ({ ctx, yo, url }) => json(await servicio.prueba(ctx, yo, (url.searchParams.get('referencia') ?? '').slice(0, 30))),
  },
  // Con las promociones apagadas en la ficha (negocio.modulos.promociones), no hay a quién dejar de mandárselas.
  ...(negocio.modulos.promociones ? [cambiar('promociones', servicio.retirarPromociones)] : []),
  cambiar('corregir', servicio.corregir),
  cambiar('anonimizar', servicio.anonimizar),
];
