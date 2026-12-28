// Los pedidos de punta a punta: el que llega de la tienda, el que sigue el cliente con su enlace y el que
// mueve el equipo en el panel, con su prueba de consentimiento.
import { describe, expect, test } from 'vitest';
import { cotizar, leerMunicipios } from '../src/modulos/envios';
import datosMunicipios from '../src/modulos/envios/datos/municipios.json';
import type { DatosMunicipios } from '../src/modulos/envios';
import { servicios } from '../src/data/envios';
import { negocio } from '../src/negocio';
import { FRUTA } from './archivos';
import { abrirTienda, pedidoDe, SECRETOS } from './tienda';

const t = await abrirTienda();
const dueno = await t.persona('dueno');
const ventas = await t.persona('ventas');
const bodega = await t.persona('bodega');

const bogota = leerMunicipios(datosMunicipios as DatosMunicipios).find((m) => m.codigo === '11001')!;

const crear = async (cambios: Record<string, unknown> = {}, datos: Record<string, unknown> = {}) => {
  const p = pedidoDe(cambios, datos);
  const r = await t.pedir('/api/pedidos', { cuerpo: p, ip: `10.0.0.${Math.floor(t.ahora / 1000) % 200}` });
  return { p, r };
};
const mover = (numero: string, a: string, mas: Record<string, unknown> = {}, como = dueno) =>
  t.pedir(`/admin/api/pedidos/${numero}/estado`, { como, cuerpo: { a, ...mas } });

