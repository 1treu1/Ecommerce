// Los pasos en Cloudflare, sin salir a internet: Wrangler es de mentira (wrangler-de-mentira.mjs) y la tienda en vivo
// también (una función que contesta como el Worker). Git sí es de verdad, en una carpeta temporal.
// R30: si se corta, sigue donde iba sin crear nada dos veces. R31: no toca lo que ya existe y no muestra secretos.
// R32: los nombres salen del slug. R33: si Cloudflare dice que no por un límite, dice cuál.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { llamarWrangler, nombresDe, porQueNo, revisarEnVivo } from '../cloudflare.mjs';
import { correr, leerEstado, nuevaTienda } from '../index.mjs';
import { herramienta, moduloFicha } from '../plantilla.mjs';

const DATOS = fileURLToPath(new URL('./organizadores.json', import.meta.url));
const WRANGLER = fileURLToPath(new URL('./wrangler-de-mentira.mjs', import.meta.url));
const HOY = '2026-12-17';
const SLUG = 'orden-en-casa';
const URL_EN_VIVO = `https://${SLUG}.cuenta-de-prueba.workers.dev`;
const CREAN = ['d1 create', 'd1 migrations apply', 'r2 bucket create', 'secret bulk', 'deploy'];

// Los commits de la prueba van con un nombre inventado, no con el de quien la corre. Y sin el aviso de los finales de
// línea por cada archivo (core.safecrlf), que en Windows llena la pantalla.
Object.assign(process.env, {
  GIT_AUTHOR_NAME: 'Prueba',
  GIT_AUTHOR_EMAIL: 'prueba@ejemplo.com',
  GIT_COMMITTER_NAME: 'Prueba',
  GIT_COMMITTER_EMAIL: 'prueba@ejemplo.com',
  GIT_CONFIG_COUNT: '1',
  GIT_CONFIG_KEY_0: 'core.safecrlf',
  GIT_CONFIG_VALUE_0: 'false',
});

let carpeta;
let catalogo;
let leerJsonc;
before(async () => {
  carpeta = mkdtempSync(join(tmpdir(), 'nueva-tienda-cloudflare-'));
  ({ leerJsonc } = await herramienta('jsonc.mjs'));
  // El catálogo que publicaría la tienda (src/pages/catalogo.json.ts), con las etiquetas como las escribe la ficha.
  const m = await moduloFicha();
  catalogo = JSON.parse(readFileSync(DATOS, 'utf8')).productos.map((p) => ({
    slug: p.id,
    disponible: true,
    conservacion: p.conservacion,
    soloMayores: false,
    presentaciones: p.presentaciones.map((x) => ({ etiqueta: m.etiqueta(x.contenido, x.unidad, x.nombre), precio: x.precio, pesoGramos: x.peso })),
  }));
});
after(() => rmSync(carpeta, { recursive: true, force: true }));

const git = (args, cwd) => spawnSync('git', args, { cwd, encoding: 'utf8' });
const comandoDe = (args) => {
  const i = args.findIndex((a) => a.startsWith('-'));
  return (i < 0 ? args : args.slice(0, i)).join(' ');
};

/** La tienda publicada, de mentira: contesta como el Worker y, al recibir un pedido, sella sus autorizaciones en la base. */
function tiendaEnVivo(nube, cambios = {}) {
  const visitas = [];
  const buscar = async (url, init = {}) => {
    const { pathname } = new URL(url);
    visitas.push(`${init.method ?? 'GET'} ${pathname}`);
    if (cambios[pathname]) return cambios[pathname](init);
    if (pathname === '/') return new Response('<!doctype html><html><head><meta name="robots" content="noindex"></head><body>Orden en Casa</body></html>');
    if (pathname === '/robots.txt') return new Response('User-agent: *\nAllow: /\n');
    if (pathname === '/admin/api/yo') return Response.json({ error: 'Sin sesión' }, { status: 401 });
    if (pathname === '/catalogo.json') return Response.json(catalogo);
    if (pathname === '/api/pedidos' && init.method === 'POST') {
      // Lo que revisa el servidor antes de guardar (src/modulos/pedidos/servidor/compra).
      const e = JSON.parse(init.body);
      const p = catalogo.find((x) => x.slug === e.lineas?.[0]?.slug);
      const cuadra =
        /^\d{6}-[A-Z2-9]{4}$/.test(e.numero) &&
        /^[\w-]{20,64}$/.test(e.codigo) &&
        e.datos?.aceptaTerminos === true &&
        e.datos?.aceptaDatos === true &&
        e.datos.nombre.length >= 3 &&
        p?.presentaciones.some((x) => x.etiqueta === e.lineas[0].presentacion && x.precio === e.lineas[0].precio) &&
        e.destino === '11001' &&
        typeof e.envio === 'string';
      if (!cuadra) return Response.json({ error: 'No cuadra' }, { status: 400 });
      const ruta = join(nube, 'cuenta.json');
      const cuenta = JSON.parse(readFileSync(ruta, 'utf8'));
      cuenta.consentimientos = [
        ...(cuenta.consentimientos ?? []),
        ...['terminos', 'datos'].map((documento) => ({ referencia: e.numero, documento, acepto: 1, sellado: 1 })),
      ];
      writeFileSync(ruta, JSON.stringify(cuenta));
      return Response.json({ ok: true, numero: e.numero });
    }
    return new Response('No está', { status: 404 });
  };
  return { buscar, visitas };
}

