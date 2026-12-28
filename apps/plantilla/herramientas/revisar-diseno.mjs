// @ts-check
// npm run revisar-diseno: lee la tienda construida (dist) y dice, página por página, qué le falta (R17 de
// specs/003-plantilla): las piezas que lee el servidor, un solo título principal, la descripción, el texto de las fotos,
// los datos para Google, que cada producto diga si sus fotos están a escala, que ningún precio esté escrito a mano y que
// no se nombre a otra tienda.
// También corre al terminar cada construcción (herramientas/construir.mjs): si falta algo, la construcción se detiene.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

/** Las páginas que trae el núcleo: el diseño no las arma, y pueden nombrar precios que no son de productos (envíos). */
const DEL_NUCLEO = /^\/(politicas|pedido|reclamos)\/|^\/404\.html$/;
/** Su título lo pone la isla, según el carrito o el pedido: el HTML publicado no lo trae. */
const TITULO_EN_LA_ISLA = ['/pedido/', '/pedido/estado/'];

/** @param {number} n "$18.000", como lo escribe la tienda. */
const precioEscrito = (n) => `$${n.toLocaleString('es-CO')}`;

/** @param {string} html @returns {any[]} los datos para Google de la página, ya leídos */
function datosDe(html) {
  return [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].flatMap(([, json]) => {
    try {
      const d = JSON.parse(json);
      return Array.isArray(d) ? d : (d['@graph'] ?? [d]);
    } catch {
      return [];
    }
  });
}

/** @param {string} html el texto que escribió el diseño: sin lo que el servidor cambia ni lo que arma el navegador */
const deLaPagina = (html) =>
  html
    .replace(/<script\b[\s\S]*?<\/script>/g, ' ')
    .replace(/<style\b[\s\S]*?<\/style>/g, ' ')
    .replace(/<astro-island\b[\s\S]*?<\/astro-island>/g, ' ')
    .replace(/<(\w+)\b[^>]*\bdata-(?:desde|lista-precios)="[^"]*"[^>]*>[\s\S]*?<\/\1>/g, ' ');

/**
 * Revisa las páginas. Devuelve solo las que tienen algo: lo que `falta` frena la construcción; los `avisos`, no.
 * @param {{ ruta: string; html: string }[]} paginas
 * @param {{ precios: number[]; otraTienda: string[] }} datos los precios de hoy y las palabras de otra tienda
 * @returns {{ ruta: string; falta: string[]; avisos: string[] }[]}
 */
export function revisarPaginas(paginas, { precios, otraTienda }) {
  const resultado = [];
  for (const { ruta, html } of paginas) {
    if (ruta.startsWith('/admin/')) continue; // el panel no es del diseño
    /** @type {string[]} */
    const falta = [];
    /** @type {string[]} */
    const avisos = [];

    if (!html.match(/<title>([\s\S]*?)<\/title>/)?.[1].trim()) falta.push('Falta el título de la página: lo pone la base (src/layouts/Base.astro)');
    const descripcion = html.match(/<meta name="description" content="([^"]*)"/)?.[1].trim();
    if (!descripcion) falta.push('Falta la descripción para Google: va en la base de la página');
    else if (descripcion.length > 160) avisos.push(`La descripción tiene ${descripcion.length} letras y Google muestra unas 155`);
    if (!html.includes('<link rel="canonical"')) falta.push('Falta la dirección canónica: la pone la base de la página');
    if (!html.includes('<meta property="og:image"')) falta.push('Falta la imagen para compartir: la pone la base de la página');

    const titulos = (html.match(/<h1\b/g) ?? []).length;
    if (!TITULO_EN_LA_ISLA.includes(ruta) && titulos !== 1)
      falta.push(titulos ? `Tiene ${titulos} títulos principales (<h1>), y va uno solo` : 'Falta el título principal (<h1>)');
    const sinTexto = (html.match(/<img\b[^>]*>/g) ?? []).filter((img) => !/\salt(?=[\s=/>])/.test(img)).length;
    if (sinTexto) falta.push(`Falta el texto de ${sinTexto === 1 ? 'una foto' : `${sinTexto} fotos`} (alt). Si es de adorno, alt=""`);
    const datos = datosDe(html);
    if (datos.length < (html.match(/application\/ld\+json/g) ?? []).length) falta.push('Un dato para Google está mal escrito y no se puede leer');

    if (!/\sdata-carrito[\s>=]/.test(html) || !html.includes('data-carrito-cuenta'))
      falta.push('Falta la pieza BotonCarrito: sin ella el carrito queda escondido');
    if (!html.includes('NIT ') || !html.includes('https://www.sic.gov.co/') || !html.includes('href="/reclamos/"'))
      falta.push('Falta la pieza QuienVende: la ley pide el vendedor, las políticas, las PQR y la SIC en cada página');

    const producto = ruta.match(/^\/producto\/([a-z0-9-]+)\/$/)?.[1];
    if (producto) {
      if (!html.includes(`data-galeria="${producto}"`)) falta.push('Falta la pieza Galeria: sin ella no salen las fotos que sube el equipo');
      if (!html.includes(`data-lista-precios="${producto}"`)) falta.push('Falta la pieza ListaPrecios: sin ella la página se queda con el precio viejo');
      if (!html.includes(`data-producto="${producto}"`)) falta.push('Falta la pieza ElegirPresentacion: sin ella no se puede comprar');
      if (!datos.some((d) => d['@type'] === 'Product' && d.sku === producto))
        falta.push('Falta la pieza DatosParaGoogle con el producto: Google vería el precio viejo');
      // Ley 1480, art. 50 lit. b (Ley 2439 de 2024): si hay imágenes del producto, se dice en qué escala están.
      if (!/a escala/i.test(html))
        falta.push('Falta decir si las fotos están a escala (Ley 1480, art. 50 lit. b). Por ejemplo, en la ficha: «Fotos: de referencia, no están a escala»');
    }
    if (ruta === '/' && !datos.length) falta.push('Falta la pieza DatosParaGoogle con `inicio`: los datos de la tienda');
    if (
      /^\/politicas\/(?!versiones\/)/.test(ruta) &&
      !(html.includes('data-documento=') && html.includes('data-version=') && html.includes('<!--fin-documento-->'))
    )
      falta.push('Falta la marca de la política: va con su base (src/layouts/Texto.astro), o no queda prueba de lo que aceptó el cliente');

    if (!DEL_NUCLEO.test(ruta)) {
      const texto = deLaPagina(html);
      const escritos = [...new Set(precios)].filter((n) => new RegExp(`\\$\\s?${n.toLocaleString('es-CO').replace(/\./g, '\\.')}(?![\\d.])`).test(texto));
      const lista = escritos.map(precioEscrito);
      if (lista.length === 1) falta.push(`El precio ${lista[0]} está escrito a mano y no cambia con el panel: usa la pieza Precio o ListaPrecios`);
      if (lista.length > 1)
        falta.push(
          `Los precios ${lista.slice(0, -1).join(', ')} y ${lista.at(-1)} están escritos a mano y no cambian con el panel: usa la pieza Precio o ListaPrecios`,
        );
    }
    const minusculas = html.toLowerCase();
    const nombradas = otraTienda.filter((p) => minusculas.includes(p.toLowerCase()));
    if (nombradas.length) falta.push(`Nombra a otra tienda: «${nombradas.join('», «')}»`);

    if (falta.length || avisos.length) resultado.push({ ruta, falta, avisos });
  }
  return resultado;
}

