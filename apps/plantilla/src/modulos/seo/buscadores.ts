// Lo que leen Google y los demás buscadores: el título de cada página y los datos estructurados (schema.org, en
// JSON-LD). Solo van hechos que están en el proyecto: nada de calificaciones, reseñas, premios ni sellos inventados.
//
// Ojo con el producto: el Worker le pone el precio y la disponibilidad de hoy a cada Offer (src/modulos/catalogo/ajustes.ts,
// ajustarLd) y las fotos del panel (src/modulos/catalogo/servidor/paginas, ldConFotos). Para eso el Product va solo en su <script>,
// con el sku arriba y una Offer por presentación, en su orden. Las migas van en otro <script>.
import { negocio } from '../../negocio';

type Negocio = typeof negocio;

const SCHEMA = 'https://schema.org';
const esquema = (valor: string) => `${SCHEMA}/${valor}`;

/**
 * La dirección de la tienda, con https y sin barra al final. Mientras `dominio` esté vacío, una de mentira
 * (https://tienda-de-muestra.example) para armar las páginas. Para vender basta la de Cloudflare (…workers.dev);
 * para abrirse a Google hace falta un dominio propio (src/modulos/ficha/falta.ts).
 */
export const sitio = (n: Pick<Negocio, 'dominio' | 'slug'> = negocio) => n.dominio || `https://${n.slug}.example`;

/** «Canasto tejido a mano · Tienda de muestra» */
export const tituloDe = (pagina: string, n: Negocio = negocio) => `${pagina} · ${n.buscadores.marca}`;

/** El nombre con que las páginas se refieren a la misma tienda (el @id de schema.org). */
export const idTienda = (n: Negocio = negocio) => `${sitio(n)}/#tienda`;

/** true, o por qué el producto no tiene derecho de retracto (Ley 1480, artículo 47). */
export type Retracto = true | 'perecedero' | 'a-la-medida' | 'uso-personal';

/**
 * Cambios y devoluciones, como dice src/pages/politicas/cambios.astro. Con retracto: 5 días hábiles desde que llega,
 * cerrado, el envío de vuelta lo paga el cliente y se le devuelve todo. Aquí van como 5 días corridos, que nunca son
 * más que 5 hábiles. Sin retracto (perecedero, hecho a la medida o de uso personal), no se devuelve.
 */
export function politicaDeCambios(retracto: Retracto) {
  if (retracto !== true) {
    return { '@type': 'MerchantReturnPolicy', applicableCountry: 'CO', returnPolicyCategory: esquema('MerchantReturnNotPermitted') };
  }
  return {
    '@type': 'MerchantReturnPolicy',
    applicableCountry: 'CO',
    returnPolicyCategory: esquema('MerchantReturnFiniteReturnWindow'),
    merchantReturnDays: 5,
    returnMethod: esquema('ReturnByMail'),
    returnFees: esquema('ReturnFeesCustomerResponsibility'),
  };
}

/** La tienda y quién la tiene: va en el inicio y en «Nosotros». */
export function ldTienda(n: Negocio = negocio) {
  const v = n.vendedor;
  const [localidad, region] = v.ciudad.split(',').map((x) => x.trim());
  return {
    '@context': SCHEMA,
    '@type': 'OnlineStore',
    '@id': idTienda(n),
    name: n.nombre,
    alternateName: n.buscadores.marca,
    legalName: v.nombre || undefined,
    description: n.descripcion,
    url: `${sitio(n)}/`,
    logo: `${sitio(n)}/favicon.svg`,
    image: `${sitio(n)}/compartir.png`,
    email: v.correo || undefined,
    telephone: n.whatsapp ? `+${n.whatsapp}` : undefined,
    taxID: v.nit || undefined,
    address: {
      '@type': 'PostalAddress',
      streetAddress: v.direccion || undefined,
      addressLocality: localidad || undefined,
      addressRegion: region || undefined,
      addressCountry: 'CO',
    },
    sameAs: n.instagram ? [`https://www.instagram.com/${n.instagram}/`] : undefined,
    // La general. El producto sin retracto trae la suya en cada oferta, y esa manda.
    hasMerchantReturnPolicy: { ...politicaDeCambios(true), returnPolicyCountry: 'CO', refundType: esquema('FullRefund') },
  };
}

/** El sitio, para que Google muestre bien su nombre. Solo en el inicio. */
export function ldSitio(n: Negocio = negocio) {
  return {
    '@context': SCHEMA,
    '@type': 'WebSite',
    '@id': `${sitio(n)}/#sitio`,
    name: n.nombre,
    alternateName: n.buscadores.marca,
    url: `${sitio(n)}/`,
    inLanguage: 'es-CO',
    publisher: { '@id': idTienda(n) },
  };
}

/** Las migas: dónde queda la página dentro de la tienda. La primera es el inicio. */
export function ldMigas(migas: { nombre: string; ruta: string }[], n: Negocio = negocio) {
  return {
    '@context': SCHEMA,
    '@type': 'BreadcrumbList',
    itemListElement: migas.map((m, i) => ({ '@type': 'ListItem', position: i + 1, name: m.nombre, item: new URL(m.ruta, sitio(n)).href })),
  };
}

export interface ProductoParaBuscadores {
  slug: string;
  nombre: string;
  descripcion: string;
  /** Todas las fotos, en orden, con la dirección completa. Los dibujos no se le muestran a Google si hay fotos. */
  fotos: { url: string; dibujo: boolean }[];
  retracto: Retracto;
  /** Para quien revende marcas. Si falta, la marca es la tienda. */
  marca?: string;
  codigoDeBarras?: string;
  disponible: boolean;
  presentaciones: { etiqueta: string; precio: number }[];
}

/** La ficha del producto. Sin envío (shippingDetails): depende del municipio y del peso, y se calcula en la página. */
export function ldProducto(p: ProductoParaBuscadores, n: Negocio = negocio) {
  const url = new URL(`/producto/${p.slug}/`, sitio(n)).href;
  const fotos = p.fotos.filter((f) => !f.dibujo);
  return {
    '@context': SCHEMA,
    '@type': 'Product',
    name: p.nombre,
    description: p.descripcion,
    sku: p.slug,
    image: (fotos.length ? fotos : p.fotos).map((f) => f.url),
    brand: { '@type': 'Brand', name: p.marca ?? n.nombre },
    gtin: p.codigoDeBarras,
    offers: p.presentaciones.map((x) => ({
      '@type': 'Offer',
      name: `${p.nombre}, ${x.etiqueta}`,
      price: x.precio,
      priceCurrency: 'COP',
      availability: esquema(p.disponible ? 'InStock' : 'OutOfStock'),
      itemCondition: esquema('NewCondition'),
      url,
      seller: { '@type': 'OnlineStore', '@id': idTienda(n), name: n.nombre },
      hasMerchantReturnPolicy: politicaDeCambios(p.retracto),
    })),
  };
}

/** Para meterlo en un <script type="application/ld+json">: sin campos vacíos y sin «<» que cierre la etiqueta. */
export const comoJson = (datos: unknown) => JSON.stringify(datos).replace(/</g, '\\u003c');
