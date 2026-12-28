// npm run comparar -- ../<slug>: en qué archivos del núcleo difieren una tienda y la plantilla (R4), para llevar y
// traer mejoras. No hay paquete que publicar ni actualizaciones automáticas: esto dice qué mirar, y la persona decide.
//
// - La ficha (lo propio de la tienda) no se compara, salvo package.json sin su nombre y wrangler.jsonc contra lo que el
//   generador escribiría hoy con la misma ficha.
// - El diseño se lista aparte: es normal que cada tienda lo cambie.
// - Con el commit del que salió la tienda (plantilla.json), dice quién cambió cada archivo: la tienda o la plantilla.
// Sale con 1 si el núcleo tiene diferencias.
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { seCopia } from './copiar.mjs';
import { conLaBase, conLaCuenta, wranglerDe } from './ficha.mjs';
import { ECOMMERCE, herramienta, PLANTILLA } from './plantilla.mjs';

/** Lo propio de cada tienda. */
const FICHA = [/^src\/negocio\.ts$/, /^src\/data\//, /^src\/content\//, /^src\/assets\/productos\//, /^public\/(compartir\.png|favicon\.svg)$/];
/** Lo que cada tienda hace suyo con su diseño: las páginas que ve el cliente, sus componentes sueltos y los estilos. */
const DISENO = [
  /^src\/pages\/(index|404|\[nosotros\])\.astro$/,
  /^src\/pages\/producto\//,
  /^src\/components\/[^/]+$/,
  /^src\/styles\//,
  /^src\/assets\/(?!productos\/)/,
];

export const parteDe = (ruta) => (FICHA.some((r) => r.test(ruta)) ? 'ficha' : DISENO.some((r) => r.test(ruta)) ? 'diseno' : 'nucleo');

/** Los archivos que vienen de la plantilla, con su ruta con «/». */
function archivos(raiz, carpeta = '') {
  const lista = [];
  for (const x of readdirSync(join(raiz, carpeta), { withFileTypes: true })) {
    const ruta = carpeta ? `${carpeta}/${x.name}` : x.name;
    if (!seCopia(ruta)) continue;
    if (x.isDirectory()) lista.push(...archivos(raiz, ruta));
    else lista.push(ruta);
  }
  return lista;
}

/** Igual si dicen lo mismo, aunque uno tenga finales de línea de Windows. */
const iguales = (a, b) => a.equals(b) || a.toString('utf8').replaceAll('\r\n', '\n') === b.toString('utf8').replaceAll('\r\n', '\n');

/** Cómo era el archivo en la plantilla cuando nació la tienda; null si no estaba o no se sabe. */
function enElCommit(commit, ruta) {
  if (!commit) return null;
  const r = spawnSync('git', ['show', `${commit}:apps/plantilla/${ruta}`], { cwd: ECOMMERCE, maxBuffer: 64 * 1024 * 1024 });
  return r.status === 0 ? r.stdout : null;
}

/** package.json sin su nombre: lo demás (scripts, librerías) es del núcleo. */
const sinNombre = (b) => {
  const { name, ...resto } = JSON.parse(b.toString('utf8'));
  return Buffer.from(JSON.stringify(resto));
};

/**
 * Compara la tienda de `carpeta` (la que armó el generador) con la plantilla. Devuelve
 * { tienda, destino, origen, nucleo: [{ ruta, como }], diseno: [ruta] }. `antes(ruta)` dice cómo era un archivo en la
 * plantilla cuando nació la tienda (por omisión, con git, en el commit de plantilla.json).
 */
export async function comparar(carpeta, { plantilla = PLANTILLA, antes } = {}) {
  const destino = resolve(carpeta);
  const estado = existsSync(join(destino, '.nueva-tienda.json')) ? JSON.parse(readFileSync(join(destino, '.nueva-tienda.json'), 'utf8')) : null;
  const slug = estado?.slug ?? (existsSync(join(destino, 'apps')) ? readdirSync(join(destino, 'apps'))[0] : undefined);
  const app = slug && join(destino, 'apps', slug);
  if (!app || !existsSync(join(app, 'src', 'negocio.ts'))) throw new Error(`En ${destino} no hay una tienda armada por el generador (falta apps/<slug>/src/negocio.ts).`);
  const origen = existsSync(join(destino, 'plantilla.json')) ? JSON.parse(readFileSync(join(destino, 'plantilla.json'), 'utf8')) : {};

  const deLaPlantilla = archivos(plantilla);
  const deLaTienda = archivos(app);
  const todos = [...new Set([...deLaPlantilla, ...deLaTienda])].sort();
  const nucleo = [];
  const diseno = [];
  const configuracion = [];
  for (const ruta of todos) {
    const parte = parteDe(ruta);
    if (parte === 'ficha') continue;
    const p = deLaPlantilla.includes(ruta) ? readFileSync(join(plantilla, ruta)) : null;
    const t = deLaTienda.includes(ruta) ? readFileSync(join(app, ruta)) : null;
    if (ruta === 'wrangler.jsonc' || ruta === 'package.json') continue;
    if (p && t && iguales(p, t)) continue;
    if (parte === 'diseno') {
      diseno.push(ruta);
      continue;
    }
    let como;
    if (!p) como = 'solo está en la tienda';
    else if (!t) como = 'solo está en la plantilla';
    else {
      const base = (antes ?? ((x) => enElCommit(origen.commit, x)))(ruta);
      if (base && iguales(base, t)) como = 'lo cambió la plantilla después: tráelo a la tienda';
      else if (base && iguales(base, p)) como = 'lo cambió la tienda: llévalo a la plantilla si sirve para todas';
      else if (base) como = 'cambiaron los dos';
      else como = 'distinto (no sé quién lo cambió: la plantilla no tenía ese archivo en git)';
    }
    nucleo.push({ ruta, como });
  }

  // package.json: lo mismo, salvo el nombre.
  if (!iguales(sinNombre(readFileSync(join(plantilla, 'package.json'))), sinNombre(readFileSync(join(app, 'package.json')))))
    configuracion.push({ ruta: 'package.json', como: 'cambian los comandos o las librerías' });
  // wrangler.jsonc: lo que el generador escribiría hoy con esta ficha, la cuenta y la base que ya tiene.
  const { importar } = await herramienta('leer-ficha.mjs');
  const { negocio } = await importar("export { negocio } from './src/negocio';", app);
  const actual = readFileSync(join(app, 'wrangler.jsonc'), 'utf8');
  let esperado = wranglerDe(readFileSync(join(plantilla, 'wrangler.jsonc'), 'utf8'), negocio);
  const cuenta = actual.match(/"account_id": "([^"]+)"/)?.[1];
  const idDeLaBase = actual.match(/"database_id": "([0-9a-f-]{36})"/)?.[1];
  if (cuenta) esperado = conLaCuenta(esperado, cuenta);
  if (idDeLaBase && !/^0{8}-/.test(idDeLaBase)) esperado = conLaBase(esperado, idDeLaBase);
  if (!iguales(Buffer.from(esperado), Buffer.from(actual))) configuracion.push({ ruta: 'wrangler.jsonc', como: 'no es lo que el generador escribiría hoy con esta ficha' });

  return { tienda: negocio.nombre, destino, origen, nucleo: [...configuracion, ...nucleo], diseno };
}

