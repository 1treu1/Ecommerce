// El revisor del diseño (npm run revisar-diseno, R17): con una página completa no dice nada, y si se le quita una
// pieza, dice cuál. Corre también al terminar cada construcción, y la detiene.
import { describe, expect, test } from 'vitest';
import { dicho, palabrasDe, revisarPaginas } from '../herramientas/revisar-diseno.mjs';
import { negocio as muestra } from './ficha/negocio';

const cabeza = `<title>Helado · Tienda</title><meta name="description" content="Helado de vainilla."><link rel="canonical" href="https://t.co/">
<meta property="og:image" content="https://t.co/compartir.png">`;
const pie = `<a href="/pedido/" data-carrito><span>Carrito<span data-carrito-cuenta></span></span></a>
<footer><a href="/reclamos/">PQR</a><a href="https://www.sic.gov.co/">SIC</a><li>Comercial S. A. S., NIT 900373913-4</li></footer>`;
const producto = {
  ruta: '/producto/helado/',
  html: `<html><head>${cabeza}<script type="application/ld+json">{"@type":"Product","sku":"helado","offers":[{"price":18000}]}</script></head><body>
<h1>Helado</h1><div class="galeria" data-galeria="helado"><img src="/a.webp" alt="Un tarro de helado"></div>
<astro-island><div data-producto="helado">500 g, $18.000</div></astro-island><dd data-lista-precios="helado">500 g: $18.000</dd>
<dt>Fotos</dt><dd>De referencia, no están a escala.</dd>
<p data-desde="canasto">Desde $45.000</p><img src="/b.svg" alt>${pie}</body></html>`,
};
const inicio = {
  ruta: '/',
  html: `<html><head>${cabeza}<script type="application/ld+json">{"@type":"Store"}</script></head><body><h1>Tienda</h1>${pie}</body></html>`,
};
const politica = {
  ruta: '/politicas/envios/',
  html: `<html><head>${cabeza}</head><body><h1>Envíos</h1><div data-documento="envios" data-version="1 de enero de 2026">Desde $18.000 a Bogotá
<!--fin-documento--></div>${pie}</body></html>`,
};
const BIEN = [producto, inicio, politica];
const precios = [18000, 32000, 45000];

/** Lo que le falta a una página cambiada, en una sola lista. */
const faltaCon = (pagina: { ruta: string; html: string }, de: string, a: string, otraTienda: string[] = []) =>
  revisarPaginas([{ ...pagina, html: pagina.html.replace(de, a) }], { precios, otraTienda }).flatMap((p) => p.falta);

