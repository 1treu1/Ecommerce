import { describe, expect, it } from 'vitest';
import { ajustarLd } from '../catalogo';
import type { ProductoCatalogo } from '../carrito';
import { comoJson, idTienda, ldMigas, ldProducto, ldSitio, ldTienda, politicaDeCambios, sitio, tituloDe, type ProductoParaBuscadores } from './buscadores';
import { negocio } from '../../negocio';

// La tienda de muestra no tiene dominio todavía: sus direcciones son de mentira.
const SITIO = 'https://tienda-de-muestra.example';

const helado: ProductoParaBuscadores = {
  slug: 'helado',
  nombre: 'Helado artesanal de vainilla',
  descripcion: 'Helado de muestra.',
  fotos: [
    { url: `${SITIO}/_astro/helado.svg`, dibujo: true },
    { url: `${SITIO}/_astro/tarro.jpg`, dibujo: false },
  ],
  retracto: 'perecedero',
  disponible: true,
  presentaciones: [
    { etiqueta: '500 g', precio: 18000 },
    { etiqueta: '1 kg', precio: 32000 },
  ],
};
const canasto: ProductoParaBuscadores = {
  ...helado,
  slug: 'canasto',
  nombre: 'Canasto tejido a mano',
  retracto: true,
  presentaciones: [{ etiqueta: '1 unidad', precio: 45000 }],
};

describe('títulos', () => {
  it('cierran con la marca', () => {
    expect(tituloDe('Envíos')).toBe(`Envíos · ${negocio.buscadores.marca}`);
  });
  it('el del inicio no se corta en Google', () => {
    expect(negocio.buscadores.tituloInicio.length).toBeLessThanOrEqual(65);
    expect(negocio.descripcion.length).toBeLessThanOrEqual(155);
  });
});

describe('la dirección', () => {
  it('sin dominio es una de mentira con el nombre corto; con dominio, la suya', () => {
    expect(sitio()).toBe(SITIO);
    expect(sitio({ dominio: 'https://mitienda.co', slug: 'x' })).toBe('https://mitienda.co');
  });
});

describe('el producto', () => {
  it('a Google le muestra las fotos, no el dibujo', () => {
    expect(ldProducto(helado).image).toEqual([`${SITIO}/_astro/tarro.jpg`]);
  });
  it('si solo hay dibujo, va el dibujo', () => {
    expect(ldProducto({ ...helado, fotos: [helado.fotos[0]] }).image).toEqual([`${SITIO}/_astro/helado.svg`]);
  });
  it('una oferta por presentación, en pesos, nueva y con la tienda como vendedora', () => {
    const ld = ldProducto(helado);
    expect(ld.sku).toBe('helado');
    expect(ld.offers.map((o) => [o.name, o.price, o.priceCurrency])).toEqual([
      ['Helado artesanal de vainilla, 500 g', 18000, 'COP'],
      ['Helado artesanal de vainilla, 1 kg', 32000, 'COP'],
    ]);
    expect(ld.offers[0].itemCondition).toBe('https://schema.org/NewCondition');
    expect(ld.offers[0].url).toBe(`${SITIO}/producto/helado/`);
    expect(ld.offers[0].seller['@id']).toBe(idTienda());
  });
  it('la marca es la tienda, salvo que el producto diga otra; el código de barras, solo si lo hay', () => {
    expect(ldProducto(helado).brand).toEqual({ '@type': 'Brand', name: negocio.nombre });
    expect(JSON.parse(comoJson(ldProducto(helado)))).not.toHaveProperty('gtin');
    const ajeno = ldProducto({ ...helado, marca: 'Otra Marca', codigoDeBarras: '7701234567890' });
    expect(ajeno.brand.name).toBe('Otra Marca');
    expect(ajeno.gtin).toBe('7701234567890');
  });
  it('lo perecedero no tiene retracto', () => {
    expect(ldProducto(helado).offers[0].hasMerchantReturnPolicy).toEqual({
      '@type': 'MerchantReturnPolicy',
      applicableCountry: 'CO',
      returnPolicyCategory: 'https://schema.org/MerchantReturnNotPermitted',
    });
  });
  it('tampoco lo hecho a la medida ni lo de uso personal', () => {
    for (const r of ['a-la-medida', 'uso-personal'] as const) expect(politicaDeCambios(r).returnPolicyCategory).toBe('https://schema.org/MerchantReturnNotPermitted');
  });
  it('lo demás se devuelve en 5 días, por envío y pagando el regreso', () => {
    expect(ldProducto(canasto).offers[0].hasMerchantReturnPolicy).toMatchObject({
      returnPolicyCategory: 'https://schema.org/MerchantReturnFiniteReturnWindow',
      merchantReturnDays: 5,
      returnMethod: 'https://schema.org/ReturnByMail',
      returnFees: 'https://schema.org/ReturnFeesCustomerResponsibility',
    });
  });
  it('agotado se dice agotado', () => {
    expect(ldProducto({ ...helado, disponible: false }).offers[0].availability).toBe('https://schema.org/OutOfStock');
  });
  it('nada de calificaciones ni reseñas inventadas', () => {
    const texto = JSON.stringify([ldProducto(helado), ldTienda(), ldSitio()]);
    for (const campo of ['aggregateRating', 'review', 'award', 'ratingValue']) expect(texto).not.toContain(campo);
  });
  it('el Worker le sigue cambiando el precio y la disponibilidad sin perder lo demás', () => {
    const base: ProductoCatalogo = {
      slug: 'helado',
      nombre: helado.nombre,
      foto: '',
      fondo: '',
      disponible: true,
      conservacion: 'congelado',
      soloMayores: false,
      presentaciones: [
        { etiqueta: '500 g', contenido: 500, unidad: 'g', precio: 18000, pesoGramos: 600 },
        { etiqueta: '1 kg', contenido: 1000, unidad: 'g', precio: 32000, pesoGramos: 1150 },
      ],
    };
    const hoy = JSON.parse(ajustarLd(comoJson(ldProducto(helado)), [base], { helado: { precios: { '1 kg': 33000 }, agotadas: ['500 g'] } }));
    expect(hoy.offers.map((o: { price: number; availability: string }) => [o.price, o.availability.split('/').pop()])).toEqual([
      [18000, 'OutOfStock'],
      [33000, 'InStock'],
    ]);
    expect(hoy.offers[1].hasMerchantReturnPolicy.returnPolicyCategory).toBe('https://schema.org/MerchantReturnNotPermitted');
    expect(hoy.image).toEqual([`${SITIO}/_astro/tarro.jpg`]);
  });
});

