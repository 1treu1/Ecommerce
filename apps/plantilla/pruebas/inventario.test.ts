// El inventario de punta a punta: entradas, ajustes, conteos, lotes y lo que mueven los pedidos. Las garantías
// (no vender lo que no hay, apartar una sola vez) las da la base: aquí se prueban con la base de verdad.
import { describe, expect, test } from 'vitest';
import { abrirTienda, pedidoDe } from './tienda';

const t = await abrirTienda();
const dueno = await t.persona('dueno');
const ventas = await t.persona('ventas');
const bodega = await t.persona('bodega');

const API = '/admin/api/inventario';
const enviar = (ruta: string, cuerpo: unknown, como = bodega) => t.pedir(`${API}${ruta}`, { como, cuerpo });
const KILO = { slug: 'fruta', etiqueta: '1 kg' };
const LICOR = { slug: 'licor', etiqueta: '750 ml' };
const DULCE = { slug: 'dulce', etiqueta: '50 g' };

const presentacion = async (p: { slug: string; etiqueta: string }) =>
  (await t.pedir(API, { como: dueno })).cuerpo.presentaciones.find((x: typeof p) => x.slug === p.slug && x.etiqueta === p.etiqueta);

async function pedidoCon(p: { slug: string; etiqueta: string }, cantidad: number) {
  const pedido = pedidoDe({ lineas: [{ slug: p.slug, presentacion: p.etiqueta, cantidad }], envio: 'carga-aerea' }, { mayorDeEdad: true });
  await t.pedir('/api/pedidos', { cuerpo: pedido, ip: `10.0.1.${Math.floor(t.ahora / 1000) % 200}` });
  return pedido.numero;
}
const mover = (numero: string, a: string, mas: Record<string, unknown> = {}) =>
  t.pedir(`/admin/api/pedidos/${numero}/estado`, { como: dueno, cuerpo: { a, ...mas } });

describe('mientras no se controla', () => {
  test('se vende como siempre y confirmar no aparta nada', async () => {
    expect(await presentacion(KILO)).toMatchObject({ controlada: false, estado: 'sin-control', existencias: 0 });
    const n = await pedidoCon(KILO, 100);
    expect((await mover(n, 'confirmado')).estado).toBe(200);
    expect(await t.filas('SELECT * FROM inventario')).toEqual([]);
  });

  test('un ajuste o un aviso piden primero una entrada o un conteo', async () => {
    const error = 'Esa presentación todavía no se controla: registra primero una entrada o un conteo.';
    expect((await enviar('/ajuste', { ...KILO, cantidad: -1, motivo: 'merma' })).cuerpo).toEqual({ error });
    expect((await enviar('/control', { ...KILO, umbral: 3 })).cuerpo).toEqual({ error });
  });
});

describe('entradas', () => {
  test('una entrada empieza el control, con lote, vencimiento y costo', async () => {
    const r = await enviar('/entradas', { filas: [{ ...KILO, cantidad: 10, lote: 'A-1', vence: '31/03/2027', costo: 8000 }] });
    expect(r.cuerpo).toEqual({ ok: true, guardadas: 1, unidades: 10 });
    expect(await presentacion(KILO)).toEqual({
      ...KILO,
      nombre: 'Fruta congelada',
      controlada: true,
      activa: true,
      umbral: null,
      existencias: 10,
      reservado: 0,
      disponible: 10,
      estado: 'bien',
      lotes: [{ lote: 'A-1', vence: '2027-03-31', cantidad: 10 }],
      costo: 8000,
      valor: 80000,
    });
    expect((await t.filas("SELECT objeto, detalle FROM actividad WHERE accion = 'inventario.entrada'"))[0]).toEqual({
      objeto: 'Fruta congelada, 1 kg',
      detalle: '10 · lote A-1',
    });
  });

  test('varias a la vez: todas o ninguna', async () => {
    const mala = await enviar('/entradas', {
      filas: [
        { ...KILO, cantidad: 5 },
        { ...LICOR, cantidad: 0 },
      ],
    });
    expect(mala.estado).toBe(400);
    expect(mala.cuerpo.error).toMatch(/^Fila 2: La cantidad de Licor artesanal, 750 ml/);
    expect((await presentacion(KILO)).existencias).toBe(10);
    const bien = await enviar('/entradas', {
      filas: [
        { ...KILO, cantidad: 5, lote: 'B-2', vence: '2027-01-10' },
        { ...LICOR, cantidad: 3, nota: 'De la producción' },
      ],
    });
    expect(bien.cuerpo).toEqual({ ok: true, guardadas: 2, unidades: 8 });
  });

  test('sin filas o con demasiadas, no guarda', async () => {
    expect((await enviar('/entradas', {})).cuerpo).toEqual({ error: 'No hay entradas para guardar.' });
    expect((await enviar('/entradas', { filas: Array(201).fill({ ...KILO, cantidad: 1 }) })).cuerpo.error).toMatch(/hasta 200/);
    expect((await enviar('/entradas', 'no es json')).estado).toBe(400);
  });

  test('la tienda muestra el tope de lo que hay', async () => {
    const [fruta] = (await t.pedir('/catalogo.json')).cuerpo;
    expect(fruta.presentaciones.find((x: { etiqueta: string }) => x.etiqueta === '1 kg')).toMatchObject({ precio: 13500, maximo: 15 });
  });
});

