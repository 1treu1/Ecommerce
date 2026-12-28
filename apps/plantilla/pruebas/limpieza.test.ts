// La limpieza de cada noche: qué se borra, qué queda sin datos de la persona y qué no se toca. Los plazos son
// los de src/modulos/legal/plazos.ts.
import { expect, test } from 'vitest';
import { CONSERVAR } from '../src/modulos/legal';
import { abrirTienda, pedidoDe, solicitudDe } from './tienda';

const t = await abrirTienda();
const dueno = await t.persona('dueno');
const DIA = 86400_000;

const crear = async (cambios: Record<string, unknown> = {}) => {
  const p = pedidoDe({ lineas: [{ slug: 'dulce', presentacion: '50 g', cantidad: 2 }], envio: 'transportadora', ...cambios });
  await t.pedir('/api/pedidos', { cuerpo: p, ip: `10.0.3.${Math.floor(t.ahora / 1000) % 200}` });
  return p.numero;
};
const radicar = async (cambios: Record<string, unknown> = {}) => {
  const s = solicitudDe(cambios);
  await t.pedir('/api/solicitudes', { cuerpo: s, ip: `10.0.4.${Math.floor(t.ahora / 1000) % 200}` });
  return s.radicado;
};
const mover = async (numero: string, ...estados: string[]) => {
  for (const a of estados) expect((await t.pedir(`/admin/api/pedidos/${numero}/estado`, { como: dueno, cuerpo: { a, nota: 'Prueba' } })).estado).toBe(200);
};
const responder = (r: string) => t.pedir(`/admin/api/solicitudes/${r}/estado`, { como: dueno, cuerpo: { a: 'respondida', nota: 'Quedó resuelto.' } });
const estadoDe = async (numero: string) => (await t.filas('SELECT estado, nombre, anonimizado FROM pedidos WHERE numero = ?', numero))[0] ?? null;

await t.pedir('/admin/api/inventario/entradas', { como: dueno, cuerpo: { filas: [{ slug: 'dulce', etiqueta: '50 g', cantidad: 50 }] } });
const dePrueba = await crear({ prueba: true });
await mover(dePrueba, 'confirmado');
const sinConfirmar = await crear();
const cancelado = await crear();
await mover(cancelado, 'cancelado');
const vendido = await crear();
await mover(vendido, 'confirmado', 'preparacion', 'enviado', 'entregado');
const pqrDePrueba = await radicar({ prueba: true });
const pqrSuelta = await radicar();
await responder(pqrSuelta);
const pqrDeVenta = await radicar({ pedido: vendido });
await responder(pqrDeVenta);
const pqrAbierta = await radicar();
await t.pedir('/admin/api/datos/promociones', { como: dueno, cuerpo: { celular: '3001234567', radicado: 'P-1' } });

test('el primer día no se borra nada', async () => {
  const antes = await t.filas(
    'SELECT (SELECT COUNT(*) FROM pedidos) AS p, (SELECT COUNT(*) FROM solicitudes) AS s, (SELECT COUNT(*) FROM consentimientos) AS c',
  );
  await t.limpieza();
  expect(
    await t.filas('SELECT (SELECT COUNT(*) FROM pedidos) AS p, (SELECT COUNT(*) FROM solicitudes) AS s, (SELECT COUNT(*) FROM consentimientos) AS c'),
  ).toEqual(antes);
  expect(await t.filas("SELECT * FROM actividad WHERE accion = 'tarea.limpieza'")).toEqual([]);
});

test('lo de prueba se va completo al otro día, también lo que apartó del inventario', async () => {
  t.pasar((CONSERVAR.pruebaDias + 1) * DIA);
  await t.limpieza();
  for (const tabla of ['pedidos', 'pedido_historial']) expect(await t.filas(`SELECT * FROM ${tabla} WHERE numero = ?`, dePrueba)).toEqual([]);
  expect(await t.filas('SELECT * FROM inventario WHERE pedido = ?', dePrueba)).toEqual([]);
  expect(await t.filas('SELECT * FROM consentimientos WHERE referencia IN (?, ?)', dePrueba, pqrDePrueba)).toEqual([]);
  for (const tabla of ['solicitudes', 'solicitud_historial']) expect(await t.filas(`SELECT * FROM ${tabla} WHERE radicado = ?`, pqrDePrueba)).toEqual([]);
  expect(await estadoDe(sinConfirmar)).not.toBeNull();
  expect((await t.filas("SELECT nombre, detalle FROM actividad WHERE accion = 'tarea.limpieza'"))[0]).toEqual({
    nombre: 'Tienda',
    detalle: '1 pedidos borrados, 0 anonimizados',
  });
  expect(await t.filas('SELECT * FROM intentos')).toEqual([]);
});

