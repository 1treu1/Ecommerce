// Lo que ya está guardado tiene que seguir sirviendo. datos-viejos.json lo creó el código de antes de pasar el servidor
// a módulos (commit 83d5cbc), con datos inventados y los secretos de prueba: una cuenta con su sesión abierta, un pedido
// y una solicitud con sus autorizaciones. Si esta prueba falla, el equipo tendría que volver a entrar o las
// autorizaciones guardadas dejarían de cuadrar: se arregla el código, no se rehace el archivo.
// Único cambio a mano (2026-12-28): el WhatsApp de tres textos legales viejos es de mentira. Ninguna autorización los usa.
import { expect, test } from 'vitest';
import viejo from './datos-viejos.json';
import { abrirTienda, codigoDelCelular, type Persona } from './tienda';

const t = await abrirTienda();
const dueno: Persona = { id: viejo.base.personas[0].id, nombre: 'Dora Prueba', correo: viejo.acceso.correo, cookie: viejo.acceso.cookie };

await t.db.batch(
  Object.entries(viejo.base as Record<string, Record<string, unknown>[]>).flatMap(([tabla, filas]) =>
    filas.map((f) =>
      t.db
        .prepare(
          `INSERT OR REPLACE INTO ${tabla} (${Object.keys(f).join(', ')}) VALUES (${Object.keys(f)
            .map(() => '?')
            .join(', ')})`,
        )
        .bind(...Object.values(f)),
    ),
  ),
);
t.pasar(3600_000);

test('la sesión que estaba abierta sigue abierta', async () => {
  const panel = await t.pedir('/admin/', { como: dueno });
  expect([panel.estado, panel.texto.includes('El panel')]).toEqual([200, true]);
  expect((await t.pedir('/admin/api/yo', { como: dueno })).cuerpo).toMatchObject({ nombre: 'Dora Prueba', rol: 'dueno' });
});

test('la clave guardada y el código del celular siguen abriendo el panel', async () => {
  const { correo, clave, totp } = viejo.acceso;
  const entrar = (c: string) => t.pedir('/admin/entrar', { cuerpo: new URLSearchParams({ correo, clave: c }) });
  expect((await entrar('otra clave cualquiera')).estado).toBe(401);
  const r = await entrar(clave);
  const paso = r.cookies.find((c) => c.startsWith('paso='))?.match(/=([^;]*)/)?.[1];
  const entro = await t.pedir('/admin/codigo', {
    cuerpo: new URLSearchParams({ codigo: codigoDelCelular(totp, t.ahora + 1000) }),
    cabeceras: { cookie: `paso=${paso}` },
  });
  expect([entro.estado, entro.cabeceras.location]).toEqual([303, '/admin/']);
  expect(entro.cookies.some((c) => /^sesion=[\w-]{43};/.test(c))).toBe(true);
});

test('las autorizaciones selladas cuadran, y dejan de cuadrar si alguien las cambia', async () => {
  const validas = async (referencia: string) =>
    (await t.pedir(`/admin/api/datos/consentimientos?referencia=${referencia}`, { como: dueno })).cuerpo.consentimientos.map(
      (c: { valido: boolean }) => c.valido,
    );
  expect(await validas(viejo.pedido.numero)).toEqual([true, true, true]);
  expect(await validas(viejo.solicitud.radicado)).toEqual([true]);
  await t.db.prepare("UPDATE consentimientos SET casilla = 'otra cosa' WHERE referencia = ? AND documento = 'datos'").bind(viejo.pedido.numero).run();
  expect(await validas(viejo.pedido.numero)).toEqual([true, false, true]);
});

test('los enlaces que ya tienen los clientes siguen abriendo su pedido y su solicitud', async () => {
  const pedido = await t.pedir('/api/pedidos/estado', { cuerpo: { n: viejo.pedido.numero, c: viejo.pedido.codigo } });
  expect([pedido.estado, pedido.cuerpo.estado]).toEqual([200, 'nuevo']);
  const solicitud = await t.pedir('/api/solicitudes/estado', { cuerpo: { r: viejo.solicitud.radicado, c: viejo.solicitud.codigo } });
  expect([solicitud.estado, solicitud.cuerpo.estado]).toEqual([200, 'abierta']);
});