describe('el pedido que llega de la tienda', () => {
  test('se guarda con el precio y el envío que calcula el servidor, y con la prueba de lo que aceptó', async () => {
    const { p, r } = await crear({ totalCliente: 1 }, { aceptaPromociones: true });
    expect(r.estado).toBe(200);
    expect(r.cuerpo).toEqual({ ok: true, numero: p.numero });
    expect(r.cabeceras).toMatchObject({ 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex' });

    const [fila] = await t.filas('SELECT * FROM pedidos WHERE numero = ?', p.numero);
    expect(fila).toMatchObject({
      estado: 'nuevo',
      nombre: 'Ana Prueba',
      celular: '3001234567',
      municipio: bogota.nombre,
      dane: '11001',
      subtotal: 675000,
      promociones: 1,
      mayor_de_edad: 0,
      prueba: 0,
    });
    expect(fila.total).toBe(fila.subtotal + fila.valor_envio);
    const envio = JSON.parse(fila.envio);
    expect(envio.servicioId).toBe('carga-aerea');
    // 50 bolsas de 1 kg pesan 51,25 kg. El envío es el del módulo, con las tarifas y el frío de la ficha de hoy.
    const { opciones } = cotizar(bogota, { kilosSecos: 0, kilosCongelados: 51.25 }, servicios, negocio.frio);
    expect([envio.total, fila.valor_envio]).toEqual(Array(2).fill(opciones.find((o) => o.servicioId === 'carga-aerea')!.total));
    expect(JSON.parse(fila.avisos)[0]).toMatch(/^El cliente vio un total de \$1; con los precios de hoy es /);
    expect(await t.filas('SELECT nombre, de, a, nota, interna FROM pedido_historial WHERE numero = ?', p.numero)).toEqual([
      { nombre: 'Cliente', de: null, a: 'nuevo', nota: null, interna: 0 },
    ]);

    const c = await t.filas('SELECT * FROM consentimientos WHERE referencia = ? ORDER BY id', p.numero);
    expect(c.map((x) => [x.documento, x.acepto, x.origen, x.version])).toEqual([
      ['terminos', 1, 'pedido', '1 de enero de 2026'],
      ['datos', 1, 'pedido', '1 de enero de 2026'],
      ['promociones', 1, 'pedido', '1 de enero de 2026'],
    ]);
    const textos = await t.filas('SELECT huella FROM textos_legales');
    expect(textos.map((x) => x.huella)).toContain(c[0].huella_texto);
  });

  test('el sello del consentimiento es el de siempre: mismos campos, mismo orden, mismo secreto', async () => {
    const [c] = await t.filas('SELECT * FROM consentimientos ORDER BY id LIMIT 1');
    const enc = new TextEncoder();
    const llave = await crypto.subtle.importKey('raw', enc.encode(SECRETOS.SELLO), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    const datos = [c.t, c.origen, c.referencia, c.documento, c.version, c.huella_texto, c.casilla, c.acepto, c.huella_persona].join('|');
    expect(c.sello).toBe(Buffer.from(await crypto.subtle.sign('HMAC', llave, enc.encode(datos))).toString('base64url'));
    const persona = [c.nombre, c.celular, c.ip, c.navegador].join('|');
    expect(c.huella_persona).toBe(Buffer.from(await crypto.subtle.digest('SHA-256', enc.encode(persona))).toString('hex'));
  });

  test('mandado dos veces es el mismo pedido; con otro código, ese número ya existe', async () => {
    const p = pedidoDe();
    expect((await t.pedir('/api/pedidos', { cuerpo: p })).cuerpo).toEqual({ ok: true, numero: p.numero });
    expect((await t.pedir('/api/pedidos', { cuerpo: p })).cuerpo).toEqual({ ok: true, numero: p.numero, repetido: true });
    expect((await t.pedir('/api/pedidos', { cuerpo: { ...p, codigo: 'otro-codigo-de-seguimiento' } })).estado).toBe(409);
    expect(await t.filas('SELECT COUNT(*) AS n FROM pedidos WHERE numero = ?', p.numero)).toEqual([{ n: 1 }]);
  });

  test.each([
    ['número mal escrito', { numero: '1' }, {}, 'Número o código no válido'],
    ['código corto', { codigo: 'corto' }, {}, 'Número o código no válido'],
    ['sin nombre', {}, { nombre: 'A' }, 'Faltan el nombre o el celular'],
    ['celular que no es', {}, { celular: '601 555' }, 'Faltan el nombre o el celular'],
    ['sin autorizar', {}, { aceptaDatos: false }, 'Faltan las autorizaciones'],
    ['sin productos', { lineas: [] }, {}, 'El pedido no trae productos.'],
    ['producto que no existe', { lineas: [{ slug: 'otro', presentacion: '1 kg', cantidad: 1 }] }, {}, 'Hay un producto que la tienda no conoce.'],
    ['cantidad que no es', { lineas: [{ slug: 'fruta', presentacion: '1 kg', cantidad: 0 }] }, {}, 'Hay un producto que la tienda no conoce.'],
    ['municipio que no existe', { destino: '99999' }, {}, 'El municipio no está en la lista.'],
  ])('%s: no se guarda', async (_, cambios, datos, error) => {
    const { p, r } = await crear(cambios, datos);
    expect([r.estado, r.cuerpo]).toEqual([400, { error }]);
    expect(await t.filas('SELECT numero FROM pedidos WHERE numero = ?', p.numero)).toEqual([]);
  });

  test('desde otro sitio, muy grande, sin JSON o con GET, no entra', async () => {
    expect((await t.pedir('/api/pedidos', { cuerpo: pedidoDe(), desdeOtroSitio: true })).estado).toBe(403);
    expect((await t.pedir('/api/pedidos', { cuerpo: pedidoDe({ relleno: 'x'.repeat(33_000) }) })).estado).toBe(413);
    expect((await t.pedir('/api/pedidos', { cuerpo: 'hola' })).cuerpo).toEqual({ error: 'No es JSON' });
    expect((await t.pedir('/api/pedidos')).cuerpo).toEqual({ error: 'No es JSON' });
  });

  test('lo que no cuadra se guarda con un aviso para el equipo', async () => {
    const { p } = await crear(
      {
        lineas: [
          { slug: 'fruta', presentacion: '1 kg', cantidad: 2, precio: 10000 },
          { slug: 'licor', presentacion: '750 ml', cantidad: 1, precio: 30000 },
        ],
        envio: 'no-existe',
        prueba: true,
      },
      { mayorDeEdad: false },
    );
    const [fila] = await t.filas('SELECT avisos, prueba FROM pedidos WHERE numero = ?', p.numero);
    expect(fila.prueba).toBe(1);
    const avisos = JSON.parse(fila.avisos);
    expect(avisos[0]).toBe('El cliente vio Fruta congelada de 1 kg a $10.000; hoy cuesta $13.500.');
    expect(avisos[1]).toBe('La forma de envío que eligió el cliente ya no estaba; se tomó la más barata.');
    expect(avisos[2]).toMatch(/y el cliente no confirmó que es mayor de edad\.$/);
    expect(avisos).toHaveLength(3);
    const c = await t.filas('SELECT documento, acepto FROM consentimientos WHERE referencia = ? ORDER BY id', p.numero);
    expect(c).toEqual([
      { documento: 'terminos', acepto: 1 },
      { documento: 'datos', acepto: 1 },
      { documento: 'promociones', acepto: 0 },
      { documento: 'mayor-de-edad', acepto: 0 },
    ]);
  });

  test('un producto agotado en el panel se guarda, con su aviso y su precio de archivo', async () => {
    await t.pedir('/admin/api/productos/dulce', { metodo: 'PUT', como: dueno, cuerpo: { disponible: false } });
    const { p } = await crear({ lineas: [{ slug: 'dulce', presentacion: '50 g', cantidad: 3, precio: 4000 }], envio: 'transportadora' });
    const [fila] = await t.filas('SELECT avisos, subtotal FROM pedidos WHERE numero = ?', p.numero);
    expect([JSON.parse(fila.avisos), fila.subtotal]).toEqual([['Dulce de fruta de 50 g está agotado.'], 12000]);
    await t.pedir('/admin/api/productos/dulce', { metodo: 'DELETE', como: dueno });
  });

  test('después de 15 pedidos en una hora desde la misma conexión, espera', async () => {
    const estados = [];
    for (let i = 0; i < 16; i++) estados.push((await t.pedir('/api/pedidos', { cuerpo: pedidoDe(), ip: '10.2.2.2' })).estado);
    expect(estados).toEqual([...Array(15).fill(200), 429]);
    t.pasar(3600_000);
    expect((await t.pedir('/api/pedidos', { cuerpo: pedidoDe(), ip: '10.2.2.2' })).estado).toBe(200);
  });
});

describe('el cliente con su enlace', () => {
  test('ve cómo va, sin datos personales', async () => {
    const { p } = await crear();
    await mover(p.numero, 'confirmado', { nota: 'Habló con el equipo' });
    const r = await t.pedir('/api/pedidos/estado', { cuerpo: { n: p.numero, c: p.codigo } });
    expect(r.cuerpo).toMatchObject({ numero: p.numero, estado: 'confirmado', estadoNombre: 'Confirmado', puedeCancelar: true, pidioCancelar: false });
    expect(r.cuerpo.lineas).toEqual([{ slug: 'fruta', nombre: FRUTA.nombre, presentacion: '1 kg', cantidad: 50, precio: 13500 }]);
    expect(r.cuerpo.historial.map((h: { estado: string }) => h.estado)).toEqual(['nuevo', 'confirmado']);
    for (const dato of ['Ana', '3001234567', 'Calle 1', 'Habló']) expect(r.texto).not.toContain(dato);
  });

  test('con otro código o sin él, no encuentra nada', async () => {
    const { p } = await crear();
    for (const cuerpo of [{ n: p.numero, c: 'codigo-que-no-es-el-suyo' }, { n: p.numero }, {}])
      expect((await t.pedir('/api/pedidos/estado', { cuerpo })).estado).toBe(404);
    expect((await t.pedir('/api/pedidos/estado')).estado).toBe(405);
  });

  test('puede pedir que se cancele mientras no salga, una sola vez y solo desde la tienda', async () => {
    const { p } = await crear();
    const clave = { n: p.numero, c: p.codigo };
    expect((await t.pedir('/api/pedidos/estado/cancelar', { cuerpo: clave, desdeOtroSitio: true })).estado).toBe(403);
    expect((await t.pedir('/api/pedidos/estado/cancelar', { cuerpo: { ...clave, motivo: 'Me arrepentí' } })).cuerpo).toEqual({ ok: true });
    expect((await t.pedir('/api/pedidos/estado/cancelar', { cuerpo: clave })).cuerpo).toEqual({ ok: true });
    expect((await t.filas("SELECT nota FROM pedido_historial WHERE numero = ? AND nota LIKE 'Pidió%'", p.numero)).map((x) => x.nota)).toEqual([
      'Pidió cancelar: Me arrepentí',
    ]);
    expect((await t.pedir('/api/pedidos/estado', { cuerpo: clave })).cuerpo).toMatchObject({ puedeCancelar: false, pidioCancelar: true });
    for (const a of ['confirmado', 'preparacion', 'enviado']) await mover(p.numero, a);
    expect((await t.pedir('/api/pedidos/estado/cancelar', { cuerpo: clave })).estado).toBe(400);
  });
});

describe('el equipo en el panel', () => {
  test('un pedido pasa por todos sus estados y cada cambio queda con quién lo hizo', async () => {
    const { p } = await crear();
    expect((await mover(p.numero, 'confirmado', {}, ventas)).cuerpo).toEqual({ ok: true });
    expect(
      (await t.pedir(`/admin/api/pedidos/${p.numero}/pago`, { como: ventas, cuerpo: { valor: 700000, medio: 'Nequi', referencia: 'M123' } })).cuerpo,
    ).toEqual({ ok: true });
    expect((await mover(p.numero, 'pagado', {}, ventas)).estado).toBe(200);
    expect((await mover(p.numero, 'preparacion', {}, bodega)).estado).toBe(200);
    expect((await t.pedir(`/admin/api/pedidos/${p.numero}/envio`, { como: bodega, cuerpo: { transportadora: 'Carga aérea', guia: 'G-1' } })).cuerpo).toEqual({
      ok: true,
    });
    expect((await mover(p.numero, 'enviado', {}, bodega)).estado).toBe(200);
    expect((await t.pedir(`/admin/api/pedidos/${p.numero}/nota`, { como: bodega, cuerpo: { nota: 'Salió en el vuelo de la tarde' } })).cuerpo).toEqual({
      ok: true,
    });
    expect((await mover(p.numero, 'entregado', {}, bodega)).estado).toBe(200);

    const r = await t.pedir(`/admin/api/pedidos/${p.numero}`, { como: dueno });
    expect(r.cuerpo).toMatchObject({
      estado: 'entregado',
      pago_medio: 'Nequi',
      pago_referencia: 'M123',
      pago_valor: 700000,
      transportadora: 'Carga aérea',
      guia: 'G-1',
      siguientes: ['devuelto'],
    });
    expect(r.cuerpo).not.toHaveProperty('codigo');
    expect(r.cuerpo.enlace).toBe(`https://tienda.example/pedido/estado/#n=${p.numero}&c=${p.codigo}`);
    expect(r.cuerpo.historial.map((h: { nombre: string; a: string }) => [h.nombre, h.a])).toEqual([
      ['Cliente', 'nuevo'],
      ['Persona ventas', 'confirmado'],
      ['Persona ventas', null],
      ['Persona ventas', 'pagado'],
      ['Persona bodega', 'preparacion'],
      ['Persona bodega', null],
      ['Persona bodega', 'enviado'],
      ['Persona bodega', null],
      ['Persona bodega', 'entregado'],
    ]);
    expect(r.cuerpo.consentimientos.map((c: { valido: boolean }) => c.valido)).toEqual([true, true, true]);
    expect(r.texto).not.toContain('huella_persona');
    const actividad = await t.filas('SELECT nombre, accion, detalle FROM actividad WHERE objeto = ? ORDER BY t', p.numero);
    expect(actividad.map((a) => a.accion)).toEqual([
      'pedido.estado',
      'pedido.pago',
      'pedido.estado',
      'pedido.estado',
      'pedido.envio',
      'pedido.estado',
      'pedido.estado',
    ]);
  });

  test('no se salta estados, no repite, y cancelar pide el motivo', async () => {
    const { p } = await crear();
    expect((await mover(p.numero, 'enviado')).cuerpo).toEqual({ error: 'De «Nuevo» no se puede pasar a «Enviado».' });
    expect((await mover(p.numero, 'nuevo')).cuerpo).toEqual({ error: 'El pedido ya está en ese estado.' });
    expect((await mover(p.numero, 'inventado')).cuerpo).toEqual({ error: 'Ese estado no existe.' });
    expect((await mover(p.numero, 'cancelado')).cuerpo).toEqual({ error: 'Escribe por qué se cancela.' });
    expect((await mover(p.numero, 'cancelado', { nota: 'No contestó' })).estado).toBe(200);
    expect(await t.filas('SELECT estado, motivo_cancelacion FROM pedidos WHERE numero = ?', p.numero)).toEqual([
      { estado: 'cancelado', motivo_cancelacion: 'No contestó' },
    ]);
  });

  test('datos malos en nota, pago y rutas que no existen', async () => {
    const { p } = await crear();
    const a = `/admin/api/pedidos/${p.numero}`;
    expect((await t.pedir(`${a}/nota`, { como: dueno, cuerpo: { nota: '' } })).estado).toBe(400);
    expect((await t.pedir(`${a}/pago`, { como: dueno, cuerpo: { valor: 0, medio: 'Nequi' } })).estado).toBe(400);
    expect((await t.pedir(`${a}/estado`, { como: dueno, cuerpo: 'no es json' })).cuerpo).toEqual({ error: 'Ese estado no existe.' });
    expect((await t.pedir(a, { como: dueno, cuerpo: {} })).estado).toBe(404);
    expect((await t.pedir(a, { metodo: 'PUT', como: dueno, cuerpo: {} })).estado).toBe(404);
    expect((await t.pedir(`${a}/otra`, { como: dueno })).estado).toBe(404);
    expect((await t.pedir('/admin/api/pedidos/261216-ZZZZ', { como: dueno })).cuerpo).toEqual({ error: 'Ese pedido no existe.' });
  });

  test('bodega no ve los pedidos nuevos ni los cancelados', async () => {
    const { p } = await crear();
    expect((await t.pedir(`/admin/api/pedidos/${p.numero}`, { como: bodega })).estado).toBe(404);
    expect((await mover(p.numero, 'confirmado', {}, bodega)).estado).toBe(404);
    const lista = await t.pedir('/admin/api/pedidos', { como: bodega });
    expect(lista.cuerpo.pedidos.every((x: { estado: string }) => !['nuevo', 'cancelado', 'devuelto'].includes(x.estado))).toBe(true);
    expect((await t.pedir('/admin/api/pedidos.csv', { como: bodega })).estado).toBe(403);
  });

  test('la lista se filtra por estado, texto, producto y días, sin los de prueba salvo que se pidan', async () => {
    const numeros = async (q: string) => (await t.pedir(`/admin/api/pedidos${q}`, { como: ventas })).cuerpo.pedidos.map((x: { numero: string }) => x.numero);
    const [{ numero: prueba }] = await t.filas('SELECT numero FROM pedidos WHERE prueba = 1');
    expect(await numeros('')).not.toContain(prueba);
    expect(await numeros('?pruebas=1&producto=licor')).toEqual([prueba]);
    const [{ numero: cancelado }] = await t.filas("SELECT numero FROM pedidos WHERE estado = 'cancelado' LIMIT 1");
    expect(await numeros('?estado=cancelado')).toContain(cancelado);
    expect(await numeros(`?q=${cancelado}`)).toEqual([cancelado]);
    expect(await numeros('?q=nadie-con-ese-nombre')).toEqual([]);
    const todo = await t.pedir('/admin/api/pedidos?dias=1', { como: ventas });
    expect(Object.values(todo.cuerpo.conteo as Record<string, number>).reduce((a, b) => a + b, 0)).toBe(todo.cuerpo.pedidos.length);
  });

  test('el CSV abre en Excel y no ejecuta fórmulas', async () => {
    await crear({}, { nombre: '=HYPERLINK("x")', direccion: 'Calle 1; torre "2"' });
    const r = await t.pedir('/admin/api/pedidos.csv?dias=30', { como: ventas });
    expect(r.cabeceras['content-type']).toBe('text/csv; charset=utf-8');
    expect(r.cabeceras['content-disposition']).toBe('attachment; filename="pedidos-2026-12-16.csv"');
    expect([...r.bytes.slice(0, 3)]).toEqual([0xef, 0xbb, 0xbf]);
    const lineas = r.texto.slice(1).split('\r\n');
    expect(lineas[0]).toBe(
      'numero;creado;estado;nombre;celular;direccion;municipio;departamento;productos;subtotal;valor_envio;total;pago_medio;pago_referencia;pago_valor;transportadora;guia',
    );
    expect(lineas[1]).toContain(`"'=HYPERLINK(""x"")";3001234567;"Calle 1; torre ""2"""`);
    expect((await t.filas("SELECT detalle FROM actividad WHERE accion = 'pedidos.exportar'"))[0].detalle).toBe(`${lineas.length - 1} pedidos, 30 días`);
  });

  test('las ventas en cifras cuentan lo pagado y no los de prueba', async () => {
    const r = (await t.pedir('/admin/api/ventas?dias=30', { como: dueno })).cuerpo;
    const [{ n, valor }] = await t.filas(
      "SELECT COUNT(*) AS n, SUM(total) AS valor FROM pedidos WHERE prueba = 0 AND estado IN ('pagado','preparacion','enviado','entregado')",
    );
    expect(r).toMatchObject({ dias: 30, ventas: n, valor, ticket: Math.round(valor / n), sesiones: 0 });
    expect(r.porProducto[0].producto).toBe('Fruta congelada, 1 kg');
    expect(JSON.stringify(r)).not.toContain('Ana');
  });
});