test('un pedido que nadie confirmó se borra en 30 días; los demás siguen', async () => {
  t.pasar((CONSERVAR.pedidoSinConfirmarDias - 1) * DIA);
  await t.limpieza();
  expect(await estadoDe(sinConfirmar)).toBeNull();
  expect(await estadoDe(cancelado)).toMatchObject({ nombre: 'Ana Prueba' });
  expect(await estadoDe(vendido)).toMatchObject({ nombre: 'Ana Prueba' });
});

test('a los 3 años quedan sin datos los cancelados, las PQR sueltas y los retiros; la PQR de una venta espera', async () => {
  t.pasar(CONSERVAR.canceladoAnos * 365 * DIA);
  await t.limpieza();
  expect(await estadoDe(cancelado)).toEqual({ estado: 'cancelado', nombre: 'Anonimizado', anonimizado: 1 });
  expect(await estadoDe(vendido)).toMatchObject({ nombre: 'Ana Prueba', anonimizado: 0 });
  const pqr = async (r: string) => (await t.filas('SELECT nombre, anonimizado FROM solicitudes WHERE radicado = ?', r))[0];
  expect(await pqr(pqrSuelta)).toEqual({ nombre: 'Anonimizado', anonimizado: 1 });
  expect(await pqr(pqrDeVenta)).toEqual({ nombre: 'Ana Prueba', anonimizado: 0 });
  expect(await pqr(pqrAbierta)).toEqual({ nombre: 'Ana Prueba', anonimizado: 0 });
  const notas = async (r: string) => (await t.filas('SELECT nota FROM solicitud_historial WHERE radicado = ? AND nota IS NOT NULL', r)).map((h) => h.nota);
  expect(await notas(pqrSuelta)).toEqual([]);
  expect(await notas(pqrDeVenta)).toEqual(['Quedó resuelto.']);
  const c = await t.filas('SELECT origen, referencia, nombre, celular, ip, navegador FROM consentimientos ORDER BY id');
  const conDatos = new Set(c.filter((x) => x.celular || x.ip || x.navegador).map((x) => x.referencia));
  expect([...conDatos].sort()).toEqual([vendido, pqrDeVenta, pqrAbierta].sort());
  expect(await t.filas('SELECT COUNT(*) AS n FROM actividad WHERE t < ?', t.ahora - CONSERVAR.actividadAnos * 365 * DIA)).toEqual([{ n: 0 }]);
});

test('a los 10 años la venta también queda sin datos, con sus valores y con el sello que cuadra', async () => {
  t.pasar((CONSERVAR.ventaAnos - CONSERVAR.canceladoAnos) * 365 * DIA);
  await t.limpieza();
  expect(await estadoDe(vendido)).toEqual({ estado: 'entregado', nombre: 'Anonimizado', anonimizado: 1 });
  expect((await t.filas('SELECT subtotal FROM pedidos WHERE numero = ?', vendido))[0].subtotal).toBe(8000);
  await t.limpieza();
  expect((await t.filas('SELECT nombre FROM solicitudes WHERE radicado = ?', pqrDeVenta))[0].nombre).toBe('Anonimizado');
  const r = (await t.pedir(`/admin/api/datos/consentimientos?referencia=${vendido}`, { como: dueno })).cuerpo;
  expect(r.consentimientos.map((c: { valido: boolean; nombre: null }) => [c.valido, c.nombre])).toEqual(Array(3).fill([true, null]));
});

test('las sesiones y las invitaciones vencidas se van', async () => {
  await t.db.prepare("INSERT INTO sesiones (id, persona, creada, vence, navegador) VALUES ('vieja', 'id-dueno', 1, 2, 'x')").run();
  await t.db.prepare("UPDATE personas SET invitacion = 'x', invitacion_vence = 1 WHERE id = 'id-dueno'").run();
  await t.limpieza();
  expect(await t.filas("SELECT * FROM sesiones WHERE id = 'vieja'")).toEqual([]);
  expect(await t.filas("SELECT invitacion FROM personas WHERE id = 'id-dueno'")).toEqual([{ invitacion: null }]);
});