/**
 * Las palabras que delatan a la tienda de muestra en las páginas de una tienda de verdad.
 * @param {{ nombre: string; slug: string; vendedor: { nombre: string; correo: string } }} muestra
 */
export const palabrasDe = (muestra) => [muestra.nombre, muestra.slug, muestra.vendedor.nombre, muestra.vendedor.correo.split('@')[1] ?? ''].filter(Boolean);

/** @param {string} carpeta @returns {string[]} */
const archivos = (carpeta) =>
  readdirSync(carpeta, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? archivos(join(carpeta, e.name)) : e.name.endsWith('.html') ? [join(carpeta, e.name)] : [],
  );

/**
 * Revisa lo construido en `dist`, con los precios de su catálogo.
 * @param {string} dist
 * @param {string[]} otraTienda
 */
export function revisarDist(dist, otraTienda) {
  const catalogo = /** @type {{ presentaciones: { precio: number }[] }[]} */ (JSON.parse(readFileSync(join(dist, 'catalogo.json'), 'utf8')));
  const paginas = archivos(dist)
    .sort()
    .map((archivo) => ({
      ruta:
        '/' +
        relative(dist, archivo)
          .split(sep)
          .join('/')
          .replace(/index\.html$/, ''),
      html: readFileSync(archivo, 'utf8'),
    }));
  return revisarPaginas(paginas, { precios: catalogo.flatMap((p) => p.presentaciones.map((x) => x.precio)), otraTienda });
}

/** @param {ReturnType<typeof revisarPaginas>} r @param {'falta' | 'avisos'} que */
export const dicho = (r, que) =>
  r
    .filter((p) => p[que].length)
    .map((p) => `  ${p.ruta}\n${p[que].map((f) => `    • ${f}.`).join('\n')}`)
    .join('\n');

// npm run revisar-diseno
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const raiz = fileURLToPath(new URL('../', import.meta.url));
  const dist = join(raiz, 'dist');
  if (!existsSync(join(dist, 'catalogo.json'))) {
    console.error('No hay tienda construida. Corre primero `npm run build`.');
    process.exit(1);
  }
  const { leerNegocio } = await import('./leer-ficha.mjs');
  const tienda = await leerNegocio('./src/negocio');
  const muestra = await leerNegocio('./pruebas/ficha/negocio');
  const r = revisarDist(dist, tienda.slug === muestra.slug ? [] : palabrasDe(muestra));
  const falta = dicho(r, 'falta');
  const avisos = dicho(r, 'avisos');
  if (avisos) console.warn(`Para mirar:\n${avisos}\n`);
  if (falta) {
    console.error(`Al diseño le falta:\n${falta}\n\nLas piezas están en src/components/piezas.`);
    process.exit(1);
  }
  console.log('El diseño tiene todo lo que lee el servidor.');
}
