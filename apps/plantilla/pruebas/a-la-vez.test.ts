// Dos cosas al mismo tiempo: dos clics, dos personas del equipo o dos clientes por lo último que queda. Puede
// ganar cualquiera, pero solo una, y la base no queda a medias.
import { expect, test } from 'vitest';
import { abrirTienda, pedidoDe } from './tienda';

const t = await abrirTienda('', { alAzar: true });
const dueno = await t.persona('dueno');
const VECES = [1, 2, 3, 4];

const crear = async (cambios: Record<string, unknown> = {}) => {
  const p = pedidoDe(cambios, { mayorDeEdad: true });
  expect((await t.pedir('/api/pedidos', { cuerpo: p, ip: `10.0.0.${Math.floor(t.ahora / 1000) % 200}` })).estado).toBe(200);
  return p.numero;
};
const mover = (numero: string, a: string) => t.pedir(`/admin/api/pedidos/${numero}/estado`, { como: dueno, cuerpo: { a, nota: 'A la vez' } });

test.each(VECES)('el mismo pedido mandado dos veces queda una sola vez (%i)', async (n) => {
  const p = pedidoDe();
  await Promise.all([1, 2].map(() => t.pedir('/api/pedidos', { cuerpo: p, ip: `10.1.1.${n}` })));
  expect(await t.filas('SELECT COUNT(*) AS n FROM pedidos WHERE numero = ?', p.numero)).toEqual([{ n: 1 }]);
  expect(await t.filas('SELECT COUNT(*) AS n FROM consentimientos WHERE referencia = ?', p.numero)).toEqual([{ n: 3 }]);
});

test.each(VECES)('una lo envía y otra lo cancela: solo gana una (%i)', async () => {
  const numero = await crear();
  for (const a of ['confirmado', 'preparacion']) await mover(numero, a);
  const [gana, pierde] = (await Promise.all(['enviado', 'cancelado'].map((a) => mover(numero, a)))).map((r) => r.estado).sort();
  expect(gana).toBe(200);
  expect([400, 409]).toContain(pierde);
  expect(await t.filas("SELECT COUNT(*) AS n FROM pedido_historial WHERE numero = ? AND de = 'preparacion'", numero)).toEqual([{ n: 1 }]);
});

test.each(VECES)('dos confirmaciones no venden dos veces lo último que queda (%i)', async () => {
  const licor = { slug: 'licor', etiqueta: '750 ml' };
  await t.pedir('/admin/api/inventario/conteo', { como: dueno, cuerpo: { ...licor, contado: 3 } });
  const lineas = [{ slug: 'licor', presentacion: '750 ml', cantidad: 3 }];
  const numeros = [await crear({ lineas }), await crear({ lineas })];
  const r = await Promise.all(numeros.map((n) => mover(n, 'confirmado')));
  expect(r.map((x) => x.estado).sort()).toEqual([200, 409]);
  const [gano] = numeros.filter((_, i) => r[i].estado === 200);
  expect(await t.filas("SELECT pedido, d_reservado FROM inventario WHERE slug = 'licor' AND tipo = 'reserva' ORDER BY id DESC LIMIT 1")).toEqual([
    { pedido: gano, d_reservado: 3 },
  ]);
  await mover(gano, 'cancelado');
});