/** Lo que se muestra en la pantalla. */
export function enPalabras({ tienda, destino, origen, nucleo, diseno }) {
  const lineas = [];
  const commit = origen.commit ? `del commit ${origen.commit.slice(0, 7)}` : 'de un commit que no quedó anotado (falta plantilla.json)';
  lineas.push(`${tienda} (${destino}) salió de la plantilla ${commit}${origen.fecha ? `, el ${origen.fecha}` : ''}.`);
  if (origen.conCambios) lineas.push('Ese día la plantilla tenía cambios sin commit: quién cambió cada archivo puede no ser exacto.');
  lineas.push('');
  if (!nucleo.length) lineas.push('El núcleo es igual al de la plantilla.');
  else {
    lineas.push(`En el núcleo, ${nucleo.length === 1 ? 'un archivo distinto' : `${nucleo.length} archivos distintos`}:`);
    const ancho = Math.max(...nucleo.map((x) => x.ruta.length));
    for (const x of nucleo) lineas.push(`  ${x.ruta.padEnd(ancho)}  ${x.como}`);
  }
  if (diseno.length) {
    lineas.push('', `En el diseño (es normal que cada tienda lo cambie), ${diseno.length === 1 ? 'un archivo distinto' : `${diseno.length} archivos distintos`}:`);
    for (const ruta of diseno) lineas.push(`  ${ruta}`);
  }
  return lineas.join('\n');
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  // npm corre el comando en la carpeta de Ecommerce: la ruta se lee desde donde lo llamaste.
  if (process.env.INIT_CWD) process.chdir(process.env.INIT_CWD);
  const carpeta = process.argv[2];
  if (!carpeta) {
    console.error('Dime qué tienda comparar: npm run comparar -- ../<slug>');
    process.exitCode = 1;
  } else {
    try {
      const r = await comparar(carpeta);
      console.log(enPalabras(r));
      process.exitCode = r.nucleo.length ? 1 : 0;
    } catch (e) {
      console.error(e.message);
      process.exitCode = 1;
    }
  }
}