/** Una tienda de ensayo: su carpeta, su «cuenta de Cloudflare» de mentira y su copia de los datos. */
function ensayo(nombre, { cuenta } = {}) {
  const raiz = join(carpeta, nombre);
  const nube = join(raiz, 'nube');
  mkdirSync(nube, { recursive: true });
  if (cuenta) writeFileSync(join(nube, 'cuenta.json'), JSON.stringify({ bases: [], depositos: [], workers: [], secretos: {}, ...cuenta }));
  const datos = join(raiz, 'datos.json');
  copyFileSync(DATOS, datos);
  const destino = join(raiz, 'tienda');
  const app = join(destino, 'apps', SLUG);
  const diario = () =>
    existsSync(join(nube, 'diario.jsonl'))
      ? readFileSync(join(nube, 'diario.jsonl'), 'utf8')
          .trim()
          .split('\n')
          .map((l) => JSON.parse(l))
      : [];
  // Wrangler de mentira escribe la cuenta la primera vez que crea algo.
  const laCuenta = () =>
    existsSync(join(nube, 'cuenta.json'))
      ? JSON.parse(readFileSync(join(nube, 'cuenta.json'), 'utf8'))
      : { bases: [], depositos: [], workers: [], secretos: {} };

  /** Corre el generador. `respuestas`: lo que se contesta, en orden. `env`: cómo se porta el Wrangler de mentira. */
  async function correrlo({ flags = [], respuestas = [], env = {}, cookies = true, cambios } = {}) {
    for (const k of ['WDM_CUENTAS', 'WDM_FALLA', 'WDM_URL']) delete process.env[k];
    Object.assign(process.env, { WDM_CARPETA: nube }, env);
    const tienda = tiendaEnVivo(nube, cambios);
    const dicho = [];
    const corridos = [];
    const pendientes = [...respuestas];
    const io = {
      escribir: (t) => dicho.push(t),
      leer: async (p) => {
        dicho.push(p);
        assert.equal(typeof pendientes[0], 'string', `No esperaba la pregunta: ${p}`);
        return pendientes.shift();
      },
      siNo: async (p) => {
        dicho.push(p);
        assert.equal(typeof pendientes[0], 'boolean', `No esperaba la pregunta: ${p}`);
        return pendientes.shift();
      },
      correr: (comando, cwd) => {
        corridos.push({ comando, cwd });
        // git, de verdad; lo de npm (instalar, probar, construir) y la revisión de cookies, como si saliera bien.
        if (Array.isArray(comando) && comando[0] === 'git') return correr(comando, cwd);
        if (Array.isArray(comando) && comando[1] === 'herramientas/cookies.mjs') return cookies;
        return true;
      },
      enVivo: { buscar: tienda.buscar, pausa: 0 },
    };
    const antes = diario().length;
    const r = await nuevaTienda({ datos, destino, hoy: HOY, wrangler: WRANGLER, flags: new Set(flags) }, io);
    assert.deepEqual(pendientes, [], 'Quedaron respuestas sin usar: no hizo una pregunta que debía hacer.');
    const nuevas = diario().slice(antes);
    return { r, texto: dicho.join('\n'), corridos, tienda, nuevas, comandos: nuevas.map((x) => comandoDe(x.args)) };
  }
  return { raiz, nube, datos, destino, app, diario, laCuenta, correrlo };
}

const wranglerDe = (app) => leerJsonc(readFileSync(join(app, 'wrangler.jsonc'), 'utf8'));

