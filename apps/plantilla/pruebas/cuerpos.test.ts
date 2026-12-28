// Lo que llega mal armado se responde con un error claro (400, 403 o 404), nunca con una falla del servidor.
import { expect, test } from 'vitest';
import { RUTAS_DEL_PANEL, RUTAS_PUBLICAS } from '../worker/rutas';
import { abrirTienda, pedidoDe, solicitudDe } from './tienda';

const t = await abrirTienda();
const dueno = await t.persona('dueno');
const pedido = pedidoDe();
const solicitud = solicitudDe();
await t.pedir('/api/pedidos', { cuerpo: pedido });
await t.pedir('/api/solicitudes', { cuerpo: solicitud });

/** Una dirección de ejemplo para cada camino: lo que va entre paréntesis se cambia por algo que existe, si se puede. */
const EJEMPLOS: [patron: string, ejemplo: string][] = [
  ['(\\d{6}-[A-Z2-9]{4})', pedido.numero],
  ['([A-Z]{1,3}-\\d{6}-[A-Z2-9]{4})', solicitud.radicado],
  ['([a-z0-9-]+)', 'fruta'],
  ['([\\w-]{8,40})', 'una-foto-que-no-hay'],
  ['([\\w-]+)', 'nadie'],
  ['(.*)', 'nada'],
];
function direccion(camino: string | RegExp) {
  if (typeof camino === 'string') return camino;
  const ruta = EJEMPLOS.reduce((s, [patron, ejemplo]) => s.replaceAll(patron, ejemplo), camino.source.replaceAll('\\/', '/').replace(/^\^|\$$/g, ''));
  expect(ruta).toMatch(camino);
  return ruta;
}

const PUBLICAS = RUTAS_PUBLICAS.filter((r) => r.metodo !== 'GET').map((r) => ['POST', direccion(r.camino)]);
const DEL_PANEL = RUTAS_DEL_PANEL.filter((r) => r.metodo !== 'GET').map((r) => [r.metodo, direccion(r.camino)]);

test.each([...PUBLICAS, ...DEL_PANEL])('%s %s', async (metodo, ruta) => {
  for (const cuerpo of ['null', '7', '"texto"', '[]', 'no es json', '{"datos":null,"lineas":[null],"filas":[null],"orden":[null]}']) {
    const r = await t.pedir(ruta, { metodo, cuerpo, como: dueno });
    expect(r.estado, `${cuerpo} → ${r.texto}`).toBeLessThan(500);
  }
});