describe('el revisor del diseño', () => {
  test('con todas las piezas no dice nada', () => {
    expect(revisarPaginas(BIEN, { precios, otraTienda: [] })).toEqual([]);
  });

  test('dice qué pieza le falta a la página de un producto', () => {
    expect(faltaCon(producto, 'data-galeria="helado"', '')).toEqual(['Falta la pieza Galeria: sin ella no salen las fotos que sube el equipo']);
    expect(faltaCon(producto, 'data-lista-precios="helado"', '')[0]).toMatch(/^Falta la pieza ListaPrecios/);
    expect(faltaCon(producto, 'data-producto="helado"', '')[0]).toMatch(/^Falta la pieza ElegirPresentacion/);
    expect(faltaCon(producto, '"sku":"helado"', '"sku":"otro"')[0]).toMatch(/^Falta la pieza DatosParaGoogle con el producto/);
    expect(faltaCon(producto, 'data-carrito>', '>')[0]).toMatch(/^Falta la pieza BotonCarrito/);
    expect(faltaCon(producto, 'NIT ', '')[0]).toMatch(/^Falta la pieza QuienVende/);
    expect(faltaCon(inicio, '<script type="application/ld+json">{"@type":"Store"}</script>', '')).toEqual([
      'Falta la pieza DatosParaGoogle con `inicio`: los datos de la tienda',
    ]);
  });

  test('la página de un producto dice si sus fotos están a escala, como pide la ley', () => {
    expect(faltaCon(producto, 'no están a escala', 'son lindas')).toEqual([
      'Falta decir si las fotos están a escala (Ley 1480, art. 50 lit. b). Por ejemplo, en la ficha: «Fotos: de referencia, no están a escala»',
    ]);
  });

  test('un solo título principal, con descripción, y cada foto con su texto (alt="" si es de adorno)', () => {
    expect(faltaCon(inicio, '<h1>Tienda</h1>', '<h1>Tienda</h1><h1>Otra</h1>')).toEqual(['Tiene 2 títulos principales (<h1>), y va uno solo']);
    expect(faltaCon(inicio, '<h1>Tienda</h1>', '')).toEqual(['Falta el título principal (<h1>)']);
    expect(faltaCon(producto, ' alt="Un tarro de helado"', '')).toEqual(['Falta el texto de una foto (alt). Si es de adorno, alt=""']);
    expect(faltaCon(inicio, 'content="Helado de vainilla."', 'content=""')).toEqual(['Falta la descripción para Google: va en la base de la página']);
    const larga = revisarPaginas([{ ...inicio, html: inicio.html.replace('Helado de vainilla.', 'a'.repeat(170)) }], { precios, otraTienda: [] });
    expect(larga).toEqual([{ ruta: '/', falta: [], avisos: ['La descripción tiene 170 letras y Google muestra unas 155'] }]);
  });

  test('el pedido trae su título en la isla, y el panel no se revisa', () => {
    const pedido = { ruta: '/pedido/', html: inicio.html.replace('<h1>Tienda</h1>', '') };
    expect(revisarPaginas([pedido, { ruta: '/admin/', html: '<html></html>' }], { precios, otraTienda: [] })).toEqual([]);
  });

  test('un precio escrito a mano, fuera de su pieza, no cambiaría con el panel', () => {
    expect(faltaCon(inicio, '<h1>Tienda</h1>', '<h1>Tienda</h1><p>Helado a solo $32.000</p>')).toEqual([
      'El precio $32.000 está escrito a mano y no cambia con el panel: usa la pieza Precio o ListaPrecios',
    ]);
    expect(faltaCon(inicio, '<h1>Tienda</h1>', '<h1>Tienda</h1><p>$18.000, $32.000 o $45.000</p>')).toEqual([
      'Los precios $18.000, $32.000 y $45.000 están escritos a mano y no cambian con el panel: usa la pieza Precio o ListaPrecios',
    ]);
    // Otros valores, y las políticas del núcleo (las tarifas de envío), no cuentan.
    expect(faltaCon(inicio, '<h1>Tienda</h1>', '<h1>Tienda</h1><p>Envío gratis desde $100.000</p>')).toEqual([]);
    expect(revisarPaginas([politica], { precios, otraTienda: [] })).toEqual([]);
  });

  test('una política sin su marca no deja prueba de lo que aceptó el cliente', () => {
    expect(faltaCon(politica, '<!--fin-documento-->', '')[0]).toMatch(/^Falta la marca de la política/);
  });

  test('una tienda de verdad no nombra a la de muestra', () => {
    const palabras = palabrasDe(muestra);
    expect(palabras).toEqual(['Tienda de muestra', 'tienda-de-muestra', 'Comercial de Muestra S. A. S.', 'tienda.example']);
    expect(faltaCon(inicio, '<h1>Tienda</h1>', '<h1>Tienda</h1><p>Hecho con la tienda de muestra</p>', palabras)).toEqual([
      'Nombra a otra tienda: «Tienda de muestra»',
    ]);
  });

  test('lo dice en una lista por página', () => {
    const r = revisarPaginas([{ ...inicio, html: inicio.html.replace('<h1>Tienda</h1>', '') }], { precios, otraTienda: [] });
    expect(dicho(r, 'falta')).toBe('  /\n    • Falta el título principal (<h1>).');
  });
});