describe('los pedidos mueven el inventario', () => {
  let numero = '';

  test('confirmar aparta, y el pedido sugiere de qué lote sacar (primero el que vence antes)', async () => {
    numero = await pedidoCon(KILO, 7);
    expect((await mover(numero, 'confirmado')).estado).toBe(200);
    expect(await presentacion(KILO)).toMatchObject({ existencias: 15, reservado: 7, disponible: 8 });
    const { inventario, historial } = (await t.pedir(`/admin/api/pedidos/${numero}`, { como: dueno })).cuerpo;
    expect(inventario.movimientos).toMatchObject([{ ...KILO, tipo: 'reserva', cantidad: 7, lote: null }]);
    expect(inventario.sugeridos).toEqual([
      {
        ...KILO,
        porciones: [
          { lote: 'B-2', cantidad: 5 },
          { lote: 'A-1', cantidad: 2 },
        ],
      },
    ]);
    expect(historial.at(-1)).toMatchObject({ nota: 'Inventario: apartó 7 de Fruta congelada, 1 kg.', interna: 1 });
  });

  test('si no alcanza, no se confirma y no queda nada a medias', async () => {
    const n = await pedidoCon(KILO, 9);
    const r = await mover(n, 'confirmado');
    expect(r.estado).toBe(409);
    expect(r.cuerpo.error).toBe(
      'No alcanza el inventario para confirmarlo. Fruta congelada de 1 kg: pide 9 y hay 8 disponibles. Registra la entrada en «Inventario» o habla con el cliente.',
    );
    expect(await t.filas('SELECT estado FROM pedidos WHERE numero = ?', n)).toEqual([{ estado: 'nuevo' }]);
    expect(await t.filas('SELECT COUNT(*) AS n FROM pedido_historial WHERE numero = ?', n)).toEqual([{ n: 1 }]);
    expect(await t.filas('SELECT * FROM inventario WHERE pedido = ?', n)).toEqual([]);
  });

  test('enviar saca lo apartado, por lotes', async () => {
    await mover(numero, 'preparacion');
    expect((await mover(numero, 'enviado')).estado).toBe(200);
    expect(await presentacion(KILO)).toMatchObject({ existencias: 8, reservado: 0, lotes: [{ lote: 'A-1', vence: '2027-03-31', cantidad: 8 }] });
    expect(await t.filas("SELECT lote, d_existencias, d_reservado FROM inventario WHERE pedido = ? AND tipo = 'salida' ORDER BY id", numero)).toEqual([
      { lote: 'B-2', d_existencias: -5, d_reservado: -7 },
      { lote: 'A-1', d_existencias: -2, d_reservado: 0 },
    ]);
  });

  test('se sabe quién llevó un lote', async () => {
    const r = await t.pedir(`${API}/lote?slug=fruta&etiqueta=1%20kg&lote=B-2`, { como: bodega });
    expect(r.cuerpo.pedidos).toMatchObject([{ numero, cantidad: 5, estado: 'enviado', nombre: 'Ana Prueba', celular: '3001234567' }]);
    expect((await t.pedir(`${API}/lote?slug=fruta`, { como: bodega })).estado).toBe(400);
    expect((await t.filas("SELECT detalle FROM actividad WHERE accion = 'inventario.lote'"))[0].detalle).toBe('Lote B-2: 1 pedidos');
  });

  test('una devolución suma solo si volvió en buen estado', async () => {
    await mover(numero, 'entregado');
    expect((await mover(numero, 'devuelto', { volvio: true })).estado).toBe(200);
    expect(await presentacion(KILO)).toMatchObject({ existencias: 15 });
    const otro = await pedidoCon(KILO, 1);
    for (const a of ['confirmado', 'preparacion', 'enviado', 'devuelto']) await mover(otro, a);
    expect(await presentacion(KILO)).toMatchObject({ existencias: 14, reservado: 0 });
  });

  test('cancelar libera lo apartado', async () => {
    const n = await pedidoCon(KILO, 4);
    await mover(n, 'confirmado');
    expect((await presentacion(KILO)).reservado).toBe(4);
    await mover(n, 'cancelado', { nota: 'No pagó' });
    expect(await presentacion(KILO)).toMatchObject({ existencias: 14, reservado: 0 });
  });

  test('lo último que queda se aparta una sola vez', async () => {
    const numeros = [await pedidoCon(LICOR, 3), await pedidoCon(LICOR, 3)];
    expect((await mover(numeros[0], 'confirmado')).estado).toBe(200);
    expect((await mover(numeros[1], 'confirmado')).estado).toBe(409);
    expect(await presentacion(LICOR)).toMatchObject({ existencias: 3, reservado: 3, disponible: 0, estado: 'agotado' });
  });

  test('lo que se agota sale agotado en la tienda', async () => {
    const licor = (await t.pedir('/catalogo.json')).cuerpo.find((p: { slug: string }) => p.slug === 'licor');
    expect(licor.disponible).toBe(false);
    expect((await t.pedir('/producto/licor/')).texto).toContain('<span data-desde="licor">Agotado por ahora</span>');
  });
});

