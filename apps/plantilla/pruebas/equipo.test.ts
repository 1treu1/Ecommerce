// Las cuentas del equipo: la primera cuenta, entrar con clave y código, las invitaciones, los cambios de rol y
// las sesiones. El código de 6 números se calcula aquí aparte, como lo haría el celular.
import { describe, expect, test } from 'vitest';
import { abrirTienda, codigoDelCelular, SECRETOS, type Persona, type Respuesta } from './tienda';

const t = await abrirTienda();

const formulario = (datos: Record<string, string>) => new URLSearchParams(datos);
/** El valor de la cookie que dejó la respuesta, o '' si la borró. */
const cookie = (r: Respuesta, nombre: string) => r.cookies.find((c) => c.startsWith(`${nombre}=`))?.match(/=([^;]*)/)?.[1];
const alerta = (r: Respuesta) => r.texto.match(/role="alert">([^<]*)</)?.[1];
const secretoDe = (r: Respuesta) => r.texto.match(/<code>([^<]+)<\/code>/)![1].replace(/ /g, '');
const enviar = (ruta: string, datos: Record<string, string>, o: { paso?: string; ip?: string; otro?: boolean } = {}) =>
  t.pedir(ruta, { cuerpo: formulario(datos), ip: o.ip, desdeOtroSitio: o.otro, cabeceras: o.paso ? { cookie: `paso=${o.paso}` } : {} });

const CLAVE = 'una frase larga de prueba';
const dueno: Persona = { id: '', nombre: 'Dora Prueba', correo: 'dora@ejemplo.co', cookie: '' };
let secretoDueno = '';

/** Desde el paso firmado hasta la sesión abierta, configurando el segundo factor. */
async function activar(paso: string) {
  const qr = await t.pedir('/admin/segundo-factor', { cabeceras: { cookie: `paso=${paso}` } });
  expect(qr.texto).toContain('<svg');
  const secreto = secretoDe(qr);
  const r = await enviar('/admin/segundo-factor', { codigo: codigoDelCelular(secreto, t.ahora + 1000) }, { paso });
  return { secreto, r };
}

describe('la primera cuenta', () => {
  test('mientras nadie tenga cuenta, /admin la ofrece', async () => {
    const r = await t.pedir('/admin/');
    expect([r.estado, r.texto.includes('Crear la primera cuenta')]).toEqual([200, true]);
    expect(r.cabeceras).toMatchObject({
      'cache-control': 'no-store',
      'x-robots-tag': 'noindex, nofollow',
      'content-security-policy': "frame-ancestors 'none'",
      'referrer-policy': 'same-origin',
      'x-content-type-options': 'nosniff',
    });
  });

  test('pide la clave de arranque y datos buenos', async () => {
    const bien = { vieja: SECRETOS.CLAVE_ADMIN, nombre: dueno.nombre, correo: 'Dora@Ejemplo.co ', clave: CLAVE, repetir: CLAVE };
    const probar = async (cambios: Record<string, string>) => {
      const r = await enviar('/admin/primera', { ...bien, ...cambios });
      return [r.estado, alerta(r)];
    };
    expect(await probar({ vieja: 'otra' })).toEqual([401, 'Esa no es la clave de arranque.']);
    expect(await probar({ nombre: 'D' })).toEqual([400, 'Escribe tu nombre.']);
    expect(await probar({ correo: 'dora' })).toEqual([400, 'Escribe un correo válido.']);
    expect(await probar({ repetir: 'distinta' })).toEqual([400, 'Las dos claves no son iguales.']);
    expect(await probar({ clave: 'corta', repetir: 'corta' })).toEqual([400, 'La clave debe tener al menos 10 caracteres.']);
    expect((await enviar('/admin/primera', bien, { otro: true })).estado).toBe(403);
    expect(await t.filas('SELECT * FROM personas')).toEqual([]);

    const r = await enviar('/admin/primera', bien);
    expect([r.estado, r.cabeceras.location]).toEqual([303, '/admin/segundo-factor']);
    const { secreto, r: entro } = await activar(cookie(r, 'paso')!);
    expect([entro.estado, entro.cabeceras.location]).toEqual([303, '/admin/']);
    expect(entro.cookies.find((c) => c.startsWith('sesion='))).toMatch(/^sesion=[\w-]{43}; Path=\/admin; HttpOnly; Secure; SameSite=Strict; Max-Age=43200$/);
    secretoDueno = secreto;
    dueno.cookie = cookie(entro, 'sesion')!;
    const [p] = await t.filas('SELECT id, correo, rol, clave, totp FROM personas');
    expect(p).toMatchObject({ correo: dueno.correo, rol: 'dueno', totp: secreto });
    expect(p.clave).toMatch(/^pbkdf2\$100000\$[0-9a-f]{32}\$[0-9a-f]{64}$/);
    dueno.id = p.id;
  });

  test('con un Dueño, la clave de arranque ya no abre nada', async () => {
    expect((await t.pedir('/admin/')).texto).toContain('action="/admin/entrar"');
    const r = await enviar('/admin/primera', { vieja: SECRETOS.CLAVE_ADMIN, nombre: 'Otra', correo: 'otra@ejemplo.co', clave: CLAVE, repetir: CLAVE });
    expect([r.estado, r.cabeceras.location]).toEqual([303, '/admin/']);
    expect(await t.filas('SELECT COUNT(*) AS n FROM personas')).toEqual([{ n: 1 }]);
  });
});

