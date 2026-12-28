// Las PQR y los derechos sobre los datos personales: radicar, seguir el caso, responder y buscar, exportar,
// corregir, retirar promociones o borrar los datos de una persona.
import { describe, expect, test } from 'vitest';
import { abrirTienda, pedidoDe, solicitudDe } from './tienda';

const t = await abrirTienda();
const ventas = await t.persona('ventas');

const radicar = async (cambios: Record<string, unknown> = {}) => {
  const s = solicitudDe(cambios);
  const r = await t.pedir('/api/solicitudes', { cuerpo: s, ip: `10.0.2.${Math.floor(t.ahora / 1000) % 200}` });
  return { s, r };
};

describe('radicar', () => {
  test('queda con radicado, la fecha en que vence y la prueba de la autorización', async () => {
    const { s, r } = await radicar();
    expect(r.cuerpo).toEqual({ ok: true, radicado: s.radicado, vence: expect.stringMatching(/^2027-01-/), dias: 15 });
    expect(r.cabeceras).not.toHaveProperty('x-robots-tag');
    expect(await t.filas('SELECT tipo, nombre, celular, estado, prueba, codigo FROM solicitudes')).toEqual([
      { tipo: 'peticion', nombre: 'Ana Prueba', celular: '3001234567', estado: 'abierta', prueba: 0, codigo: s.codigo },
    ]);
    const [c, ...mas] = await t.filas('SELECT origen, documento, acepto, casilla FROM consentimientos');
    expect(mas).toEqual([]);
    expect(c).toMatchObject({ origen: 'solicitud', documento: 'datos', acepto: 1 });
    expect(c.casilla).toMatch(/para responder esta solicitud/);
  });

  test('una consulta de datos vence en 10 días hábiles, y mandada dos veces es la misma', async () => {
    const s = solicitudDe({ tipo: 'datos-consulta', celular: '', correo: 'ana@ejemplo.co', pedido: '261216-AAAA' });
    expect((await t.pedir('/api/solicitudes', { cuerpo: s })).cuerpo.dias).toBe(10);
    expect((await t.pedir('/api/solicitudes', { cuerpo: s })).cuerpo).toEqual({ ok: true, radicado: s.radicado, repetido: true });
  });

  test.each([
    [{ radicado: '1' }, 'Radicado no válido'],
    [{ tipo: 'otro' }, 'Tipo no válido'],
    [{ mensaje: 'corto' }, 'Faltan el nombre o el mensaje'],
    [{ celular: '', correo: '' }, 'Deja un celular o un correo para responderte'],
    [{ aceptaDatos: false }, 'Falta la autorización'],
  ])('mal hecha no entra: %j', async (cambios, error) => {
    const { r } = await radicar(cambios);
    expect([r.estado, r.cuerpo]).toEqual([400, { error }]);
  });

  test('desde otro sitio, muy grande, sin JSON, con GET o con demasiadas seguidas', async () => {
    expect((await t.pedir('/api/solicitudes', { cuerpo: solicitudDe(), desdeOtroSitio: true })).estado).toBe(403);
    expect((await t.pedir('/api/solicitudes', { cuerpo: solicitudDe({ relleno: 'x'.repeat(17_000) }) })).estado).toBe(413);
    expect((await t.pedir('/api/solicitudes', { cuerpo: 'hola' })).estado).toBe(400);
    expect((await t.pedir('/api/solicitudes')).estado).toBe(405);
    const estados = [];
    for (let i = 0; i < 11; i++) estados.push((await t.pedir('/api/solicitudes', { cuerpo: solicitudDe(), ip: '10.2.2.3' })).estado);
    expect(estados).toEqual([...Array(10).fill(200), 429]);
  });
});

