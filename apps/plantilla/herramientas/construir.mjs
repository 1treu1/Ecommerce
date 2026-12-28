// @ts-check
// Lo que se hace al terminar de construir (astro.config.mjs lo agrega a la construcción):
// 1. El mapa del sitio para Google (sitemap-index.xml), solo si la tienda está abierta (negocio.estado), con las páginas
//    que no dicen noindex. Así un producto que no está listo nunca llega al mapa.
// 2. Las versiones de las políticas (src/data/versiones.json). Si el texto de una cambió y su fecha no, la construcción
//    se detiene: la fecha la pone `npm run fechar`, que construye con FECHAR=1 para escribirla.
// 3. La revisión del diseño (herramientas/revisar-diseno.mjs): si a una página le falta una pieza, se detiene.
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { leerDocumento, sinLaVersion } from '../src/modulos/legal/documento.ts';
import { dicho, revisarDist } from './revisar-diseno.mjs';

const VERSIONES = fileURLToPath(new URL('../src/data/versiones.json', import.meta.url));
/** Lo que nunca va en el mapa, aunque se le olvide el noindex. */
const FUERA = ['/admin/', '/pedido/', '/reclamos/estado/', '/politicas/versiones/', '/404.html'];

/** @param {string} carpeta @returns {string[]} */
const paginas = (carpeta) =>
  readdirSync(carpeta, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? paginas(join(carpeta, e.name)) : e.name.endsWith('.html') ? [join(carpeta, e.name)] : [],
  );

/** dist/producto/canasto/index.html → /producto/canasto/ */
const rutaDe = (/** @type {string} */ dist, /** @type {string} */ archivo) =>
  '/' +
  relative(dist, archivo)
    .split(sep)
    .join('/')
    .replace(/index\.html$/, '');

/** El día de hoy en Colombia: 2026-12-16. */
const hoy = () => new Date(Date.now() - 5 * 3600 * 1000).toISOString().slice(0, 10);

/** @param {string} dist @param {string} sitio */
function mapaDelSitio(dist, sitio) {
  const urls = paginas(dist)
    .map((archivo) => ({ ruta: rutaDe(dist, archivo), html: readFileSync(archivo, 'utf8') }))
    .filter(({ ruta, html }) => !FUERA.some((f) => ruta.startsWith(f)) && !/<meta name="robots" content="[^"]*noindex/.test(html))
    .map(({ ruta }) => `<url><loc>${new URL(ruta, sitio).href}</loc></url>`)
    .sort();
  const xml = '<?xml version="1.0" encoding="UTF-8"?>\n';
  writeFileSync(join(dist, 'sitemap-0.xml'), `${xml}<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.join('')}</urlset>\n`);
  writeFileSync(
    join(dist, 'sitemap-index.xml'),
    `${xml}<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><sitemap><loc>${new URL('/sitemap-0.xml', sitio).href}</loc></sitemap></sitemapindex>\n`,
  );
  return urls.length;
}

/** @param {string} dist @returns {Record<string, string>} documento → huella del texto, sin la línea de la versión */
function huellas(dist) {
  /** @type {Record<string, string>} */
  const lista = {};
  for (const archivo of paginas(join(dist, 'politicas'))) {
    const html = readFileSync(archivo, 'utf8');
    const nombre = html.match(/data-documento="([^"]+)"/)?.[1];
    const documento = leerDocumento(html);
    if (nombre && documento) lista[nombre] = createHash('sha256').update(sinLaVersion(documento.texto)).digest('hex');
  }
  return lista;
}

/** @param {string} dist @param {boolean} fechar */
function revisarVersiones(dist, fechar) {
  /** @type {Record<string, { fecha: string; huella: string }>} */
  const guardadas = JSON.parse(readFileSync(VERSIONES, 'utf8'));
  const cambiaron = Object.entries(huellas(dist)).filter(([nombre, huella]) => guardadas[nombre]?.huella !== huella);
  if (!cambiaron.length) return [];
  if (!fechar) {
    const nuevas = cambiaron.filter(([n]) => !guardadas[n]).map(([n]) => n);
    const cambiadas = cambiaron.filter(([n]) => guardadas[n]).map(([n]) => n);
    const que = [
      nuevas.length ? `No tienen fecha todavía: ${nuevas.join(', ')}.` : '',
      cambiadas.length ? `Cambió el texto de ${cambiadas.join(', ')}, y su fecha no.` : '',
    ];
    throw new Error(`${que.filter(Boolean).join(' ')} Corre \`npm run fechar\` para ponerles la fecha de hoy.`);
  }
  for (const [nombre, huella] of cambiaron) guardadas[nombre] = { fecha: hoy(), huella };
  writeFileSync(VERSIONES, JSON.stringify(guardadas, null, 2) + '\n');
  return cambiaron.map(([n]) => n);
}

/**
 * @param {{ sitio: string; abierta: boolean; otraTienda: string[] }} o `otraTienda`: las palabras que no deben salir
 * @returns {import('astro').AstroIntegration}
 */
export const alTerminar = ({ sitio, abierta, otraTienda }) => ({
  name: 'tienda',
  hooks: {
    'astro:build:done': ({ dir, logger }) => {
      const dist = fileURLToPath(dir);
      const fechadas = revisarVersiones(dist, process.env.FECHAR === '1');
      if (fechadas.length) logger.warn(`Nueva fecha (${hoy()}) para: ${fechadas.join(', ')}. Construye otra vez para que la muestre.`);
      const diseno = revisarDist(dist, otraTienda);
      const avisos = dicho(diseno, 'avisos');
      if (avisos) logger.warn(`Del diseño, para mirar:\n${avisos}`);
      const falta = dicho(diseno, 'falta');
      if (falta) throw new Error(`Al diseño le falta:\n${falta}\nLas piezas están en src/components/piezas (npm run revisar-diseno).`);
      if (abierta) logger.info(`Mapa del sitio: ${mapaDelSitio(dist, sitio)} páginas.`);
      else logger.info('Sin mapa del sitio: la tienda no está abierta a Google (negocio.estado).');
    },
  },
});