describe('una tienda nueva, publicada en prueba', () => {
  const e = ensayo('nueva');
  let primera;
  before(async () => {
    // Contesta que sí a seguir en Cloudflare y que sí a crear; los commits, sin preguntar.
    primera = await e.correrlo({ flags: ['commit'], respuestas: [true, true] });
    assert.equal(primera.r.ok, true, primera.texto);
  });

  it('pregunta antes de ir a Cloudflare, y otra vez antes de crear, con la cuenta y los nombres a la vista', () => {
    const t = primera.texto;
    assert.match(t, /¿Seguimos en Cloudflare\?/);
    assert.match(t, /Cuenta: Cuenta de prueba \(cuenta-1\)/);
    assert.match(t, /el Worker «orden-en-casa», la base «orden-en-casa-datos», el depósito de fotos «orden-en-casa-fotos» y tres secretos/);
    assert.ok(t.indexOf('¿Creo todo esto en esa cuenta?') < t.indexOf('Creo la base de datos'));
  });

  it('crea cada cosa una vez, en orden, y todo en la cuenta que escogiste', () => {
    assert.deepEqual(primera.comandos, [
      'whoami',
      'd1 list',
      'r2 bucket list',
      'deployments list',
      `d1 create ${SLUG}-datos`,
      `d1 migrations apply ${SLUG}-datos`,
      `r2 bucket create ${SLUG}-fotos`,
      'secret bulk',
      'deploy',
      `d1 execute ${SLUG}-datos`,
    ]);
    for (const x of primera.nuevas.slice(1)) assert.equal(x.cuentaPedida, 'cuenta-1', x.args.join(' '));
  });

  it('escribe en wrangler.jsonc la cuenta y la base que creó, con los nombres del slug (R32)', () => {
    const config = wranglerDe(e.app);
    const base = e.laCuenta().bases.find((b) => b.name === `${SLUG}-datos`);
    assert.equal(config.name, SLUG);
    assert.equal(config.account_id, 'cuenta-1');
    assert.deepEqual(
      config.d1_databases.map((d) => [d.binding, d.database_name, d.database_id]),
      [['BASE', `${SLUG}-datos`, base.uuid]],
    );
    assert.deepEqual(
      config.r2_buckets.map((d) => [d.binding, d.bucket_name]),
      [['FOTOS', `${SLUG}-fotos`]],
    );
    assert.deepEqual(leerEstado(e.destino).cloudflare, {
      cuenta: { id: 'cuenta-1', nombre: 'Cuenta de prueba' },
      baseId: base.uuid,
      fotos: `${SLUG}-fotos`,
      url: URL_EN_VIVO,
    });
  });

  it('manda los tres secretos por la entrada de Wrangler: nunca en un argumento ni en la pantalla (R31)', () => {
    const bulk = primera.nuevas.find((x) => comandoDe(x.args) === 'secret bulk');
    assert.deepEqual(bulk.args, ['secret', 'bulk', '--name', SLUG]);
    assert.deepEqual(bulk.entrada, { CLAVE_ADMIN: 43, FIRMA_ADMIN: 43, SELLO: 43 });
    assert.deepEqual(e.laCuenta().secretos[SLUG], ['CLAVE_ADMIN', 'FIRMA_ADMIN', 'SELLO']);
    // La clave de arranque solo está en su archivo. Las otras dos no quedan en ningún lado: ninguna cosa de su forma
    // aparece en los argumentos.
    const clave = readFileSync(join(e.app, 'CLAVE-ADMIN.txt'), 'utf8').split('\n')[1];
    assert.match(clave, /^[\w-]{43}$/);
    const argumentos = e.diario().flatMap((x) => x.args);
    assert.ok(!argumentos.some((a) => /^[\w-]{43}$/.test(a) || a.includes(clave)));
    assert.ok(!primera.texto.includes(clave));
  });

  it('git no guarda la clave de arranque ni el estado del generador, y la cuenta y la base quedan en un commit', () => {
    assert.equal(git(['check-ignore', '-q', `apps/${SLUG}/CLAVE-ADMIN.txt`], e.destino).status, 0);
    const guardados = git(['ls-files'], e.destino).stdout.split('\n');
    assert.ok(guardados.includes(`apps/${SLUG}/wrangler.jsonc`));
    assert.ok(!guardados.some((f) => /CLAVE-ADMIN|\.nueva-tienda\.json|\.dev\.vars/.test(f)));
    assert.deepEqual(git(['log', '--format=%s'], e.destino).stdout.trim().split('\n'), [
      'Orden en Casa en Cloudflare: su cuenta y su base',
      `Primera versión de Orden en Casa, desde la plantilla (${leerEstado(e.destino).plantilla.commit.slice(0, 7)})`,
    ]);
    assert.equal(git(['status', '--porcelain'], e.destino).stdout, '');
  });

  it('la revisa en vivo: fuera de Google, el panel cerrado, un pedido de prueba sellado y cero cookies', () => {
    assert.deepEqual(primera.tienda.visitas, ['GET /', 'GET /robots.txt', 'GET /admin/api/yo', 'GET /catalogo.json', 'POST /api/pedidos']);
    const [pedido] = e.laCuenta().consentimientos;
    assert.match(pedido.referencia, /^261217-[A-Z2-9]{4}$/);
    const cookies = primera.corridos.find((x) => x.comando[1] === 'herramientas/cookies.mjs');
    assert.deepEqual([cookies.comando.slice(1), cookies.cwd], [['herramientas/cookies.mjs', URL_EN_VIVO], e.app]);
    for (const que of ['fuera de Google', 'El panel pide entrar', 'Un pedido de prueba', 'quedó sellada', 'Cero cookies'])
      assert.match(primera.texto, new RegExp(`✓ [^\\n]*${que}`));
  });

  it('al final dice dónde quedó, cómo crea el dueño su cuenta y qué falta para vender', () => {
    const t = primera.texto;
    assert.match(t, new RegExp(`Orden en Casa está en ${URL_EN_VIVO}, en prueba`));
    assert.ok(t.includes(`${URL_EN_VIVO}/admin/`) && t.includes(`apps/${SLUG}/CLAVE-ADMIN.txt`));
    assert.match(t, /Para recibir pedidos \(estado «vendiendo»\) falta:|Ya tiene lo que necesita para recibir pedidos/);
  });

  it('si lo corres otra vez, no crea nada: solo revisa que sigas en la misma cuenta (R30)', async () => {
    const otra = await e.correrlo({ flags: ['commit'] });
    assert.equal(otra.r.ok, true, otra.texto);
    assert.deepEqual(otra.comandos, ['whoami']);
    assert.match(otra.texto, /✓ Publico la tienda, en prueba \(ya estaba\)/);
  });

  it('si cambian los datos, vuelve a publicar sin tocar la base, las fotos ni los secretos', async () => {
    const clave = readFileSync(join(e.app, 'CLAVE-ADMIN.txt'), 'utf8');
    const datos = JSON.parse(readFileSync(e.datos, 'utf8'));
    writeFileSync(e.datos, JSON.stringify({ ...datos, descripcion: 'Tienda inventada para probar la plantilla: un especiero y un tendedero. No vende nada.' }));
    const otra = await e.correrlo({ flags: ['commit'] });
    assert.equal(otra.r.ok, true, otra.texto);
    assert.deepEqual(otra.comandos, ['whoami', 'deploy', `d1 execute ${SLUG}-datos`]);
    const config = wranglerDe(e.app);
    assert.equal(config.account_id, 'cuenta-1');
    assert.equal(config.d1_databases[0].database_id, leerEstado(e.destino).cloudflare.baseId);
    assert.equal(readFileSync(join(e.app, 'CLAVE-ADMIN.txt'), 'utf8'), clave);
  });

  it('la revisión en vivo dice qué falló y por qué', async () => {
    const w = llamarWrangler(e.app, WRANGLER);
    process.env.WDM_CARPETA = e.nube;
    const { buscar } = tiendaEnVivo(e.nube, {
      '/': () => new Response('<html><head></head><body>Sin noindex</body></html>'),
      '/robots.txt': () => new Response('User-agent: *\nDisallow: /\n'),
      '/admin/api/yo': () => Response.json({ error: 'El panel todavía no está configurado.' }, { status: 503 }),
      '/api/pedidos': () => Response.json({ error: 'Faltan las autorizaciones' }, { status: 400 }),
    });
    const lista = await revisarEnVivo({
      url: URL_EN_VIVO,
      app: e.app,
      w,
      base: `${SLUG}-datos`,
      hoy: HOY,
      io: { correr: () => false },
      buscar,
      intentos: 1,
      pausa: 0,
    });
    assert.deepEqual(
      lista.map((x) => [x.ok, x.que]),
      [
        [false, 'La página abre y está fuera de Google (noindex)'],
        [false, 'robots.txt deja leer el noindex (no cierra todo)'],
        [false, 'El panel pide entrar'],
        [false, 'Un pedido de prueba'],
        [false, 'Cero cookies en la parte pública'],
      ],
    );
    assert.match(lista[2].detalle, /faltan los secretos/);
    assert.match(lista[3].detalle, /400/);
    assert.match(lista[4].detalle, new RegExp(`npm run cookies -- ${URL_EN_VIVO}`));
  });

  it('una tienda recién publicada puede tardar en abrir: la primera visita espera', async () => {
    let intentos = 0;
    const { buscar } = tiendaEnVivo(e.nube, {
      '/': () => (++intentos < 3 ? new Response('Todavía no', { status: 404 }) : new Response('<meta name="robots" content="noindex">')),
    });
    const lista = await revisarEnVivo({
      url: URL_EN_VIVO,
      app: e.app,
      w: llamarWrangler(e.app, WRANGLER),
      base: `${SLUG}-datos`,
      hoy: HOY,
      io: { correr: () => true },
      buscar,
      intentos: 5,
      pausa: 0,
    });
    assert.equal(intentos, 3);
    assert.ok(lista[0].ok);
  });
});

