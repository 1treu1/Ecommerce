// Un Wrangler de mentira, para probar los pasos de Cloudflare sin internet. Contesta como Cloudflare y anota cada llamada.
// De lo que recibe por la entrada (ahí van los secretos) solo anota qué claves trae y cuánto miden, nunca los valores.
// Se maneja con variables de entorno:
//   WDM_CARPETA     donde guarda lo que «existe» en la cuenta (cuenta.json) y lo que le pidieron (diario.jsonl)
//   WDM_CUENTAS     las cuentas de la sesión, en JSON: [{ "id": "…", "name": "…" }]. «ninguna» = no ha entrado
//   WDM_FALLA       un error a propósito: «deploy:cron», «d1 create:limite», «r2 bucket create:r2»
//   WDM_URL         la dirección que devuelve deploy (por defecto, https://<nombre>.cuenta-de-prueba.workers.dev)
import { appendFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';

const args = process.argv.slice(2);
const carpeta = process.env.WDM_CARPETA;
const rutaCuenta = join(carpeta, 'cuenta.json');
const cuenta = existsSync(rutaCuenta) ? JSON.parse(readFileSync(rutaCuenta, 'utf8')) : { bases: [], depositos: [], workers: [], secretos: {} };
const guardar = () => writeFileSync(rutaCuenta, JSON.stringify(cuenta, null, 2));

let entrada = '';
try {
  entrada = readFileSync(0, 'utf8');
} catch {
  entrada = '';
}
let leida = null;
try {
  leida = entrada ? JSON.parse(entrada) : null;
} catch {
  leida = null;
}
appendFileSync(
  join(carpeta, 'diario.jsonl'),
  `${JSON.stringify({ args, cuentaPedida: process.env.CLOUDFLARE_ACCOUNT_ID ?? null, entrada: leida ? Object.fromEntries(Object.entries(leida).map(([k, v]) => [k, String(v).length])) : null })}\n`,
);

// Las palabras antes de la primera opción: «deployments list», «d1 create orden-en-casa-datos».
const primera = args.findIndex((a) => a.startsWith('-'));
const comando = (primera < 0 ? args : args.slice(0, primera)).join(' ');
const es = (inicio) => comando === inicio || comando.startsWith(`${inicio} `);
const falla = (process.env.WDM_FALLA ?? '').split(':');
const salir = (codigo, salida = '', error = '') => {
  if (salida) process.stdout.write(salida);
  if (error) process.stderr.write(error);
  process.exit(codigo);
};
const uuidDe = (nombre) => {
  const h = createHash('sha256').update(nombre).digest('hex');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-8${h.slice(17, 20)}-${h.slice(20, 32)}`;
};
const nombreDelWorker = () => {
  const i = args.indexOf('--name');
  if (i >= 0) return args[i + 1];
  const config = readFileSync('wrangler.jsonc', 'utf8');
  return config.match(/"name": "([^"]+)"/)[1];
};
const errorDeApi = (texto, codigo) => `✘ [ERROR] A request to the Cloudflare API failed.\n\n  ${texto} [code: ${codigo}]\n`;

if (args[0] === 'whoami') {
  const cuentas = process.env.WDM_CUENTAS === 'ninguna' ? null : JSON.parse(process.env.WDM_CUENTAS ?? '[{"id":"cuenta-1","name":"Cuenta de prueba"}]');
  if (!cuentas) salir(1, '', JSON.stringify({ loggedIn: false }));
  salir(0, JSON.stringify({ loggedIn: true, authType: 'OAuth Token', email: 'alguien@ejemplo.com', accounts: cuentas }));
}
if (falla[0] && es(falla[0])) {
  const errores = {
    cron: errorDeApi('You have exceeded the limit of 5 cron triggers for your account.', 100110),
    limite: errorDeApi('You have reached the maximum number of D1 databases for your account.', 7406),
    r2: errorDeApi('Please enable R2 through the Cloudflare Dashboard.', 10042),
  };
  salir(1, '', errores[falla[1]] ?? errorDeApi('Algo salió mal.', 10000));
}
if (es('d1 list')) salir(0, JSON.stringify(cuenta.bases.map((b) => ({ uuid: b.uuid, name: b.name }))));
if (es('r2 bucket list'))
  salir(0, `Listing buckets...\n${cuenta.depositos.map((d) => `name:           ${d}\ncreation_date:  2026-12-17T00:00:00.000Z`).join('\n\n')}\n`);
if (es('deployments list')) {
  const nombre = nombreDelWorker();
  if (cuenta.workers.includes(nombre)) salir(0, '[]');
  salir(1, '', errorDeApi('This Worker does not exist on your account.', 10007));
}
if (es('d1 create')) {
  const nombre = args[2];
  const uuid = uuidDe(nombre);
  cuenta.bases.push({ name: nombre, uuid });
  guardar();
  salir(
    0,
    `✅ Successfully created DB '${nombre}' in region ENAM\n{\n  "d1_databases": [\n    {\n      "binding": "DB",\n      "database_name": "${nombre}",\n      "database_id": "${uuid}"\n    }\n  ]\n}\n`,
  );
}
if (es('d1 migrations apply')) {
  if (!cuenta.bases.some((b) => b.name === args[3])) salir(1, '', errorDeApi(`Couldn't find a D1 DB with the name or binding '${args[3]}'`, 7404));
  salir(0, '✅ Migrations applied.\n');
}
if (es('r2 bucket create')) {
  cuenta.depositos.push(args[3]);
  guardar();
  salir(0, `Creating bucket '${args[3]}'...\n✅ Created bucket '${args[3]}'\n`);
}
if (es('secret bulk')) {
  const nombre = nombreDelWorker();
  if (!leida || !Object.keys(leida).length) salir(1, '', '🚨 No content found in file, or piped input.\n');
  if (!cuenta.workers.includes(nombre)) cuenta.workers.push(nombre);
  cuenta.secretos[nombre] = Object.keys(leida);
  guardar();
  salir(
    0,
    `🌀 Processing the secrets for the Worker "${nombre}"\n${Object.keys(leida)
      .map((k) => `✨ Successfully created secret for key: ${k}`)
      .join('\n')}\n`,
  );
}
if (es('deploy')) {
  const nombre = nombreDelWorker();
  if (!cuenta.workers.includes(nombre)) cuenta.workers.push(nombre);
  guardar();
  const url = process.env.WDM_URL ?? `https://${nombre}.cuenta-de-prueba.workers.dev`;
  salir(0, `Uploaded ${nombre}\nDeployed ${nombre} triggers\n  ${url}\n  schedule: 0 8 * * *\n`);
}
if (es('d1 execute')) {
  const sql = args[args.indexOf('--command') + 1];
  const numero = sql.match(/referencia = '([^']+)'/)?.[1];
  const filas = (cuenta.consentimientos ?? []).filter((f) => f.referencia === numero).map(({ documento, acepto, sellado }) => ({ documento, acepto, sellado }));
  salir(0, JSON.stringify([{ results: filas, success: true, meta: {} }]));
}
salir(1, '', `El Wrangler de mentira no sabe hacer: ${args.join(' ')}\n`);
