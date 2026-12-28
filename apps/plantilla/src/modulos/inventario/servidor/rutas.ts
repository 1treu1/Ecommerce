// La pestaña «Inventario» del panel. Los lotes muestran clientes: para verlos hace falta también poder ver pedidos.
import { negocio } from '../../../negocio';
import { cuerpoDe, descarga, diasDe, json, responderCon } from '../../base/servidor';
import type { LlegadaAlPanel, RutaDelPanel } from '../../equipo/servidor';
import * as cambios from './cambios/servicio';
import * as existencias from './existencias/servicio';

type Requisito = Exclude<RutaDelPanel['permisos'], string>[number];
const VER: Requisito = { uno: ['inventario', 'pedidos.todo'], no: 'Tu rol no ve el inventario.' };
const VER_CLIENTES: Requisito = { uno: ['pedidos'], no: 'Tu rol no ve los pedidos ni sus clientes.' };
const CAMBIAR: Requisito = { uno: ['inventario'], no: 'Tu rol no cambia el inventario.' };

/** Los movimientos que se piden: ?dias=90 y, para una sola presentación, ?p=producto|1 kg. */
function cuales({ url }: LlegadaAlPanel) {
  const [slug, etiqueta] = (url.searchParams.get('p') ?? '').split('|');
  return { dias: diasDe(url, 90, 3660), de: slug && etiqueta ? { slug, etiqueta } : null };
}

const cambiar = (que: string, hacer: typeof cambios.ajuste): RutaDelPanel => ({
  metodo: 'POST',
  camino: `/admin/api/inventario/${que}`,
  permisos: [VER, CAMBIAR],
  atender: async ({ ctx, yo, peticion }) => responderCon(await hacer(ctx, yo, await cuerpoDe(peticion))),
});

const encendido: RutaDelPanel[] = [
  { metodo: 'GET', camino: '/admin/api/inventario', permisos: [VER], atender: async ({ ctx, yo }) => json(await existencias.resumen(ctx, yo)) },
  {
    metodo: 'GET',
    camino: '/admin/api/inventario/movimientos',
    permisos: [VER],
    async atender(l) {
      const { dias, de } = cuales(l);
      return json(await existencias.movimientos(l.ctx, dias, de));
    },
  },
  {
    metodo: 'GET',
    camino: '/admin/api/inventario/movimientos.csv',
    permisos: [VER],
    async atender(l) {
      const { dias, de } = cuales(l);
      const { contenido, nombre } = await existencias.hoja(l.ctx, l.yo, dias, de);
      return descarga(contenido, nombre, 'text/csv; charset=utf-8');
    },
  },
  {
    metodo: 'GET',
    camino: '/admin/api/inventario/lote',
    permisos: [VER, VER_CLIENTES],
    async atender({ ctx, yo, url }) {
      const [slug, etiqueta, lote] = ['slug', 'etiqueta', 'lote'].map((k) => url.searchParams.get(k) ?? '');
      if (!slug || !etiqueta || !lote) return json({ error: 'Elige la presentación y el lote.' }, 400);
      return json(await existencias.quienLlevo(ctx, yo, { slug, etiqueta }, lote.slice(0, 40)));
    },
  },
  cambiar('entradas', cambios.entradas),
  cambiar('ajuste', cambios.ajuste),
  cambiar('conteo', cambios.conteo),
  cambiar('control', cambios.control),
];

/** Con el inventario apagado en la ficha (negocio.modulos.inventario), el panel no tiene estas direcciones. */
export const rutasDeInventario = negocio.modulos.inventario ? encendido : [];