describe('entrar', () => {
  test('con la sesión abierta se ve el panel; sin ella, la entrada', async () => {
    const panel = await t.pedir('/admin/', { como: dueno });
    expect(panel.texto).toContain('El panel');
    expect(panel.cabeceras['content-security-policy']).toBe("frame-ancestors 'none'; frame-src 'self'");
    expect((await t.pedir('/admin/otra', { como: dueno })).cabeceras.location).toBe('/admin/');
    expect((await t.pedir('/admin/otra')).cabeceras.location).toBe('/admin/');
    expect((await t.pedir('/admin/?correo=dora%40ejemplo.co')).texto).toContain('value="dora@ejemplo.co"');
  });

  test('clave y código; un código no sirve dos veces', async () => {
    t.pasar(60_000);
    const mala = await enviar('/admin/entrar', { correo: dueno.correo, clave: 'no es esta clave' });
    expect([mala.estado, alerta(mala)]).toEqual([401, 'El correo o la clave no coinciden.']);
    const r = await enviar('/admin/entrar', { correo: dueno.correo, clave: CLAVE });
    expect(r.cabeceras.location).toBe('/admin/codigo');
    const paso = cookie(r, 'paso')!;
    expect((await t.pedir('/admin/codigo', { cabeceras: { cookie: `paso=${paso}` } })).texto).toContain('Tu código');
    const malo = await enviar('/admin/codigo', { codigo: '000000' }, { paso });
    expect([malo.estado, alerta(malo)]).toEqual([401, 'Ese código no sirve. Mira el que muestra ahora tu app.']);
    const codigo = codigoDelCelular(secretoDueno, t.ahora + 1000);
    expect((await enviar('/admin/codigo', { codigo }, { paso })).cabeceras.location).toBe('/admin/');
    expect((await enviar('/admin/codigo', { codigo }, { paso })).estado).toBe(401);
  });

  test('un paso vencido, cambiado o que no hay manda a la entrada', async () => {
    const r = await enviar('/admin/entrar', { correo: dueno.correo, clave: CLAVE });
    const paso = cookie(r, 'paso')!;
    for (const p of [paso.replace('codigo:', 'configurar:'), 'x.1.y', ''])
      expect((await enviar('/admin/codigo', { codigo: '123456' }, { paso: p })).cabeceras.location).toBe('/admin/');
    expect((await t.pedir('/admin/segundo-factor', { cabeceras: { cookie: `paso=${paso}` } })).cabeceras.location).toBe('/admin/');
    t.pasar(11 * 60_000);
    expect((await enviar('/admin/codigo', { codigo: '123456' }, { paso })).cabeceras.location).toBe('/admin/');
  });

  test('después de 8 fallos, espera 15 minutos', async () => {
    const ip = '10.9.9.9';
    const estados = [];
    for (let i = 0; i < 9; i++) estados.push((await enviar('/admin/entrar', { correo: 'nadie@ejemplo.co', clave: 'x' }, { ip })).estado);
    expect(estados).toEqual([...Array(8).fill(401), 429]);
    t.pasar(15 * 60_000);
    expect((await enviar('/admin/entrar', { correo: 'nadie@ejemplo.co', clave: 'x' }, { ip })).estado).toBe(401);
  });
});

