// Quién puede hacer qué en el panel: cada ruta, con cada rol, sin sesión y desde otro sitio. Si se agrega una
// ruta al panel, va también en esta lista.
import { describe, expect, test } from 'vitest';
import { partesDe } from '../src/modulos/base/servidor';
import { RUTAS_DEL_PANEL } from '../worker/rutas';
import { abrirTienda, pedidoDe, solicitudDe, type Persona } from './tienda';

const t = await abrirTienda();
const gente: Record<string, Persona> = {
  dueno: await t.persona('dueno'),
  ventas: await t.persona('ventas'),
  bodega: await t.persona('bodega'),
  lectura: await t.persona('lectura'),
  'lectura + productos': await t.persona('lectura', { precios: true }),
};

const pedido = pedidoDe();
const solicitud = solicitudDe();
await t.pedir('/api/pedidos', { cuerpo: pedido });
await t.pedir('/api/solicitudes', { cuerpo: solicitud });
await t.pedir(`/admin/api/pedidos/${pedido.numero}/estado`, { como: gente.dueno, cuerpo: { a: 'confirmado' } });

const P = `/admin/api/pedidos/${pedido.numero}`;
const S = `/admin/api/solicitudes/${solicitud.radicado}`;
const TODOS = ['dueno', 'ventas', 'bodega', 'lectura', 'lectura + productos'];
const VISITAS = ['dueno', 'ventas', 'lectura', 'lectura + productos'];
const PEDIDOS = ['dueno', 'ventas', 'bodega'];
const VENDER = ['dueno', 'ventas'];
const PRODUCTOS = ['dueno', 'lectura + productos'];
const BODEGA = ['dueno', 'bodega'];
const DUENO = ['dueno'];

// [método, dirección, quiénes pueden]. Las que cambian algo van con datos vacíos: pasar el permiso y que
// falten datos da 400, y no pasarlo da 403.
const RUTAS: [string, string, string[]][] = [
  ['GET', '/admin/api/yo', TODOS],
  ['POST', '/admin/api/yo/clave', TODOS],
  ['GET', '/admin/api/resumen', VISITAS],
  ['GET', '/admin/api/calor', VISITAS],
  ['GET', '/admin/api/ventas', VISITAS],
  ['GET', '/admin/api/productos', [...VENDER, 'lectura + productos']],
  ['PUT', '/admin/api/productos/fruta', PRODUCTOS],
  ['DELETE', '/admin/api/productos/fruta', PRODUCTOS],
  ['GET', '/admin/api/fotos/fruta', PRODUCTOS],
  ['POST', '/admin/api/fotos/fruta', PRODUCTOS],
  ['PUT', '/admin/api/fotos/fruta/orden', PRODUCTOS],
  ['PATCH', '/admin/api/fotos/fruta/una-foto-que-no-hay', PRODUCTOS],
  ['DELETE', '/admin/api/fotos/fruta/una-foto-que-no-hay', PRODUCTOS],
  ['GET', '/admin/api/pedidos', PEDIDOS],
  ['GET', '/admin/api/pedidos.csv', VENDER],
  ['GET', P, PEDIDOS],
  ['POST', `${P}/estado`, PEDIDOS],
  ['POST', `${P}/nota`, PEDIDOS],
  ['POST', `${P}/pago`, VENDER],
  ['POST', `${P}/envio`, PEDIDOS],
  ['GET', '/admin/api/solicitudes', VENDER],
  ['GET', S, VENDER],
  ['POST', `${S}/estado`, VENDER],
  ['GET', '/admin/api/datos?celular=3001234567', VENDER],
  ['GET', '/admin/api/datos/exportar?celular=3001234567', VENDER],
  ['GET', '/admin/api/datos/consentimientos?referencia=x', VENDER],
  ['POST', '/admin/api/datos/promociones', VENDER],
  ['POST', '/admin/api/datos/corregir', VENDER],
  ['POST', '/admin/api/datos/anonimizar', VENDER],
  ['GET', '/admin/api/inventario', PEDIDOS],
  ['GET', '/admin/api/inventario/movimientos', PEDIDOS],
  ['GET', '/admin/api/inventario/movimientos.csv', PEDIDOS],
  ['GET', '/admin/api/inventario/lote?slug=fruta&etiqueta=1%20kg&lote=A', PEDIDOS],
  ['POST', '/admin/api/inventario/entradas', BODEGA],
  ['POST', '/admin/api/inventario/ajuste', BODEGA],
  ['POST', '/admin/api/inventario/conteo', BODEGA],
  ['POST', '/admin/api/inventario/control', BODEGA],
  ['GET', '/admin/api/equipo', DUENO],
  ['GET', '/admin/api/actividad', DUENO],
  ['POST', '/admin/api/equipo', DUENO],
  ['PATCH', '/admin/api/equipo/nadie', DUENO],
  ['POST', '/admin/api/equipo/nadie/restablecer', DUENO],
  ['POST', '/admin/api/equipo/nadie/cerrar-sesiones', DUENO],
];

