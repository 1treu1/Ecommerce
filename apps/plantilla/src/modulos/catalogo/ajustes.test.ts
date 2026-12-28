import { describe, expect, it } from 'vitest';
import type { ProductoCatalogo } from '../carrito';
import { ajustarCatalogo, ajustarLd, ajustarLlms, ajustarXml, aplicar, describirCambio, idDelArticulo, limpiarAjuste, listaPrecios, textoDesde } from './ajustes';

const helado: ProductoCatalogo = {
  slug: 'helado',
  nombre: 'Helado artesanal',
  foto: '/bolsa.svg',
  fondo: '#000',
  disponible: true,
  conservacion: 'congelado',
  soloMayores: false,
  presentaciones: [
    { etiqueta: '250 g', contenido: 250, unidad: 'g', precio: 4000, pesoGramos: 260 },
    { etiqueta: '500 g', contenido: 500, unidad: 'g', precio: 7000, pesoGramos: 515 },
    { etiqueta: '1 kg', contenido: 1000, unidad: 'g', precio: 13500, pesoGramos: 1025 },
  ],
};
const licor: ProductoCatalogo = {
  ...helado,
  slug: 'licor',
  nombre: 'Licor artesanal',
  conservacion: 'alcohol',
  soloMayores: true,
  presentaciones: [{ etiqueta: '750 ml', contenido: 750, unidad: 'ml', precio: 45000, pesoGramos: 1300 }],
};

describe('aplicar lo del panel', () => {
  it('sin cambios deja el producto igual', () => {
    expect(aplicar(helado, null)).toBe(helado);
  });
  it('cambia precios y saca las presentaciones agotadas', () => {
    const hoy = aplicar(helado, { precios: { '1 kg': 14000 }, agotadas: ['500 g'] });
    expect(hoy.presentaciones.map((x) => [x.etiqueta, x.precio])).toEqual([
      ['250 g', 4000],
      ['1 kg', 14000],
    ]);
    expect(hoy.disponible).toBe(true);
  });
  it('si se agotan todas, el producto queda agotado y conserva la lista', () => {
    const hoy = aplicar(licor, { agotadas: ['750 ml'] });
    expect(hoy.disponible).toBe(false);
    expect(hoy.presentaciones).toHaveLength(1);
  });
  it('escribe el desde y la lista igual que la tienda', () => {
    expect(textoDesde(helado)).toBe('Desde $4.000');
    expect(textoDesde(licor)).toBe('$45.000');
    expect(textoDesde(aplicar(helado, { disponible: false }))).toBe('Agotado por ahora');
    expect(listaPrecios(aplicar(helado, { precios: { '250 g': 4500 } }))).toBe('250 g: $4.500 · 500 g: $7.000 · 1 kg: $13.500');
  });
});

describe('lo que manda el panel', () => {
  it('guarda solo lo que cambia frente a los archivos', () => {
    expect(limpiarAjuste(helado, { disponible: true, precios: { '250 g': 4000, '1 kg': 14000 }, agotadas: [] })).toEqual({
      ajuste: { precios: { '1 kg': 14000 } },
    });
    expect(limpiarAjuste(helado, { disponible: true, precios: { '250 g': 4000 }, agotadas: [] })).toEqual({ ajuste: null });
    expect(limpiarAjuste(helado, { agotadas: ['1 kg', '250 g'] })).toEqual({ ajuste: { agotadas: ['250 g', '1 kg'] } });
  });
  it('rechaza precios raros y presentaciones que no existen', () => {
    expect(limpiarAjuste(helado, { precios: { '1 kg': 13500.5 } })).toHaveProperty('error');
    expect(limpiarAjuste(helado, { precios: { '1 kg': 500 } })).toHaveProperty('error');
    expect(limpiarAjuste(helado, { precios: { '2 kg': 20000 } })).toHaveProperty('error');
    expect(limpiarAjuste(helado, { agotadas: ['3 kg'] })).toHaveProperty('error');
    expect(limpiarAjuste(helado, { disponible: 'no' })).toHaveProperty('error');
    expect(limpiarAjuste(helado, null)).toHaveProperty('error');
  });
  it('cuenta en palabras qué cambió', () => {
    expect(describirCambio(helado, null, { precios: { '1 kg': 14000 }, agotadas: ['500 g'] })).toEqual(['500 g agotada', '1 kg: $13.500 → $14.000']);
    expect(describirCambio(helado, { disponible: false }, null)).toEqual(['Disponible otra vez']);
    expect(describirCambio(helado, null, null)).toEqual([]);
  });
});