describe('si algo se corta o Cloudflare dice que no', () => {
  it('se cortó al crear la base: la vez siguiente toma la que quedó, sin crear otra (R30), y dice el límite (R33)', async () => {
    const e = ensayo('base-cortada');
    const una = await e.correrlo({ flags: ['sin-commit', 'si-a-cloudflare'], env: { WDM_FALLA: 'd1 create:limite' } });
    assert.deepEqual([una.r.ok, una.r.paso], [false, 'base']);
    assert.match(una.texto, /Cloudflare no dejó crear la base «orden-en-casa-datos»/);
    assert.match(una.texto, /no deja más bases de datos en esta cuenta: el plan gratis permite 10\. .*una cuenta de Cloudflare por dueño/);
    assert.equal(leerEstado(e.destino).cloudflare.creando, 'base');
    // Como si Cloudflare sí la hubiera creado y la respuesta no hubiera llegado.
    const cuenta = e.laCuenta();
    writeFileSync(join(e.nube, 'cuenta.json'), JSON.stringify({ ...cuenta, bases: [{ name: `${SLUG}-datos`, uuid: '11111111-2222-4333-8444-555555555555' }] }));
    const otra = await e.correrlo({ flags: ['sin-commit'] });
    assert.equal(otra.r.ok, true, otra.texto);
    assert.deepEqual(otra.comandos, [
      'whoami',
      'd1 list',
      `d1 migrations apply ${SLUG}-datos`,
      `r2 bucket create ${SLUG}-fotos`,
      'secret bulk',
      'deploy',
      `d1 execute ${SLUG}-datos`,
    ]);
    assert.equal(wranglerDe(e.app).d1_databases[0].database_id, '11111111-2222-4333-8444-555555555555');
    assert.equal(leerEstado(e.destino).cloudflare.creando, undefined);
  });

  it('no toca lo que ya existe: si hay algo con esos nombres, para sin crear nada (R31)', async () => {
    const e = ensayo('ocupado', { cuenta: { workers: [SLUG], bases: [{ name: `${SLUG}-datos`, uuid: '99999999-2222-4333-8444-555555555555' }] } });
    const r = await e.correrlo({ flags: ['sin-commit', 'si-a-cloudflare'] });
    assert.deepEqual([r.r.ok, r.r.paso], [false, 'nombres-libres']);
    assert.match(r.texto, /ya existe la base «orden-en-casa-datos» y el Worker «orden-en-casa»\. El generador no toca lo que ya existe/);
    assert.ok(!r.comandos.some((c) => CREAN.some((x) => c === x || c.startsWith(`${x} `))), r.comandos.join(', '));
  });

  it('el plan gratis no deja más tareas programadas: lo dice, y al arreglarlo sigue desde publicar (R33, R30)', async () => {
    const e = ensayo('sin-tareas');
    const una = await e.correrlo({ flags: ['sin-commit', 'si-a-cloudflare'], env: { WDM_FALLA: 'deploy:cron' } });
    assert.deepEqual([una.r.ok, una.r.paso], [false, 'publicar']);
    assert.match(una.texto, /no deja más tareas programadas en esta cuenta: el plan gratis permite 5.*una cuenta de Cloudflare por dueño/);
    // Los secretos ya están: la tienda nunca corre sin sus claves.
    assert.ok(una.comandos.indexOf('secret bulk') < una.comandos.indexOf('deploy'));
    const otra = await e.correrlo({ flags: ['sin-commit'] });
    assert.equal(otra.r.ok, true, otra.texto);
    assert.deepEqual(otra.comandos, ['whoami', 'deploy', `d1 execute ${SLUG}-datos`]);
  });

  it('la cuenta no tiene R2: dice cómo activarlo o apagar las fotos desde el panel', async () => {
    const e = ensayo('sin-r2');
    const r = await e.correrlo({ flags: ['sin-commit', 'si-a-cloudflare'], env: { WDM_FALLA: 'r2 bucket create:r2' } });
    assert.deepEqual([r.r.ok, r.r.paso], [false, 'fotos']);
    assert.match(r.texto, /no tiene R2 activado.*fotosDesdeElPanel/);
    assert.doesNotMatch(r.texto, /una cuenta de Cloudflare por dueño/);
  });

  it('sin sesión de Wrangler: dice cómo entrar, sin crear nada', async () => {
    const e = ensayo('sin-sesion');
    const r = await e.correrlo({ flags: ['sin-commit', 'si-a-cloudflare'], env: { WDM_CUENTAS: 'ninguna' } });
    assert.deepEqual([r.r.ok, r.r.paso], [false, 'cuenta']);
    assert.match(r.texto, /npx wrangler login/);
    assert.deepEqual(r.comandos, ['whoami']);
  });

  it('con varias cuentas pregunta en cuál, y todo va a esa', async () => {
    const e = ensayo('varias');
    const cuentas = JSON.stringify([
      { id: 'cuenta-a', name: 'La de la familia' },
      { id: 'cuenta-b', name: 'La de la tienda' },
    ]);
    const r = await e.correrlo({ flags: ['sin-commit', 'si-a-cloudflare'], respuestas: ['2'], env: { WDM_CUENTAS: cuentas } });
    assert.equal(r.r.ok, true, r.texto);
    assert.match(r.texto, /1\. La de la familia \(cuenta-a\)\n.*2\. La de la tienda \(cuenta-b\)/);
    for (const x of r.nuevas.slice(1)) assert.equal(x.cuentaPedida, 'cuenta-b', x.args.join(' '));
    assert.equal(wranglerDe(e.app).account_id, 'cuenta-b');
  });

  it('si dices que no, no crea nada; y con --sin-cloudflare ni siquiera mira la cuenta', async () => {
    const e = ensayo('no');
    const sin = await e.correrlo({ flags: ['sin-commit', 'sin-cloudflare'] });
    assert.equal(sin.r.ok, true, sin.texto);
    assert.deepEqual(sin.comandos, []);
    assert.match(sin.texto, /--cloudflare/);
    const no = await e.correrlo({ flags: ['sin-commit'], respuestas: [true, false] });
    assert.equal(no.r.ok, true, no.texto);
    assert.deepEqual(no.comandos, ['whoami']);
    assert.match(no.texto, /No creé nada/);
    assert.equal(leerEstado(e.destino).cloudflare, undefined);
    assert.ok(!existsSync(join(e.app, 'CLAVE-ADMIN.txt')));
  });
});

