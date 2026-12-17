import { expect, test } from 'vitest';
import { etiquetas } from './catalogo';

const articulo = {
  id: 'cajas-6', grupo: 'cajas', titulo: 'Cajas "altas" & anchas', descripcion: 'Se apilan', enlace: 'https://x.co/p/',
  imagen: 'https://x.co/i.jpg', precio: 129900, disponible: true, marca: 'Cuarto Útil',
};

test('trae los campos que piden Meta y Google', () => {
  const xml = etiquetas(articulo);
  for (const c of ['id', 'title', 'description', 'link', 'image_link', 'price', 'availability', 'condition', 'brand']) {
    expect(xml).toContain(`<g:${c}>`);
  }
  expect(xml).toContain('<g:price>129900 COP</g:price>');
  expect(xml).toContain('<g:availability>in_stock</g:availability>');
});

test('los símbolos no rompen el archivo', () => {
  expect(etiquetas(articulo)).toContain('Cajas &quot;altas&quot; &amp; anchas');
});

test('lo agotado se marca agotado', () => {
  expect(etiquetas({ ...articulo, disponible: false })).toContain('out_of_stock');
});
