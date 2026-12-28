// R21 con todo apagado a la vez: inventario, medición, fotos del panel, promociones, «Nosotros» y anuncios. En el
// servidor, lo apagado no deja rastro: sus direcciones responden como cualquiera que no existe, ningún rol lo nombra, la
// tarea de la noche no lo toca y sus tablas siguen ahí, vacías, para encenderlo después solo con publicar. Lo de las
// páginas (el menú, las políticas y el código que se descarga) se revisa construyendo la tienda así (tasks.md, T30).
import { expect, test } from 'vitest';
import { ROLES, type Rol } from '../src/modulos/equipo';
import { abrirTienda, pedidoDe } from './tienda';

const t = await abrirTienda(
  'Object.assign(negocio.modulos, { inventario: false, medicion: false, fotosDesdeElPanel: false, promociones: false, nosotros: false, anuncios: false });',
);
const dueno = await t.persona('dueno');

test('sus direcciones del panel responden como una que no existe', async () => {
  const otra = await t.pedir('/admin/api/no-existe', { como: dueno });
  const rutas: [string, unknown?][] = [
    ['/admin/api/inventario'],
    ['/admin/api/inventario/entradas', { filas: [] }],
    ['/admin/api/resumen'],
    ['/admin/api/calor'],
    ['/admin/api/fotos/fruta'],
    ['/admin/api/fotos/fruta/orden', { orden: [] }],
    ['/admin/api/datos/promociones', { celular: '3001234567' }],
  ];
  for (const [ruta, cuerpo] of rutas) {
    const r = await t.pedir(ruta, { como: dueno, cuerpo });
    expect([ruta, r.estado, r.cuerpo]).toEqual([ruta, otra.estado, otra.cuerpo]);
  }
});

test('sus direcciones públicas, también', async () => {
  const otra = await t.pedir('/api/no-existe', { cuerpo: { id: 'visita-1' } });
  const visita = await t.pedir('/api/v', { cuerpo: { id: 'visita-1' } });
  expect([visita.estado, visita.texto]).toEqual([otra.estado, otra.texto]);
  const otraFoto = await t.pedir('/no-existe/foto.webp');
  const foto = await t.pedir('/fotos/fruta/foto.webp');
  expect([foto.estado, foto.texto]).toEqual([otraFoto.estado, otraFoto.texto]);
});

test('ningún rol tiene el permiso de algo apagado', async () => {
  for (const rol of Object.keys(ROLES) as Rol[]) {
    const yo = (await t.pedir('/admin/api/yo', { como: rol === 'dueno' ? dueno : await t.persona(rol) })).cuerpo;
    expect([rol, yo.permisos.filter((p: string) => ['inventario', 'visitas'].includes(p))]).toEqual([rol, []]);
  }
});

test('un pedido no guarda promociones, aunque el navegador diga que las acepta', async () => {
  const p = pedidoDe({}, { aceptaPromociones: true });
  expect((await t.pedir('/api/pedidos', { cuerpo: p })).estado).toBe(200);
  expect(await t.filas('SELECT promociones FROM pedidos WHERE numero = ?', p.numero)).toEqual([{ promociones: 0 }]);
  const documentos = (await t.filas('SELECT documento FROM consentimientos WHERE referencia = ? ORDER BY id', p.numero)).map((f) => f.documento);
  expect(documentos).toEqual(['terminos', 'datos']);
});

test('la tarea de la noche no lo toca, y sus tablas siguen ahí, vacías', async () => {
  await t.limpieza();
  for (const tabla of ['inventario', 'inventario_control', 'visitas', 'sales', 'fotos', 'galerias']) expect([tabla, await t.filas(`SELECT * FROM ${tabla}`)]).toEqual([tabla, []]);
  expect((await t.pedir('/admin/api/yo', { como: dueno })).estado).toBe(200);
});