describe('ajustes y conteos', () => {
  test('una merma sin lote se reparte del que vence antes', async () => {
    expect((await enviar('/ajuste', { ...KILO, cantidad: -6, motivo: 'merma', nota: 'Se derritieron' })).cuerpo).toEqual({ ok: true });
    expect(await t.filas("SELECT lote, vence, d_existencias, motivo, nota, nombre FROM inventario WHERE tipo = 'ajuste' ORDER BY id")).toEqual([
      { lote: 'B-2', vence: '2027-01-10', d_existencias: -4, motivo: 'merma', nota: 'Se derritieron', nombre: 'Persona bodega' },
      { lote: 'A-1', vence: '2027-03-31', d_existencias: -2, motivo: 'merma', nota: 'Se derritieron', nombre: 'Persona bodega' },
    ]);
  });

  test.each([
    [{ ...KILO, cantidad: 0, motivo: 'merma' }, 'Escribe cuántas salen o entran (un número entero).'],
    [{ ...KILO, cantidad: 1.5, motivo: 'merma' }, 'Escribe cuántas salen o entran (un número entero).'],
    [{ ...KILO, cantidad: 1, motivo: 'conteo' }, 'Elige el motivo del ajuste.'],
    [{ ...KILO, cantidad: 1, motivo: 'otro' }, 'Con «Otro», escribe qué pasó.'],
    [{ slug: 'fruta', etiqueta: '9 kg', cantidad: 1, motivo: 'merma' }, 'Esa presentación no existe en la tienda.'],
  ])('un ajuste mal hecho no se guarda: %j', async (cuerpo, error) => {
    const r = await enviar('/ajuste', cuerpo);
    expect([r.estado, r.cuerpo]).toEqual([400, { error }]);
  });

  test('un conteo registra la diferencia; si cuadra, solo queda en la actividad', async () => {
    expect((await enviar('/conteo', { ...KILO, contado: 10 })).cuerpo).toEqual({ ok: true, diferencia: 2 });
    expect((await enviar('/conteo', { ...KILO, contado: 10 })).cuerpo).toEqual({ ok: true, diferencia: 0 });
    expect((await enviar('/conteo', { ...KILO, contado: 6, lote: 'A-1' })).cuerpo).toEqual({ ok: true, diferencia: -2 });
    expect((await enviar('/conteo', { ...KILO, contado: -1 })).estado).toBe(400);
    expect((await t.filas("SELECT detalle FROM actividad WHERE accion = 'inventario.conteo' ORDER BY t")).map((a) => a.detalle)).toEqual([
      'Había 8 en el sistema, se contaron 10 (+2)',
      'Cuadra: 10',
      'Había 8 en el sistema, se contaron 6 (-2) · lote A-1',
    ]);
  });

  test('el primer conteo de algo que no se controlaba empieza el control, también con cero', async () => {
    expect((await enviar('/conteo', { ...DULCE, contado: 0 })).cuerpo).toEqual({ ok: true, inicial: true, diferencia: 0 });
    expect(await presentacion(DULCE)).toMatchObject({ activa: true, estado: 'agotado' });
    const chico = { slug: 'fruta', etiqueta: '500 g' };
    expect((await enviar('/conteo', { ...chico, contado: 4, lote: 'C-3', vence: 'mañana' })).cuerpo.error).toMatch(/^La fecha de vencimiento no es válida/);
    expect((await enviar('/conteo', { ...chico, contado: 4, lote: 'C-3', vence: '20/12/2026' })).cuerpo).toEqual({ ok: true, inicial: true, diferencia: 4 });
    expect(await presentacion(chico)).toMatchObject({ existencias: 4, estado: 'bajo', lotes: [{ lote: 'C-3', vence: '2026-12-20', cantidad: 4 }] });
  });

  test('el aviso y el control se cambian por presentación', async () => {
    const chico = { slug: 'fruta', etiqueta: '500 g' };
    expect((await enviar('/control', { ...chico, umbral: 2 })).cuerpo).toEqual({ ok: true });
    expect(await presentacion(chico)).toMatchObject({ umbral: 2, estado: 'bien' });
    expect((await enviar('/control', { ...chico, umbral: -1 })).cuerpo).toEqual({ error: 'El aviso debe ser un número entero.' });
    expect((await enviar('/control', { ...DULCE, activo: false })).cuerpo).toEqual({ ok: true });
    expect(await presentacion(DULCE)).toMatchObject({ controlada: true, activa: false, estado: 'sin-control' });
    expect((await enviar('/control', { ...DULCE, activo: false })).cuerpo).toEqual({ ok: true });
    expect((await t.filas("SELECT detalle FROM actividad WHERE accion = 'inventario.control'")).map((a) => a.detalle)).toEqual([
      'Aviso desde 2',
      'Deja de controlarse',
    ]);
  });
});