test('en la lista están todas las rutas del panel', () => {
  const probada = (r: (typeof RUTAS_DEL_PANEL)[number]) => RUTAS.some(([metodo, ruta]) => metodo === r.metodo && partesDe(r.camino, ruta.split('?')[0]));
  expect(RUTAS_DEL_PANEL.filter((r) => !probada(r)).map((r) => `${r.metodo} ${r.camino}`)).toEqual([]);
  expect(RUTAS_DEL_PANEL).toHaveLength(RUTAS.length);
});

const cuerpoDe = (metodo: string, ruta: string) =>
  metodo === 'GET' || metodo === 'DELETE' ? undefined : ruta === '/admin/api/fotos/fruta' ? new URLSearchParams() : {};

describe('cada ruta del panel con cada rol', () => {
  test.each(RUTAS)('%s %s', async (metodo, ruta, pueden) => {
    const pasan = [];
    for (const [rol, como] of Object.entries(gente)) {
      const r = await t.pedir(ruta, { metodo, como, cuerpo: cuerpoDe(metodo, ruta) });
      expect([200, 400, 403, 404]).toContain(r.estado);
      if (r.estado !== 403) pasan.push(rol);
      else expect(r.cuerpo.error).toMatch(/^(Tu rol no |Solo el Dueño )/);
    }
    expect(pasan).toEqual(pueden);
  });

  test.each(RUTAS)('sin sesión: %s %s', async (metodo, ruta) => {
    const r = await t.pedir(ruta, { metodo, cuerpo: cuerpoDe(metodo, ruta) });
    expect([r.estado, r.cuerpo]).toEqual([401, { error: 'Sin sesión' }]);
  });
});

describe('desde otro sitio no se cambia nada', () => {
  const cambian = RUTAS.filter(([metodo]) => metodo !== 'GET');
  const deCuentas = ([, ruta]: (typeof RUTAS)[number]) => /\/(equipo|yo)\b/.test(ruta);
  // Las cuentas van al final: antes de la ronda 006 solo las protegía la cookie, que es SameSite=Strict.
  test.each([...cambian.filter((r) => !deCuentas(r)), ...cambian.filter(deCuentas)])('%s %s', async (metodo, ruta) => {
    const r = await t.pedir(ruta, { metodo, como: gente.dueno, cuerpo: cuerpoDe(metodo, ruta), desdeOtroSitio: true });
    expect([r.estado, r.cuerpo]).toEqual([403, { error: 'Solo se puede cambiar desde el panel.' }]);
  });
});

describe('las sesiones', () => {
  test('vencida, inventada o de alguien sin acceso no sirve', async () => {
    const otra: Persona = { ...gente.dueno, cookie: 'inventada' };
    expect((await t.pedir('/admin/api/yo', { como: otra })).estado).toBe(401);
    await t.db.prepare('UPDATE personas SET activo = 0 WHERE id = ?').bind(gente.bodega.id).run();
    expect((await t.pedir('/admin/api/yo', { como: gente.bodega })).estado).toBe(401);
    await t.db.prepare('UPDATE sesiones SET vence = ? WHERE persona = ?').bind(t.ahora, gente.ventas.id).run();
    expect((await t.pedir('/admin/api/yo', { como: gente.ventas })).estado).toBe(401);
  });

  test('una ruta que no existe responde 404 a cualquiera con sesión', async () => {
    for (const ruta of ['/admin/api/', '/admin/api/no-existe', '/admin/api/yo/otra'])
      expect((await t.pedir(ruta, { como: gente.dueno })).cuerpo).toEqual({ error: 'No existe' });
  });
});
