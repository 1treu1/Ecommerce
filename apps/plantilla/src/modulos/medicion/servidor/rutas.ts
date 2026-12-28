import { negocio } from '../../../negocio';
import { conexionDe, diasDe, json, type Llegada, type RutaPublica } from '../../base/servidor';
import type { RutaDelPanel } from '../../equipo/servidor';
import { esRobot, limpiar } from './senal';
import { mapaDeCalor, registrarVisita, resumen, type Lugar } from './servicio';

const NADA = () => new Response(null, { status: 204, headers: { 'Cache-Control': 'no-store' } });
const MAXIMO = 65536;

/** POST /api/v. Responde siempre lo mismo: el navegador no espera nada, y un robot no aprende nada. */
async function recibir({ peticion, ctx }: Llegada) {
  const conexion = conexionDe(peticion);
  if (peticion.method !== 'POST' || esRobot(conexion.navegador)) return NADA();
  if (Number(peticion.headers.get('content-length') ?? 0) > MAXIMO) return NADA();
  let senal;
  try {
    const cuerpo = await peticion.text();
    if (cuerpo.length > MAXIMO) return NADA();
    senal = limpiar(JSON.parse(cuerpo));
  } catch {
    return NADA();
  }
  if (senal) await registrarVisita(ctx, senal, conexion, (peticion as Request & { cf?: Lugar }).cf ?? {});
  return NADA();
}

/** Con la medición apagada en la ficha (negocio.modulos.medicion), la tienda no recibe visitas ni el panel las muestra. */
const encendida = negocio.modulos.medicion;

export const rutasDeMedicion: RutaPublica[] = encendida ? [{ camino: '/api/v', sinBase: NADA, atender: recibir }] : [];

const VER: RutaDelPanel['permisos'] = [{ uno: ['visitas'], no: 'Tu rol no ve las visitas.' }];

export const rutasDeMedicionEnElPanel: RutaDelPanel[] = !encendida ? [] : [
  { metodo: 'GET', camino: '/admin/api/resumen', permisos: VER, atender: async ({ ctx, url }) => json(await resumen(ctx, diasDe(url, 30, 400))) },
  {
    metodo: 'GET',
    camino: '/admin/api/calor',
    permisos: VER,
    async atender({ ctx, url }) {
      const q = url.searchParams;
      return json(await mapaDeCalor(ctx, diasDe(url, 30, 400), q.get('ruta') || '/', q.get('dispositivo'), q.get('tipo') === 'c' ? 'c' : 'm'));
    },
  },
];