describe('el equipo', () => {
  const bea: Persona = { id: '', nombre: 'Bea Prueba', correo: 'bea@ejemplo.co', cookie: '' };
  const equipo = (ruta: string, cuerpo: unknown, metodo = 'POST') => t.pedir(`/admin/api/equipo${ruta}`, { como: dueno, metodo, cuerpo });

  test('invitar crea un enlace que sirve una vez', async () => {
    expect((await equipo('', { correo: 'x', nombre: 'Bea', rol: 'ventas' })).cuerpo).toEqual({ error: 'Escribe un correo válido.' });
    expect((await equipo('', { correo: bea.correo, nombre: 'B', rol: 'ventas' })).cuerpo).toEqual({ error: 'Escribe el nombre de la persona.' });
    expect((await equipo('', { correo: bea.correo, nombre: 'Bea', rol: 'jefa' })).cuerpo).toEqual({ error: 'Elige un rol.' });
    const r = (await equipo('', { correo: bea.correo, nombre: bea.nombre, rol: 'ventas', precios: true })).cuerpo;
    expect(r).toMatchObject({ ok: true, enlace: expect.stringMatching(/^https:\/\/tienda\.example\/admin\/invitacion\?t=[\w-]{32}$/) });
    bea.id = r.id;
    expect((await equipo('', { correo: bea.correo, nombre: bea.nombre, rol: 'ventas' })).estado).toBe(409);

    const token = new URL(r.enlace).searchParams.get('t')!;
    expect((await t.pedir(`/admin/invitacion?t=${token}`)).texto).toContain('Hola, Bea Prueba.');
    const con = (clave: string, repetir = clave) => enviar('/admin/invitacion', { t: token, clave, repetir });
    expect(alerta(await con('bea-12345678'))).toBe('La clave no puede contener tu correo.');
    expect(alerta(await con(CLAVE, 'otra'))).toBe('Las dos claves no son iguales.');
    const acepto = await con(CLAVE);
    expect(acepto.cabeceras.location).toBe('/admin/segundo-factor');
    expect((await activar(cookie(acepto, 'paso')!)).r.cabeceras.location).toBe('/admin/');
    expect((await t.pedir(`/admin/invitacion?t=${token}`)).estado).toBe(410);
    expect((await t.pedir('/admin/invitacion')).estado).toBe(410);
  });

  test('cada quien ve sus permisos, y el Dueño, a todos', async () => {
    t.pasar(60_000);
    const r = await enviar('/admin/entrar', { correo: bea.correo, clave: CLAVE });
    const [{ totp }] = await t.filas('SELECT totp FROM personas WHERE id = ?', bea.id);
    const entro = await enviar('/admin/codigo', { codigo: codigoDelCelular(totp, t.ahora + 1000) }, { paso: cookie(r, 'paso') });
    bea.cookie = cookie(entro, 'sesion')!;
    const yo = (await t.pedir('/admin/api/yo', { como: bea })).cuerpo;
    expect(yo).toMatchObject({ id: bea.id, nombre: bea.nombre, correo: bea.correo, rol: 'ventas', rolNombre: 'Ventas' });
    expect(yo.permisos).toContain('productos');
    const { personas, roles } = (await t.pedir('/admin/api/equipo', { como: dueno })).cuerpo;
    expect(personas.map((p: { nombre: string; tiene_clave: number; tiene_totp: number }) => [p.nombre, p.tiene_clave, p.tiene_totp])).toEqual([
      ['Bea Prueba', 1, 1],
      ['Dora Prueba', 1, 1],
    ]);
    expect(Object.keys(roles)).toEqual(['dueno', 'ventas', 'bodega', 'lectura']);
    expect(JSON.stringify(personas)).not.toMatch(/pbkdf2|"totp"/);
  });

  test('cambiar la clave propia cierra las otras sesiones', async () => {
    const cambiar = (actual: string, nueva: string) => t.pedir('/admin/api/yo/clave', { como: bea, cuerpo: { actual, nueva } });
    expect((await cambiar('otra', CLAVE)).cuerpo).toEqual({ error: 'La clave actual no es esa.' });
    expect((await cambiar(CLAVE, '1111111111')).cuerpo).toEqual({ error: 'Esa clave es muy fácil de adivinar.' });
    expect(await t.filas('SELECT COUNT(*) AS n FROM sesiones WHERE persona = ?', bea.id)).toEqual([{ n: 2 }]);
    expect((await cambiar(CLAVE, 'otra frase larga')).cuerpo).toEqual({ ok: true });
    expect(await t.filas('SELECT COUNT(*) AS n FROM sesiones WHERE persona = ?', bea.id)).toEqual([{ n: 1 }]);
    expect((await t.pedir('/admin/api/yo', { como: bea })).estado).toBe(200);
  });

  test('cambiar el rol, cerrar sesiones y quitar el acceso', async () => {
    expect((await equipo(`/${bea.id}`, { rol: 'bodega', precios: false }, 'PATCH')).cuerpo).toEqual({ ok: true });
    expect((await t.pedir('/admin/api/yo', { como: bea })).cuerpo.permisos).toEqual(['pedidos', 'pedidos.bodega', 'inventario']);
    expect((await equipo(`/${bea.id}`, { rol: 'jefa' }, 'PATCH')).estado).toBe(400);
    expect((await equipo(`/${bea.id}/cerrar-sesiones`, {})).cuerpo).toEqual({ ok: true });
    expect((await t.pedir('/admin/api/yo', { como: bea })).estado).toBe(401);
    expect((await equipo(`/${bea.id}`, { activo: false }, 'PATCH')).cuerpo).toEqual({ ok: true });
    expect((await enviar('/admin/entrar', { correo: bea.correo, clave: 'otra frase larga' })).estado).toBe(401);
    expect((await equipo(`/${bea.id}`, { activo: false }, 'PATCH')).cuerpo).toEqual({ ok: true });
  });

  test('restablecer devuelve el acceso con un enlace nuevo', async () => {
    const r = (await equipo(`/${bea.id}/restablecer`, {})).cuerpo;
    expect(await t.filas('SELECT activo, clave, totp FROM personas WHERE id = ?', bea.id)).toEqual([{ activo: 1, clave: null, totp: null }]);
    t.pasar(73 * 3600_000);
    expect((await t.pedir(new URL(r.enlace).pathname + new URL(r.enlace).search)).estado).toBe(410);
  });

  test('siempre queda al menos un Dueño; lo que no existe da 404', async () => {
    dueno.cookie = (await t.persona('dueno')).cookie;
    const [propio] = await t.filas("SELECT id FROM personas WHERE id = 'id-dueno'");
    expect((await equipo(`/${dueno.id}`, { activo: false }, 'PATCH')).cuerpo).toEqual({ ok: true });
    expect((await equipo(`/${propio.id}`, { rol: 'ventas' }, 'PATCH')).cuerpo).toEqual({ error: 'Tiene que quedar al menos un Dueño con acceso.' });
    expect((await equipo('/no-existe', {}, 'PATCH')).cuerpo).toEqual({ error: 'Esa persona no existe.' });
    expect((await equipo('/no/existe', {})).estado).toBe(404);
    expect((await equipo(`/${propio.id}`, {}, 'PUT')).estado).toBe(404);
  });

  test('todo queda en la actividad, que se puede filtrar', async () => {
    const { actividad } = (await t.pedir('/admin/api/actividad', { como: dueno })).cuerpo;
    const acciones = new Set(actividad.map((a: { accion: string }) => a.accion));
    for (const a of [
      'entrar',
      'persona.primera',
      'persona.segundo-factor',
      'persona.invitar',
      'persona.acepto',
      'persona.clave',
      'persona.cambiar',
      'persona.quitar',
      'persona.cerrar-sesiones',
      'persona.restablecer',
    ])
      expect(acciones).toContain(a);
    const filtrada = (await t.pedir('/admin/api/actividad?q=invitar', { como: dueno })).cuerpo.actividad;
    expect(filtrada).toMatchObject([{ accion: 'persona.invitar', objeto: bea.correo, detalle: 'Ventas + productos' }]);
  });

  test('salir cierra la sesión y borra las cookies', async () => {
    const r = await t.pedir('/admin/salir', { como: dueno, cuerpo: formulario({}) });
    expect([r.cabeceras.location, cookie(r, 'sesion'), cookie(r, 'pase'), cookie(r, 'paso')]).toEqual(['/admin/', '', '', '']);
    expect((await t.pedir('/admin/api/yo', { como: dueno })).cuerpo).toEqual({ error: 'Sin sesión' });
  });
});
