// Una tienda con el inventario apagado en la ficha: no queda rastro en la tienda ni en el panel.
import { expect, test } from 'vitest';
import { abrirTienda, pedidoDe } from './tienda';

const t = await abrirTienda('negocio.modulos.inventario = false');
const dueno = await t.persona('dueno');

test('sus direcciones no existen, como cualquier otra que no exista', async () => {
  const otra = await t.pedir('/admin/api/no-existe', { como: dueno });
  for (const [ruta, cuerpo] of [['/admin/api/inventario'], ['/admin/api/inventario/movimientos.csv'], ['/admin/api/inventario/entradas', { filas: [] }]] as [
    string,
    unknown,
  ][]) {
    const r = await t.pedir(ruta, { como: dueno, cuerpo });
    expect([r.estado, r.cuerpo]).toEqual([otra.estado, otra.cuerpo]);
  }
});

test('ningún rol tiene el permiso del inventario', async () => {
  const yo = (await t.pedir('/admin/api/yo', { como: dueno })).cuerpo;
  expect(yo.permisos).not.toContain('inventario');
});

test('lo que haya en la base no se usa: ni agota la tienda ni frena los pedidos', async () => {
  await t.db.prepare("INSERT INTO inventario_control (slug, etiqueta, activo, umbral, desde) VALUES ('fruta', '1 kg', 1, NULL, 1)").run();
  expect((await t.pedir('/catalogo.json')).cabeceras.etag).toBe('"de-dist"');
  const p = pedidoDe();
  expect((await t.pedir('/api/pedidos', { cuerpo: p })).estado).toBe(200);
  for (const a of ['confirmado', 'preparacion', 'enviado'])
    expect((await t.pedir(`/admin/api/pedidos/${p.numero}/estado`, { como: dueno, cuerpo: { a } })).cuerpo).toEqual({ ok: true });
  expect((await t.pedir(`/admin/api/pedidos/${p.numero}`, { como: dueno })).cuerpo.inventario).toBeNull();
  expect(await t.filas('SELECT * FROM inventario')).toEqual([]);
});
