// Un permiso (INVIMA, ICA…) que vence después de publicar: ese mismo día el producto sale de Google, sin volver a
// publicar. Su página va con noindex y el catálogo para Google y Meta, sin él. Se puede seguir pidiendo, como
// cualquier producto sin su permiso (decisión 12 de specs/003-plantilla).
import { describe, expect, test } from 'vitest';
import { ARCHIVOS, CATALOGO } from './archivos';
import { abrirTienda, pedidoDe } from './tienda';

const DIA = 86400_000;

// El catálogo como lo arma la tienda (src/pages/catalogo.xml.ts): un artículo por presentación, agrupados por producto.
const xml = `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel>${CATALOGO.flatMap((p) =>
  p.presentaciones.map(
    (x) => `<item><g:id>${p.slug}-${x.contenido}</g:id><g:item_group_id>${p.slug}</g:item_group_id><g:price>${x.precio} COP</g:price></item>`,
  ),
).join('')}</channel></rss>`;

// El permiso de muestra pasa a cubrir la fruta y vale hasta hoy: las pruebas empiezan el 16 de diciembre de 2026.
const t = await abrirTienda("expediente.permisos[0].cubre = { fruta: 'todo' }; expediente.permisos[0].vence = '2026-12-16';", {
  archivos: { ...ARCHIVOS, '/catalogo.xml': ['application/xml', xml] },
});
const grupos = (texto: string) => [...texto.matchAll(/<g:item_group_id>([^<]+)<\/g:item_group_id>/g)].map((m) => m[1]);
const yaLaTengo = { cabeceras: { 'if-none-match': '"de-dist"' } };

describe('mientras el permiso vale', () => {
  test('el producto sale en Google como siempre, hasta el día que vence', async () => {
    const pagina = await t.pedir('/producto/fruta/');
    expect(pagina.estado).toBe(200);
    expect(pagina.cabeceras).not.toHaveProperty('x-robots-tag');
    expect(grupos((await t.pedir('/catalogo.xml')).texto)).toEqual(['fruta', 'fruta', 'licor', 'dulce']);
  });

  test('quien ya tiene la página la sigue pidiendo con «ya la tengo»', async () => {
    expect((await t.pedir('/producto/fruta/', yaLaTengo)).estado).toBe(304);
  });
});

describe('al otro día del vencimiento, sin volver a publicar', () => {
  test('su página sale con noindex, entera y sin etiqueta para guardarla', async () => {
    t.pasar(DIA);
    const pagina = await t.pedir('/producto/fruta/');
    expect(pagina.estado).toBe(200);
    expect(pagina.cabeceras['x-robots-tag']).toBe('noindex');
    expect(pagina.cabeceras).not.toHaveProperty('etag');
    expect(pagina.texto).toBe(ARCHIVOS['/producto/fruta/'][1]);
  });

  test('a quien tenía la copia de antes no le responde «sigue igual»: le manda la página con noindex', async () => {
    const pagina = await t.pedir('/producto/fruta/', yaLaTengo);
    expect(pagina.estado).toBe(200);
    expect(pagina.cabeceras['x-robots-tag']).toBe('noindex');
    const catalogo = await t.pedir('/catalogo.xml', yaLaTengo);
    expect(catalogo.estado).toBe(200);
    expect(grupos(catalogo.texto)).toEqual(['licor', 'dulce']);
  });

  test('el catálogo para Google y Meta sale sin él; los demás productos siguen igual', async () => {
    const catalogo = await t.pedir('/catalogo.xml');
    expect(grupos(catalogo.texto)).toEqual(['licor', 'dulce']);
    expect(catalogo.cabeceras).not.toHaveProperty('etag');
    const otro = await t.pedir('/producto/dulce/');
    expect(otro.cabeceras).not.toHaveProperty('x-robots-tag');
    expect((await t.pedir('/producto/dulce/', yaLaTengo)).estado).toBe(304);
  });

  test('se puede seguir pidiendo, como cualquier producto sin su permiso', async () => {
    expect((await t.pedir('/catalogo.json')).cuerpo.map((p: { slug: string }) => p.slug)).toContain('fruta');
    const p = pedidoDe();
    const r = await t.pedir('/api/pedidos', { cuerpo: p });
    expect(r.estado).toBe(200);
    expect(r.cuerpo).toEqual({ ok: true, numero: p.numero });
  });
});

test('una tienda sin permisos vencidos entrega sus archivos tal cual, con «ya lo tengo» y todo', async () => {
  const alDia = await abrirTienda('', { archivos: { ...ARCHIVOS, '/catalogo.xml': ['application/xml', xml] } });
  const catalogo = await alDia.pedir('/catalogo.xml');
  expect(catalogo.texto).toBe(xml);
  expect(catalogo.cabeceras.etag).toBe('"de-dist"');
  expect((await alDia.pedir('/catalogo.xml', yaLaTengo)).estado).toBe(304);
});