describe('seguir el caso y responderlo', () => {
  test('quien radicó ve el estado y las fechas, sin lo que escribió; con otro código, nada', async () => {
    const { s } = await radicar();
    const clave = { r: s.radicado, c: s.codigo };
    const r = await t.pedir('/api/solicitudes/estado', { cuerpo: clave });
    expect(r.cuerpo).toMatchObject({
      radicado: s.radicado,
      tipo: 'Petición',
      estado: 'abierta',
      estadoNombre: 'Abierta',
      respondida: null,
      historial: [{ estado: 'Abierta' }],
    });
    expect(r.texto).not.toContain('Ana');
    expect((await t.pedir('/api/solicitudes/estado', { cuerpo: { ...clave, c: 'x'.repeat(24) } })).estado).toBe(404);
    expect((await t.pedir('/api/solicitudes/estado', { cuerpo: {} })).estado).toBe(404);
    expect((await t.pedir('/api/solicitudes/estado')).estado).toBe(405);
  });

  test('el equipo la tramita y la responde; queda en el historial y en la actividad', async () => {
    const { s } = await radicar();
    const a = `/admin/api/solicitudes/${s.radicado}`;
    expect((await t.pedir(`${a}/estado`, { como: ventas, cuerpo: { a: 'en-tramite' } })).cuerpo).toEqual({ ok: true });
    expect((await t.pedir(`${a}/estado`, { como: ventas, cuerpo: { a: 'en-tramite' } })).cuerpo).toEqual({ error: 'No hay nada que guardar.' });
    expect((await t.pedir(`${a}/estado`, { como: ventas, cuerpo: { a: 'respondida' } })).cuerpo).toEqual({ error: 'Escribe qué se le respondió.' });
    expect((await t.pedir(`${a}/estado`, { como: ventas, cuerpo: { a: 'respondida', nota: 'Llega más en marzo.' } })).cuerpo).toEqual({ ok: true });
    const r = (await t.pedir(a, { como: ventas })).cuerpo;
    expect(r).toMatchObject({ estado: 'respondida', respuesta: 'Llega más en marzo.', tipoNombre: 'Petición' });
    expect(r.historial.map((h: { de: string; a: string }) => [h.de, h.a])).toEqual([
      [null, 'abierta'],
      ['abierta', 'en-tramite'],
      ['en-tramite', 'respondida'],
    ]);
    expect((await t.filas("SELECT detalle FROM actividad WHERE accion = 'solicitud.estado'")).map((x) => x.detalle)).toEqual([
      'En trámite',
      'Respondida: Llega más en marzo.',
    ]);
  });

  test('la bandeja pone primero lo abierto; lo que no existe da 404', async () => {
    const r = (await t.pedir('/admin/api/solicitudes', { como: ventas })).cuerpo;
    expect(r.solicitudes.at(-1).estado).toBe('respondida');
    expect(r.hoy).toBe('2026-12-16');
    expect((await t.pedir('/admin/api/solicitudes/P-261216-ZZZZ', { como: ventas })).estado).toBe(404);
    expect((await t.pedir('/admin/api/solicitudes/otra', { como: ventas })).estado).toBe(404);
  });

  test('también se pueden ver las respondidas hace más de 90 días', async () => {
    const vieja =
      "INSERT INTO solicitudes (radicado, t, tipo, nombre, mensaje, estado, vence, respondida) VALUES ('P-250101-AAAA', 1, 'queja', 'Ana', 'x', 'respondida', '2025-01-20', 2)";
    await t.db.prepare(vieja).run();
    const ver = async (ruta: string) => {
      const { estado, cuerpo } = await t.pedir(ruta, { como: ventas });
      return [estado, cuerpo.solicitudes.some((s: { radicado: string }) => s.radicado === 'P-250101-AAAA')];
    };
    expect(await ver('/admin/api/solicitudes')).toEqual([200, false]);
    expect(await ver('/admin/api/solicitudes?todas=1')).toEqual([200, true]);
  });
});