describe('lo que se ve', () => {
  test('el resumen trae la configuración, los permisos, las alertas y los últimos movimientos', async () => {
    const r = (await t.pedir(API, { como: ventas })).cuerpo;
    expect(r).toMatchObject({ puedeCambiar: false, puedeRastrear: true });
    expect(r.alertas.map((a: { tipo: string }) => a.tipo).sort()).toEqual(['agotado', 'vence']);
    expect(r.movimientos[0].id).toBeGreaterThan(r.movimientos[1].id);
    expect((await t.pedir(API, { como: bodega })).cuerpo.puedeCambiar).toBe(true);
  });

  test('los movimientos se filtran por presentación y salen en CSV', async () => {
    const licor = await t.pedir(`${API}/movimientos?p=${encodeURIComponent('licor|750 ml')}`, { como: dueno });
    expect(licor.cuerpo.total).toBe(licor.cuerpo.movimientos.length);
    expect(licor.cuerpo.movimientos.every((m: { slug: string }) => m.slug === 'licor')).toBe(true);
    const csv = await t.pedir(`${API}/movimientos.csv`, { como: dueno });
    expect(csv.cabeceras['content-disposition']).toBe('attachment; filename="inventario-2026-12-16.csv"');
    const lineas = csv.texto.slice(1).split('\r\n');
    expect(lineas[0]).toBe('fecha;producto;presentacion;movimiento;existencias;apartado;lote;vence;costo;pedido;motivo;nota;quien');
    expect(lineas.some((l) => l.includes(';Fruta congelada;1 kg;Ajuste;-4;0;B-2;2027-01-10;;;Merma;Se derritieron;Persona bodega'))).toBe(true);
  });

  test('lo que no existe', async () => {
    expect((await t.pedir(`${API}/otra`, { como: dueno })).estado).toBe(404);
    expect((await t.pedir(`${API}/otra`, { como: dueno, cuerpo: {} })).estado).toBe(404);
    expect((await t.pedir(API, { metodo: 'PUT', como: dueno, cuerpo: {} })).estado).toBe(404);
  });
});
