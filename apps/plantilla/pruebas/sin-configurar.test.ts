// Un Worker recién creado, sin base, sin depósito de fotos y sin secretos: la tienda se ve igual y lo que
// necesita la base lo dice sin romperse.
import { expect, test } from 'vitest';
import { abrirTienda, pedidoDe, solicitudDe } from './tienda';

const t = await abrirTienda('', { sinConfigurar: true });

test('las páginas y el catálogo salen como se publicaron', async () => {
  for (const ruta of ['/', '/producto/fruta/', '/catalogo.json']) expect((await t.pedir(ruta)).estado).toBe(200);
});

test('lo que necesita la base responde con calma', async () => {
  expect((await t.pedir('/api/v', { cuerpo: { id: 'a', sesion: 'b', ruta: '/' } })).estado).toBe(204);
  expect((await t.pedir('/api/pedidos', { cuerpo: pedidoDe() })).estado).toBe(503);
  expect((await t.pedir('/api/pedidos/estado', { cuerpo: {} })).estado).toBe(405);
  expect((await t.pedir('/api/solicitudes', { cuerpo: solicitudDe() })).estado).toBe(405);
  expect((await t.pedir('/api/solicitudes/estado', { cuerpo: {} })).estado).toBe(405);
  expect((await t.pedir('/api/versiones')).cuerpo).toEqual({ versiones: [] });
  expect((await t.pedir('/fotos/una-foto-de-prueba-800.webp')).estado).toBe(404);
  for (const ruta of ['/admin/', '/admin/api/yo']) {
    const r = await t.pedir(ruta);
    expect([r.estado, r.texto]).toEqual([503, 'El panel todavía no está configurado.']);
  }
});

test('la limpieza de la noche no falla', async () => {
  await t.limpieza();
});