describe('las piezas', () => {
  it('los nombres salen del slug; sin fotos desde el panel no hay depósito (R32)', () => {
    assert.deepEqual(nombresDe({ slug: 'mi-tienda', modulos: { fotosDesdeElPanel: true } }), {
      worker: 'mi-tienda',
      base: 'mi-tienda-datos',
      fotos: 'mi-tienda-fotos',
    });
    assert.equal(nombresDe({ slug: 'mi-tienda', modulos: { fotosDesdeElPanel: false } }).fotos, null);
  });

  it('dice qué límite del plan gratis se cruzó (R33), y no inventa uno si el error es otro', () => {
    assert.match(
      porQueNo('You have exceeded the limit of 5 cron triggers for your account. [code: 100110]'),
      /tareas programadas.*permite 5.*una cuenta de Cloudflare por dueño/,
    );
    assert.match(porQueNo('You have reached the maximum number of D1 databases for your account. [code: 7406]'), /bases de datos.*permite 10/);
    assert.match(porQueNo('You have exceeded the limit of 100 workers on your account.'), /más Workers/);
    assert.match(porQueNo('Please enable R2 through the Cloudflare Dashboard. [code: 10042]'), /no tiene R2 activado/);
    assert.equal(porQueNo('Authentication error [code: 10000]'), null);
  });
});
