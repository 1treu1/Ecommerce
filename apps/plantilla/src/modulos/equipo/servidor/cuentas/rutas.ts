import { cuerpoDe, json, responderCon } from '../../../base/servidor';
import { ROLES } from '../../permisos';
import type { RutaDelPanel } from '../panel/rutas';
import * as servicio from './servicio';

const DUENO: RutaDelPanel['permisos'] = [{ uno: ['equipo'], no: 'Solo el Dueño puede ver y cambiar el equipo.' }];
const PERSONA = '/admin/api/equipo/([\\w-]+)';

export const rutasDeCuentas: RutaDelPanel[] = [
  {
    metodo: 'GET',
    camino: '/admin/api/yo',
    permisos: 'todo el equipo',
    atender: async ({ yo }) =>
      json({ id: yo.id, nombre: yo.nombre, correo: yo.correo, rol: yo.rol, rolNombre: ROLES[yo.rol]?.nombre ?? yo.rol, permisos: yo.permisos }),
  },
  {
    metodo: 'POST',
    camino: '/admin/api/yo/clave',
    permisos: 'todo el equipo',
    atender: async ({ ctx, yo, peticion }) => responderCon(await servicio.cambiarMiClave(ctx, yo, await cuerpoDe(peticion))),
  },
  {
    metodo: 'GET',
    camino: '/admin/api/actividad',
    permisos: DUENO,
    async atender({ ctx, url }) {
      const filtro = (url.searchParams.get('q') ?? '').trim().slice(0, 60);
      return json({ actividad: await servicio.actividad(ctx, filtro) });
    },
  },
  { metodo: 'GET', camino: '/admin/api/equipo', permisos: DUENO, atender: async ({ ctx }) => json(await servicio.equipo(ctx)) },
  {
    metodo: 'POST',
    camino: '/admin/api/equipo',
    permisos: DUENO,
    atender: async ({ ctx, yo, peticion }) => responderCon(await servicio.invitar(ctx, yo, await cuerpoDe(peticion))),
  },
  {
    metodo: 'POST',
    camino: new RegExp(`^${PERSONA}/restablecer$`),
    permisos: DUENO,
    atender: async ({ ctx, yo, partes }) => responderCon(await servicio.restablecer(ctx, yo, partes[0])),
  },
  {
    metodo: 'POST',
    camino: new RegExp(`^${PERSONA}/cerrar-sesiones$`),
    permisos: DUENO,
    atender: async ({ ctx, yo, partes }) => responderCon(await servicio.cerrarSesiones(ctx, yo, partes[0])),
  },
  {
    metodo: 'PATCH',
    camino: new RegExp(`^${PERSONA}$`),
    permisos: DUENO,
    atender: async ({ ctx, yo, partes, peticion }) => responderCon(await servicio.cambiarAcceso(ctx, yo, partes[0], await cuerpoDe(peticion))),
  },
];