describe('lo que entrega el Worker', () => {
  const ajustes = { helado: { precios: { '1 kg': 14000 }, agotadas: ['500 g'] } };

  it('el catálogo del pedido lleva los precios de hoy', () => {
    const [p, v] = ajustarCatalogo([helado, licor], ajustes);
    expect(p.presentaciones.find((x) => x.etiqueta === '1 kg')?.precio).toBe(14000);
    expect(v).toBe(licor);
  });
  it('los datos para Google cambian precio y disponibilidad', () => {
    const ld = JSON.stringify({
      sku: 'helado',
      offers: helado.presentaciones.map((x) => ({ name: x.etiqueta, price: x.precio, availability: 'https://schema.org/InStock' })),
    });
    const nuevo = JSON.parse(ajustarLd(ld, [helado, licor], ajustes));
    expect(nuevo.offers.map((o: { price: number; availability: string }) => [o.price, o.availability.split('/').pop()])).toEqual([
      [4000, 'InStock'],
      [7000, 'OutOfStock'],
      [14000, 'InStock'],
    ]);
  });
  it('el catálogo de Meta y Google cambia solo el artículo que toca', () => {
    const item = (id: string, precio: number) =>
      `<item><title>x</title><g:id>${id}</g:id><g:price>${precio} COP</g:price><g:availability>in_stock</g:availability></item>`;
    const xml = `<rss>${item('helado-500', 7000)}${item('helado-1000', 13500)}${item('licor-750', 45000)}</rss>`;
    const nuevo = ajustarXml(xml, [helado, licor], ajustes);
    expect(nuevo).toContain('<g:id>helado-500</g:id><g:price>7000 COP</g:price><g:availability>out_of_stock</g:availability>');
    expect(nuevo).toContain('<g:id>helado-1000</g:id><g:price>14000 COP</g:price><g:availability>in_stock</g:availability>');
    expect(nuevo).toContain('<g:id>licor-750</g:id><g:price>45000 COP</g:price>');
  });
  it('el resumen para asistentes cambia el renglón del producto', () => {
    const texto = [
      '- [Helado](https://tienda.example/producto/helado/): Para jugos. 250 g $4.000, 500 g $7.000, 1 kg $13.500. Viaja congelada.',
      '- [Licor](https://tienda.example/producto/licor/): Licor. 750 ml $45.000.',
    ].join('\n');
    expect(ajustarLlms(texto, [helado, licor], ajustes).split('\n')[0]).toBe(
      '- [Helado](https://tienda.example/producto/helado/): Para jugos. 250 g $4.000, 1 kg $14.000. Viaja congelada.',
    );
    expect(ajustarLlms(texto, [helado, licor], { licor: { disponible: false } }).split('\n')[1]).toBe(
      '- [Licor](https://tienda.example/producto/licor/): Licor. 750 ml $45.000. Agotado.',
    );
  });
});

describe('el id de cada artículo en el catálogo de Meta y Google', () => {
  it('por peso o volumen, el contenido: así quedan los que ya estaban', () => {
    expect(idDelArticulo('helado', { etiqueta: '500 g', contenido: 500, unidad: 'g' })).toBe('helado-500');
    expect(idDelArticulo('helado', { etiqueta: '1 kg', contenido: 1000, unidad: 'g' })).toBe('helado-1000');
  });
  it('por unidades o con nombre, la etiqueta en minúsculas y sin tildes', () => {
    expect(idDelArticulo('canasto', { etiqueta: '3 unidades', contenido: 3, unidad: 'unidad' })).toBe('canasto-3-unidades');
    expect(idDelArticulo('delantal', { etiqueta: 'Talla M', contenido: 1, unidad: 'unidad' })).toBe('delantal-talla-m');
    expect(idDelArticulo('cerveza', { etiqueta: '6 botellas de 330 ml', contenido: 1980, unidad: 'ml' })).toBe('cerveza-6-botellas-de-330-ml');
  });
});
