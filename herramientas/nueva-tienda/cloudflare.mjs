// Los pasos en Cloudflare (specs/003-plantilla/spec.md, sección 6, pasos 6 a 11). Es la única parte del generador que sale
// a internet, y solo después de tu «sí», con la cuenta y los nombres a la vista.
// - Nunca toca un Worker, una base o un depósito que ya existan, no crea la cuenta del Dueño y no muestra los secretos:
//   van a Cloudflare por la entrada de Wrangler, no por un argumento ni por un archivo (R31).
// - Si se corta, al correrlo otra vez sigue donde iba, sin crear nada dos veces (R30). Lo creado queda en .nueva-tienda.json.
// - Si Cloudflare dice que no por el límite del plan gratis, dice cuál (R33).
// Para probarlo sin internet: --wrangler <un .mjs que haga de Wrangler> (pruebas/wrangler-de-mentira.mjs).
import { spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { setTimeout as esperar } from 'node:timers/promises';
import { conLaBase, conLaCuenta } from './ficha.mjs';
import { herramienta } from './plantilla.mjs';

const UUID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/;
const enLista = (xs) => new Intl.ListFormat('es').format(xs);

/** Los nombres salen del slug (R32). Sin fotos desde el panel, no hay depósito. */
export const nombresDe = ({ slug, modulos }) => ({ worker: slug, base: `${slug}-datos`, fotos: modulos.fotosDesdeElPanel ? `${slug}-fotos` : null });

/**
 * Llama a Wrangler en la carpeta de la tienda: el suyo, o uno de mentira. Los argumentos nunca llevan secretos: lo
 * delicado va por `entrada`. Con `usarCuenta(id)`, todo lo que sigue va a esa cuenta.
 */
export function llamarWrangler(app, deMentira) {
  const programa = deMentira ?? join(app, 'node_modules', 'wrangler', 'bin', 'wrangler.js');
  let cuenta;
  const w = (args, { entrada = '' } = {}) => {
    const r = spawnSync(process.execPath, [programa, ...args], {
      cwd: app,
      input: entrada,
      encoding: 'utf8',
      env: { ...process.env, WRANGLER_SEND_METRICS: 'false', ...(cuenta ? { CLOUDFLARE_ACCOUNT_ID: cuenta } : {}) },
      maxBuffer: 64 * 1024 * 1024,
    });
    return { ok: r.status === 0, salida: r.stdout ?? '', error: `${r.stderr ?? ''}${r.error ? r.error.message : ''}` };
  };
  w.usarCuenta = (id) => {
    cuenta = id;
  };
  return w;
}

/** Lo que Cloudflare no deja hacer en el plan gratis, o sin activar algo (R33). */
const MOTIVOS = [
  {
    re: /cron.{0,80}(limit|exceed|maximum)|(limit|exceed|maximum).{0,80}cron/is,
    dicho: 'Cloudflare no deja más tareas programadas en esta cuenta: el plan gratis permite 5, y cada tienda usa una para la limpieza de cada noche.',
    limite: true,
  },
  {
    re: /(maximum|limit|too many|exceeded).{0,60}(d1 )?databases|databases?.{0,40}(limit|quota)/is,
    dicho: 'Cloudflare no deja más bases de datos en esta cuenta: el plan gratis permite 10.',
    limite: true,
  },
  {
    re: /(maximum|limit|too many|exceeded).{0,60}(workers|scripts)/is,
    dicho: 'Cloudflare no deja más Workers en esta cuenta.',
    limite: true,
  },
  {
    re: /enable R2|R2 (is not|isn't) enabled|\b10042\b/i,
    dicho:
      'La cuenta no tiene R2 activado. Actívalo en el panel de Cloudflare (es gratis hasta 10 GB), o apaga `fotosDesdeElPanel` en src/negocio.ts, y vuelve a correrlo.',
    limite: false,
  },
];

export function porQueNo(texto) {
  const m = MOTIVOS.find((x) => x.re.test(texto));
  if (!m) return null;
  return m.limite ? `${m.dicho} Por eso conviene una cuenta de Cloudflare por dueño de tienda: en una sola caben 5.` : m.dicho;
}

/** Dice por qué falló, sin secretos: si Wrangler llegara a repetir lo que recibió, se tapa. */
function fallo(io, que, r, secretos = []) {
  let texto = `${r.salida}\n${r.error}`.trim();
  for (const s of secretos) texto = texto.replaceAll(s, '[secreto]');
  const motivo = porQueNo(texto);
  io.escribir(`  Cloudflare no dejó ${que}.`);
  io.escribir(
    motivo
      ? `  ${motivo}`
      : texto
          .split('\n')
          .slice(-12)
          .map((l) => `    ${l}`)
          .join('\n'),
  );
  return false;
}

function leerJson(texto) {
  try {
    return JSON.parse(texto);
  } catch {
    // Wrangler a veces escribe algo antes del JSON.
    const i = texto.search(/[[{]/);
    return i >= 0 ? JSON.parse(texto.slice(i)) : null;
  }
}

/** Las cuentas de la sesión de Wrangler: [{ id, name }], o null si no ha entrado. */
function cuentasDe(w) {
  const r = w(['whoami', '--json']);
  if (!r.ok) return null;
  const j = leerJson(r.salida);
  return j?.loggedIn ? (j.accounts ?? []) : null;
}

const SIN_SESION = (app) => `No has entrado a Cloudflare en este computador. Corre «npx wrangler login» en ${app} y vuelve a correr el generador.`;

/**
 * Si una corrida anterior ya escogió la cuenta, sigue en esa, y revisa que la sesión de este computador la tenga.
 * Devuelve false (y dice por qué) si no se puede seguir.
 */
export function retomarCuenta({ w, estado, app, io }) {
  const cuenta = estado.cloudflare?.cuenta;
  if (!cuenta) return true;
  const cuentas = cuentasDe(w);
  if (!cuentas) {
    io.escribir(`  ${SIN_SESION(app)}`);
    return false;
  }
  if (!cuentas.some((c) => c.id === cuenta.id)) {
    io.escribir(`  La tienda va en la cuenta «${cuenta.nombre}» (${cuenta.id}), y la sesión de Wrangler de este computador no la tiene.`);
    io.escribir('  Entra con esa cuenta («npx wrangler login») y vuelve a correrlo.');
    return false;
  }
  w.usarCuenta(cuenta.id);
  return true;
}

const basesDe = (w) => {
  const r = w(['d1', 'list', '--json']);
  return r.ok ? { ok: true, lista: leerJson(r.salida) ?? [] } : { ok: false, r };
};
const depositosDe = (w) => {
  const r = w(['r2', 'bucket', 'list']);
  return r.ok ? { ok: true, lista: [...r.salida.matchAll(/^name:\s+(\S+)/gm)].map((x) => x[1]) } : { ok: false, r };
};

/** El día en Colombia como en el número de pedido: 261217. */
const aammdd = (hoy) => hoy.slice(2).replaceAll('-', '');
const LETRAS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const alAzar = (n) => [...randomBytes(n)].map((b) => LETRAS[b % LETRAS.length]).join('');
const secreto = () => randomBytes(32).toString('base64url');

const CLAVE_ADMIN_TXT = (clave, nombre) => `La clave de arranque del panel de ${nombre}
${clave}

Sirve una sola vez: para crear la primera cuenta, la del Dueño. Entra a /admin/ de la tienda, escoge «Crear la primera
cuenta» y escríbela donde dice «Clave de arranque». Después ya no abre nada, y este archivo se puede borrar.
No la mandes por WhatsApp ni por correo. Git no guarda este archivo.
`;

/** La primera visita: una tienda recién publicada puede tardar unos segundos en responder (y un dominio, más). */
async function primeraVisita(buscar, url, { intentos, pausa }) {
  for (let i = 1; ; i++) {
    try {
      const r = await buscar(url);
      if (r.status === 200 || i >= intentos) return r;
    } catch (e) {
      if (i >= intentos) throw e;
    }
    await esperar(pausa);
  }
}

/**
 * La revisión en vivo (paso 10): fuera de Google, el panel pide entrar, cero cookies y un pedido de prueba con su
 * autorización sellada. Devuelve la lista de revisiones: [{ que, ok, detalle }].
 */
export async function revisarEnVivo({ url, app, w, base, hoy, io, buscar = fetch, intentos = 12, pausa = 5000 }) {
  const lista = [];
  const anotar = (que, ok, detalle = '') => lista.push({ que, ok, detalle });

  const inicio = await primeraVisita(buscar, `${url}/`, { intentos, pausa });
  const html = await inicio.text();
  const noindex = /noindex/.test(inicio.headers.get('x-robots-tag') ?? '') || /<meta name="robots" content="[^"]*noindex/.test(html);
  anotar('La página abre y está fuera de Google (noindex)', inicio.status === 200 && noindex, `responde ${inicio.status}`);

  const robots = await buscar(`${url}/robots.txt`);
  const textoRobots = await robots.text();
  anotar('robots.txt deja leer el noindex (no cierra todo)', robots.status === 200 && !/^Disallow:\s*\/\s*$/m.test(textoRobots), `responde ${robots.status}`);

  const panel = await buscar(`${url}/admin/api/yo`);
  anotar('El panel pide entrar', panel.status === 401, panel.status === 503 ? 'dice que no está configurado: faltan los secretos' : `responde ${panel.status}`);

  // Un pedido de prueba, como lo haría un cliente: el primer producto, a la ciudad de donde sale, por el envío más barato.
  const catalogo = await (await buscar(`${url}/catalogo.json`)).json();
  const { importar } = await herramienta('leer-ficha.mjs');
  const t = await importar(
    [
      "export { cotizar, leerMunicipios } from './src/modulos/envios';",
      "export { cargaDe } from './src/modulos/carrito';",
      "export { servicios } from './src/data/envios';",
      "export { negocio } from './src/negocio';",
      "export { default as municipios } from './src/modulos/envios/datos/municipios.json';",
    ].join('\n'),
    app,
  );
  const origen = t.leerMunicipios(t.municipios).find((x) => x.codigo === t.negocio.origen.codigo);
  const p = catalogo.find((x) => x.disponible) ?? catalogo[0];
  const x = p.presentaciones[0];
  const [opcion] = t.cotizar(
    origen,
    t.cargaDe([{ conservacion: p.conservacion, pesoGramos: x.pesoGramos, cantidad: 1 }]),
    t.servicios,
    t.negocio.frio,
  ).opciones;
  if (!opcion) {
    anotar('Un pedido de prueba', false, `ningún envío llega a ${origen.nombre}`);
    return lista;
  }
  const numero = `${aammdd(hoy)}-${alAzar(4)}`;
  const pedido = {
    numero,
    codigo: randomBytes(24).toString('base64url'),
    lineas: [{ slug: p.slug, presentacion: x.etiqueta, cantidad: 1, precio: x.precio }],
    destino: origen.codigo,
    envio: opcion.servicioId,
    datos: {
      nombre: 'Prueba del generador',
      celular: '300 123 4567',
      direccion: 'Pedido de prueba',
      // Con la tienda en prueba, todo pedido es de prueba y se borra al otro día (src/modulos/pedidos, R28).
      indicaciones: 'Lo hizo el generador al publicar la tienda. Es de prueba: se borra solo al otro día.',
      aceptaTerminos: true,
      aceptaDatos: true,
      ...(p.soloMayores ? { mayorDeEdad: true } : {}),
    },
  };
  const r = await buscar(`${url}/api/pedidos`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(pedido) });
  const cuerpo = await r.json().catch(() => null);
  anotar('Un pedido de prueba', r.status === 200 && cuerpo?.ok === true, `responde ${r.status} ${JSON.stringify(cuerpo)}`);
  if (r.status === 200) {
    // El número solo lleva letras y números (lo armó el generador): va tal cual en la consulta.
    const sql = `SELECT documento, acepto, length(sello) > 0 AS sellado FROM consentimientos WHERE referencia = '${numero}' ORDER BY documento`;
    const c = w(['d1', 'execute', base, '--remote', '--json', '--command', sql]);
    const filas = c.ok ? (leerJson(c.salida)?.[0]?.results ?? []) : [];
    const sellados = filas.filter((f) => f.acepto === 1 && f.sellado === 1).map((f) => f.documento);
    anotar(
      'Su autorización quedó sellada (términos y datos)',
      ['datos', 'terminos'].every((d) => sellados.includes(d)),
      c.ok ? `sellados: ${sellados.join(', ') || 'ninguno'}` : c.error.trim(),
    );
  }

  // herramientas/cookies.mjs recorre la tienda en Edge, sin ventana, y sale con 1 si encontró alguna cookie.
  anotar('Cero cookies en la parte pública', io.correr([process.execPath, 'herramientas/cookies.mjs', url], app), `npm run cookies -- ${url}`);
  return lista;
}

/** Los pasos en Cloudflare, en orden. Cada uno devuelve false si falló (y ya dijo por qué), o 'no' si la persona dijo que no. */
export const PASOS_CLOUDFLARE = [
  {
    id: 'cuenta',
    titulo: 'Miro con qué cuenta de Cloudflare entraste',
    async hacer({ w, ficha, estado, app, io, opciones, guardar }) {
      const cuentas = cuentasDe(w);
      if (!cuentas) {
        io.escribir(`  ${SIN_SESION(app)}`);
        return false;
      }
      if (!cuentas.length) {
        io.escribir('  Esa sesión de Cloudflare no tiene ninguna cuenta.');
        return false;
      }
      let cuenta = cuentas[0];
      if (cuentas.length > 1) {
        io.escribir('  Entraste con varias cuentas:');
        cuentas.forEach((c, i) => io.escribir(`    ${i + 1}. ${c.name} (${c.id})`));
        const n = Number((await io.leer('  ¿En cuál va la tienda? Escribe el número: ')).trim());
        if (!cuentas[n - 1]) {
          io.escribir('  Ese número no está en la lista. No creé nada.');
          return 'no';
        }
        cuenta = cuentas[n - 1];
      }
      const n = nombresDe(ficha.negocio);
      io.escribir(`  Cuenta: ${cuenta.name} (${cuenta.id})`);
      io.escribir(
        `  Voy a crear el Worker «${n.worker}», la base «${n.base}»${n.fotos ? `, el depósito de fotos «${n.fotos}»` : ''} y tres secretos (CLAVE_ADMIN, FIRMA_ADMIN y SELLO), que no se muestran.`,
      );
      io.escribir('  La tienda queda en prueba: fuera de Google, y los pedidos no llegan a WhatsApp.');
      const si = opciones.flags.has('si-a-cloudflare') || (await io.siNo('  ¿Creo todo esto en esa cuenta?'));
      if (!si) {
        io.escribir('  No creé nada.');
        return 'no';
      }
      estado.cloudflare = { cuenta: { id: cuenta.id, nombre: cuenta.name } };
      guardar();
      // La cuenta queda en wrangler.jsonc: así `npm run publicar` siempre va a la misma, aunque entres con varias.
      const ruta = join(app, 'wrangler.jsonc');
      const config = readFileSync(ruta, 'utf8');
      if (!config.includes('"account_id"')) writeFileSync(ruta, conLaCuenta(config, cuenta.id));
      w.usarCuenta(cuenta.id);
    },
  },
  {
    id: 'nombres-libres',
    titulo: 'Reviso que en la cuenta no exista nada con esos nombres',
    hacer({ w, ficha, io }) {
      const n = nombresDe(ficha.negocio);
      const ocupados = [];
      const bases = basesDe(w);
      if (!bases.ok) return fallo(io, 'ver las bases de la cuenta', bases.r);
      if (bases.lista.some((b) => b.name === n.base)) ocupados.push(`la base «${n.base}»`);
      if (n.fotos) {
        const depositos = depositosDe(w);
        if (!depositos.ok) return fallo(io, 'ver los depósitos de fotos de la cuenta', depositos.r);
        if (depositos.lista.includes(n.fotos)) ocupados.push(`el depósito «${n.fotos}»`);
      }
      const worker = w(['deployments', 'list', '--name', n.worker, '--json']);
      if (worker.ok) ocupados.push(`el Worker «${n.worker}»`);
      else if (!/does not exist|not found|\b10007\b/i.test(`${worker.salida}${worker.error}`))
        return fallo(io, 'revisar si ya hay un Worker con ese nombre', worker);
      if (!ocupados.length) return;
      io.escribir(`  En esa cuenta ya existe ${enLista(ocupados)}. El generador no toca lo que ya existe.`);
      io.escribir('  Si es de otra tienda, esta necesita otro slug. Si es de un intento anterior que ya no sirve, bórralo en Cloudflare y vuelve a correrlo.');
      return false;
    },
  },
  {
    id: 'base',
    titulo: 'Creo la base de datos y sus tablas',
    hacer({ w, ficha, estado, app, io, guardar }) {
      const n = nombresDe(ficha.negocio);
      let id = estado.cloudflare.baseId;
      // Si la vez pasada se cortó justo al crearla, ya existe y es nuestra: se toma su número.
      if (!id && estado.cloudflare.creando === 'base') {
        const bases = basesDe(w);
        id = bases.ok ? bases.lista.find((b) => b.name === n.base)?.uuid : undefined;
      }
      if (!id) {
        estado.cloudflare.creando = 'base';
        guardar();
        const r = w(['d1', 'create', n.base]);
        if (!r.ok) return fallo(io, `crear la base «${n.base}»`, r);
        id = r.salida.match(UUID)?.[0];
        if (!id) return fallo(io, `leer el número de la base «${n.base}»`, r);
      }
      estado.cloudflare.baseId = id;
      delete estado.cloudflare.creando;
      guardar();
      const ruta = join(app, 'wrangler.jsonc');
      const config = readFileSync(ruta, 'utf8');
      if (!config.includes(id)) writeFileSync(ruta, conLaBase(config, id));
      const tablas = w(['d1', 'migrations', 'apply', n.base, '--remote']);
      if (!tablas.ok) return fallo(io, `crear las tablas de «${n.base}»`, tablas);
    },
  },
  {
    id: 'fotos',
    titulo: 'Creo el depósito de fotos',
    hacer({ w, ficha, estado, io, guardar }) {
      const n = nombresDe(ficha.negocio);
      if (!n.fotos) return void io.escribir('  No hace falta: las fotos desde el panel están apagadas.');
      if (estado.cloudflare.fotos === n.fotos) return void io.escribir('  Ya estaba creado.');
      // Si la vez pasada se cortó justo al crearlo, ya existe y es nuestro.
      const yaEsta = estado.cloudflare.creando === 'fotos' && depositosDe(w).lista?.includes(n.fotos);
      if (!yaEsta) {
        estado.cloudflare.creando = 'fotos';
        guardar();
        const r = w(['r2', 'bucket', 'create', n.fotos]);
        if (!r.ok) return fallo(io, `crear el depósito «${n.fotos}»`, r);
      }
      estado.cloudflare.fotos = n.fotos;
      delete estado.cloudflare.creando;
      guardar();
    },
  },
  {
    id: 'secretos',
    titulo: 'Creo los secretos y los guardo en Cloudflare, sin mostrarlos',
    hacer({ w, ficha, app, io }) {
      const valores = { CLAVE_ADMIN: secreto(), FIRMA_ADMIN: secreto(), SELLO: secreto() };
      // La clave de arranque se guarda antes de mandarla: si algo se corta, no se pierde. Git no guarda el archivo.
      writeFileSync(join(app, 'CLAVE-ADMIN.txt'), CLAVE_ADMIN_TXT(valores.CLAVE_ADMIN, ficha.negocio.nombre));
      // Por la entrada de Wrangler: ni en un argumento (se ve en la lista de procesos) ni en un archivo.
      const r = w(['secret', 'bulk', '--name', ficha.negocio.slug], { entrada: JSON.stringify(valores) });
      if (!r.ok) return fallo(io, 'guardar los secretos', r, Object.values(valores));
      io.escribir(`  Listos. La clave de arranque quedó en ${join('apps', ficha.negocio.slug, 'CLAVE-ADMIN.txt')}.`);
    },
  },
  {
    id: 'publicar',
    titulo: 'Publico la tienda, en prueba',
    hacer({ w, ficha, estado, io, guardar }) {
      const r = w(['deploy']);
      if (!r.ok) return fallo(io, 'publicar la tienda', r);
      const url = ficha.negocio.dominio || r.salida.match(/https:\/\/[a-z0-9-]+(\.[a-z0-9-]+)*\.workers\.dev/)?.[0];
      if (!url) return fallo(io, 'decir en qué dirección quedó la tienda', r);
      estado.cloudflare.url = url;
      guardar();
      io.escribir(`  Quedó en ${url}`);
    },
  },
  {
    id: 'en-vivo',
    titulo: 'La reviso en vivo',
    async hacer({ w, ficha, estado, app, hoy, io }) {
      let lista;
      try {
        lista = await revisarEnVivo({ url: estado.cloudflare.url, app, w, base: nombresDe(ficha.negocio).base, hoy, io, ...io.enVivo });
      } catch (e) {
        io.escribir(`  No pude revisarla: ${e.message}`);
        return false;
      }
      for (const x of lista) io.escribir(`  ${x.ok ? '✓' : '✗'} ${x.que}${x.ok ? '' : `: ${x.detalle}`}`);
      if (lista.some((x) => !x.ok)) return false;
    },
  },
];

/** Lo último que se dice: dónde quedó, cómo crea su cuenta el dueño y qué falta para vender (paso 11). */
export function despedida({ ficha, estado, falta, m }) {
  const url = estado.cloudflare.url;
  const vender = m.loQueFrena(falta, 'vendiendo').map(m.enUnaFrase);
  return [
    `\n${ficha.negocio.nombre} está en ${url}, en prueba: se ve completa, pero los pedidos no llegan a WhatsApp y Google no la muestra.`,
    `\nPara que el dueño cree su cuenta: que abra ${url}/admin/, escoja «Crear la primera cuenta» y escriba la clave de arranque que está en apps/${ficha.negocio.slug}/CLAVE-ADMIN.txt. Esa cuenta no la crea el generador: es del dueño.`,
    vender.length
      ? `\nPara recibir pedidos (estado «vendiendo») falta:\n${vender.map((x) => `  • ${x}`).join('\n')}`
      : "\nYa tiene lo que necesita para recibir pedidos: cambia `estado` a 'vendiendo' en src/negocio.ts y publica con npm run publicar.",
  ].join('\n');
}