describe('los datos de una persona', () => {
  const CEL = '3119998877';
  let pedido = '';

  test('buscar junta pedidos, solicitudes y consentimientos, y tapa el celular en la actividad', async () => {
    const p = pedidoDe({}, { celular: CEL, nombre: 'Beto Prueba', aceptaPromociones: true });
    pedido = p.numero;
    await t.pedir('/api/pedidos', { cuerpo: p, ip: '10.3.3.3' });
    const { s } = await radicar({ tipo: 'datos-supresion', celular: CEL, nombre: 'Beto Prueba', mensaje: 'Borren mis datos, por favor.' });
    const r = (await t.pedir(`/admin/api/datos?celular=${CEL}`, { como: ventas })).cuerpo;
    expect(r).toMatchObject({
      celular: CEL,
      reclamoEnTramite: s.radicado,
      pedidos: [{ numero: pedido, promociones: 1 }],
      solicitudes: [{ radicado: s.radicado, tipo: 'Borrar mis datos' }],
    });
    expect(r.consentimientos).toHaveLength(4);
    expect(r.consentimientos.every((c: { valido: boolean }) => c.valido)).toBe(true);
    expect((await t.filas("SELECT objeto FROM actividad WHERE accion = 'datos.buscar'"))[0].objeto).toBe('311•••••77');
    expect((await t.pedir(`/admin/api/pedidos/${pedido}`, { como: ventas })).cuerpo.reclamoEnTramite).toBe(s.radicado);
    expect((await t.pedir('/admin/api/datos?celular=123', { como: ventas })).estado).toBe(400);
  });

  test('la prueba de la autorización trae el texto exacto que aceptó', async () => {
    const r = (await t.pedir(`/admin/api/datos/consentimientos?referencia=${pedido}`, { como: ventas })).cuerpo;
    expect(r.consentimientos.map((c: { documento: string; valido: boolean }) => [c.documento, c.valido])).toEqual([
      ['terminos', true],
      ['datos', true],
      ['promociones', true],
    ]);
    expect(r.textos.map((x: { documento: string }) => x.documento).sort()).toEqual(['datos', 'terminos']);
    expect((await t.pedir('/admin/api/datos/consentimientos', { como: ventas })).cuerpo.consentimientos).toEqual([]);
  });

  test('si alguien cambia una fila en la base, el sello deja de cuadrar', async () => {
    await t.db.prepare("UPDATE consentimientos SET acepto = 0 WHERE referencia = ? AND documento = 'promociones'").bind(pedido).run();
    const r = (await t.pedir(`/admin/api/datos/consentimientos?referencia=${pedido}`, { como: ventas })).cuerpo;
    expect(r.consentimientos.map((c: { valido: boolean }) => c.valido)).toEqual([true, true, false]);
    await t.db.prepare("UPDATE consentimientos SET acepto = 1 WHERE referencia = ? AND documento = 'promociones'").bind(pedido).run();
  });

  test('exportar baja un archivo con todo, sin sellos ni códigos', async () => {
    const r = await t.pedir(`/admin/api/datos/exportar?celular=${CEL}`, { como: ventas });
    expect(r.cabeceras['content-disposition']).toBe(`attachment; filename="datos-${CEL}.json"`);
    expect(r.cuerpo).toMatchObject({ celular: CEL, pedidos: [{ numero: pedido, nombre: 'Beto Prueba' }] });
    expect(r.texto).not.toMatch(/"sello"|"codigo": "codigo-de-seguimiento/);
  });

  test('retirar promociones deja una prueba nueva y no borra la anterior', async () => {
    expect((await t.pedir('/admin/api/datos/promociones', { como: ventas, cuerpo: { celular: CEL, radicado: 'P-1' } })).cuerpo).toEqual({ ok: true });
    expect(await t.filas('SELECT promociones FROM pedidos WHERE numero = ?', pedido)).toEqual([{ promociones: 0 }]);
    expect(
      await t.filas("SELECT origen, referencia, acepto, navegador FROM consentimientos WHERE celular = ? AND documento = 'promociones' ORDER BY id", CEL),
    ).toEqual([
      { origen: 'pedido', referencia: pedido, acepto: 1, navegador: expect.stringContaining('Mozilla') },
      { origen: 'panel', referencia: 'P-1', acepto: 0, navegador: 'Panel: Persona ventas' },
    ]);
    expect((await t.pedir('/admin/api/datos/promociones', { como: ventas, cuerpo: {} })).estado).toBe(400);
  });

  test('corregir cambia el nombre y el celular, con motivo, sin tocar la prueba', async () => {
    const corregir = (cuerpo: Record<string, unknown>) => t.pedir('/admin/api/datos/corregir', { como: ventas, cuerpo });
    expect((await corregir({})).cuerpo.error).toMatch(/celular de 10/);
    expect((await corregir({ celular: CEL, nuevoCelular: '1' })).cuerpo.error).toMatch(/corregido debe tener/);
    expect((await corregir({ celular: CEL })).cuerpo.error).toMatch(/nombre o el celular corregido/);
    expect((await corregir({ celular: CEL, nombre: 'B' })).cuerpo.error).toMatch(/muy corto/);
    expect((await corregir({ celular: CEL, nombre: 'Alberto Prueba' })).cuerpo.error).toMatch(/motivo/);
    const r = await corregir({ celular: CEL, nombre: 'Alberto Prueba', nuevoCelular: '312 000 1122', motivo: 'Radicado P-1' });
    expect(r.cuerpo).toEqual({ ok: true, celular: '3120001122', pedidos: 1, solicitudes: 1 });
    expect(await t.filas('SELECT nombre, celular FROM pedidos WHERE numero = ?', pedido)).toEqual([{ nombre: 'Alberto Prueba', celular: '3120001122' }]);
    expect(await t.filas('SELECT DISTINCT nombre FROM consentimientos WHERE referencia = ?', pedido)).toEqual([{ nombre: 'Beto Prueba' }]);
    expect((await t.filas("SELECT detalle FROM actividad WHERE accion = 'datos.corregir'"))[0].detalle).toBe(
      'Radicado P-1 · nombre corregido · celular cambiado a 312•••••22',
    );
  });

  test('borrar los datos deja la venta sin nombre, y el sello sigue cuadrando', async () => {
    const borrar = (cuerpo: Record<string, unknown>) => t.pedir('/admin/api/datos/anonimizar', { como: ventas, cuerpo });
    expect((await borrar({ celular: '3120001122' })).estado).toBe(400);
    expect((await borrar({ motivo: 'Lo pidió' })).estado).toBe(400);
    expect((await borrar({ celular: '3120001122', motivo: 'Lo pidió en P-1' })).cuerpo).toEqual({ ok: true, pedidos: 1, solicitudes: 1, consentimientos: 0 });
    expect((await borrar({ celular: CEL, motivo: 'Lo pidió en P-1' })).cuerpo).toEqual({ ok: true, pedidos: 0, solicitudes: 0, consentimientos: 5 });
    expect(await t.filas('SELECT nombre, celular, direccion, total > 0 AS con_total, anonimizado FROM pedidos WHERE numero = ?', pedido)).toEqual([
      { nombre: 'Anonimizado', celular: null, direccion: null, con_total: 1, anonimizado: 1 },
    ]);
    const r = (await t.pedir(`/admin/api/datos/consentimientos?referencia=${pedido}`, { como: ventas })).cuerpo;
    expect(r.consentimientos.map((c: { nombre: null; valido: boolean }) => [c.nombre, c.valido])).toEqual(Array(3).fill([null, true]));
  });

  test('borrar los datos borra también lo que se le respondió, en todos los sitios donde se copia', async () => {
    const cel = '3157776655';
    const { s } = await radicar({ tipo: 'queja', celular: cel, nombre: 'Carla Prueba', mensaje: 'Llegó tarde, soy Carla Prueba.' });
    const otra = (await radicar({ tipo: 'queja', celular: '3157776644', nombre: 'Dora Prueba', mensaje: 'También llegó tarde.' })).s;
    const mover = (r: string, a: string, nota: string) => t.pedir(`/admin/api/solicitudes/${r}/estado`, { como: ventas, cuerpo: { a, nota } });
    await mover(s.radicado, 'en-tramite', 'Llamar a Carla Prueba.');
    await mover(s.radicado, 'respondida', 'Carla Prueba, te pedimos disculpas.');
    await mover(otra.radicado, 'respondida', 'Dora Prueba, te pedimos disculpas.');
    const r = await t.pedir('/admin/api/datos/anonimizar', { como: ventas, cuerpo: { celular: cel, motivo: 'Lo pidió por WhatsApp' } });
    expect(r.cuerpo).toEqual({ ok: true, pedidos: 0, solicitudes: 1, consentimientos: 1 });

    const todo = async () =>
      JSON.stringify([
        await t.filas('SELECT * FROM solicitudes'),
        await t.filas('SELECT * FROM solicitud_historial'),
        await t.filas('SELECT * FROM actividad'),
        await t.filas('SELECT * FROM consentimientos'),
      ]);
    expect(await todo()).not.toContain('Carla');
    expect(await t.filas('SELECT tipo, estado, mensaje, respuesta, respondida > 0 AS con_fecha FROM solicitudes WHERE radicado = ?', s.radicado)).toEqual([
      { tipo: 'queja', estado: 'respondida', mensaje: '(anonimizado)', respuesta: null, con_fecha: 1 },
    ]);
    expect(await t.filas('SELECT de, a, nombre, nota FROM solicitud_historial WHERE radicado = ? ORDER BY t', s.radicado)).toEqual([
      { de: null, a: 'abierta', nombre: 'Cliente', nota: null },
      { de: 'abierta', a: 'en-tramite', nombre: 'Persona ventas', nota: null },
      { de: 'en-tramite', a: 'respondida', nombre: 'Persona ventas', nota: null },
    ]);

    // Las de otra persona siguen completas, y lo que se anote después queda como constancia.
    expect(await t.filas('SELECT nombre, respuesta FROM solicitudes WHERE radicado = ?', otra.radicado)).toEqual([
      { nombre: 'Dora Prueba', respuesta: 'Dora Prueba, te pedimos disculpas.' },
    ]);
    expect(await t.filas('SELECT detalle FROM actividad WHERE objeto = ?', otra.radicado)).toEqual([
      { detalle: 'Respondida: Dora Prueba, te pedimos disculpas.' },
    ]);
    await mover(s.radicado, 'respondida', 'Ya borramos tus datos.');
    await t.limpieza();
    expect(await t.filas('SELECT respuesta FROM solicitudes WHERE radicado = ?', s.radicado)).toEqual([{ respuesta: 'Ya borramos tus datos.' }]);
  });

  test('una ruta que no existe', async () => {
    expect((await t.pedir('/admin/api/datos/otra', { como: ventas, cuerpo: {} })).estado).toBe(404);
  });
});