describe('la tienda', () => {
  it('lleva los datos del vendedor, su ícono y su imagen', () => {
    const ld = ldTienda();
    expect(ld['@id']).toBe(`${SITIO}/#tienda`);
    expect(ld.legalName).toBe(negocio.vendedor.nombre);
    expect(ld.taxID).toBe(negocio.vendedor.nit);
    expect(ld.logo).toBe(`${SITIO}/favicon.svg`);
    expect(ld.image).toBe(`${SITIO}/compartir.png`);
    expect(ld.address).toMatchObject({ addressLocality: 'Manizales', addressRegion: 'Caldas', addressCountry: 'CO' });
  });
  it('sin WhatsApp ni Instagram no inventa; con ellos, los pone', () => {
    const sin = JSON.parse(comoJson(ldTienda({ ...negocio, whatsapp: '', instagram: '' })));
    expect(sin).not.toHaveProperty('telephone');
    expect(sin).not.toHaveProperty('sameAs');
    const con = ldTienda({ ...negocio, whatsapp: '573001234567', instagram: 'mitienda' });
    expect(con.telephone).toBe('+573001234567');
    expect(con.sameAs).toEqual(['https://www.instagram.com/mitienda/']);
  });
  it('sin dirección no inventa una; con dirección, la pone', () => {
    const sin = JSON.parse(comoJson(ldTienda({ ...negocio, vendedor: { ...negocio.vendedor, direccion: '' } })));
    expect(sin.address).not.toHaveProperty('streetAddress');
    const con = ldTienda({ ...negocio, vendedor: { ...negocio.vendedor, direccion: 'Calle 1 # 2-3' } });
    expect(con.address.streetAddress).toBe('Calle 1 # 2-3');
  });
  it('su política general devuelve todo el dinero', () => {
    expect(ldTienda().hasMerchantReturnPolicy).toMatchObject({ merchantReturnDays: 5, refundType: 'https://schema.org/FullRefund' });
  });
  it('el sitio lleva el nombre de la tienda y la marca', () => {
    expect(ldSitio()).toMatchObject({ '@type': 'WebSite', name: negocio.nombre, alternateName: negocio.buscadores.marca, url: `${SITIO}/` });
  });
});

describe('migas y JSON', () => {
  it('numera desde 1 y con la dirección completa', () => {
    expect(
      ldMigas([
        { nombre: 'Inicio', ruta: '/' },
        { nombre: 'Envíos', ruta: '/politicas/envios/' },
      ]).itemListElement,
    ).toEqual([
      { '@type': 'ListItem', position: 1, name: 'Inicio', item: `${SITIO}/` },
      { '@type': 'ListItem', position: 2, name: 'Envíos', item: `${SITIO}/politicas/envios/` },
    ]);
  });
  it('un «<» no cierra la etiqueta del script', () => {
    expect(comoJson({ a: '</script>' })).toBe('{"a":"\\u003c/script>"}');
  });
});
