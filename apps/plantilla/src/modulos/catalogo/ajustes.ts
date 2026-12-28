// Los cambios que se hacen desde el panel (/admin): precios y disponibilidad de cada presentación.
// Los archivos de src/content/productos traen los valores de siempre; lo que se guarda en el panel gana.
// Este archivo lo usan la tienda (al construir y en el navegador) y el Worker (al entregar cada página),
// para que el precio se escriba igual en todas partes.
import { etiqueta, type Presentacion, type ProductoCatalogo } from '../carrito';
import { cop } from '../base';

export interface Ajuste {
  disponible?: boolean;
  precios?: Record<string, number>; // por etiqueta: { "1 kg": 14000 }
  agotadas?: string[]; // etiquetas que se acabaron: ["500 g"]
  // Estos dos no se guardan: los pone el inventario al leer (src/modulos/inventario/inventario.ts).
  maximos?: Record<string, number>; // lo disponible de cada presentación que se controla
  pocas?: string[]; // presentaciones con «Últimas unidades», si la tienda lo muestra
}
export type Ajustes = Record<string, Ajuste>;

export const PRECIO_MINIMO = 1000;
export const PRECIO_MAXIMO = 5_000_000;

/** Precio y disponibilidad de una presentación, con lo del panel. */
export function estado(p: ProductoCatalogo, a: Ajuste | null | undefined, etiqueta: string) {
  const base = p.presentaciones.find((x) => x.etiqueta === etiqueta);
  const agotada = a?.agotadas?.includes(etiqueta) ?? false;
  return {
    precio: a?.precios?.[etiqueta] ?? base?.precio ?? 0,
    disponible: (a?.disponible ?? p.disponible) && !agotada && !!base,
  };
}

/**
 * El producto como se vende hoy: con los precios del panel y sin las presentaciones agotadas.
 * Si se agotaron todas, el producto queda agotado (y conserva la lista, para que nada se rompa).
 */
export function aplicar(p: ProductoCatalogo, a?: Ajuste | null): ProductoCatalogo {
  if (!a) return p;
  const agotadas = new Set(a.agotadas ?? []);
  const quedan = p.presentaciones.filter((x) => !agotadas.has(x.etiqueta));
  const conPrecio = (lista: ProductoCatalogo['presentaciones']) =>
    lista.map((x) => ({
      ...x,
      precio: a.precios?.[x.etiqueta] ?? x.precio,
      ...(a.maximos?.[x.etiqueta] !== undefined && { maximo: a.maximos[x.etiqueta] }),
      ...(a.pocas?.includes(x.etiqueta) && { pocas: true }),
    }));
  return {
    ...p,
    presentaciones: conPrecio(quedan.length ? quedan : p.presentaciones),
    disponible: (a.disponible ?? p.disponible) && quedan.length > 0,
  };
}

/** "Desde $4.000", "$4.000" o "Agotado por ahora". */
export const textoDesde = (p: ProductoCatalogo) =>
  !p.disponible ? 'Agotado por ahora' : `${p.presentaciones.length > 1 ? 'Desde ' : ''}${cop(p.presentaciones[0].precio)}`;

/** "250 g: $4.000 · 500 g: $7.000" o "Agotado por ahora". */
export const listaPrecios = (p: ProductoCatalogo) =>
  !p.disponible ? 'Agotado por ahora' : p.presentaciones.map((x) => `${x.etiqueta}: ${cop(x.precio)}`).join(' · ');

/**
 * Revisa lo que manda el panel y deja solo lo que cambia frente a los archivos.
 * Devuelve null si todo quedó como en los archivos, o un error para mostrar.
 */
export function limpiarAjuste(base: ProductoCatalogo, entrada: unknown): { ajuste: Ajuste | null } | { error: string } {
  if (!entrada || typeof entrada !== 'object') return { error: 'Faltan los datos del producto.' };
  const e = entrada as Record<string, unknown>;
  const etiquetas = base.presentaciones.map((x) => x.etiqueta);
  const ajuste: Ajuste = {};

  if (e.disponible !== undefined) {
    if (typeof e.disponible !== 'boolean') return { error: 'La disponibilidad debe ser sí o no.' };
    if (e.disponible !== base.disponible) ajuste.disponible = e.disponible;
  }
  if (e.precios !== undefined) {
    if (!e.precios || typeof e.precios !== 'object' || Array.isArray(e.precios)) return { error: 'Los precios no vienen bien.' };
    for (const [etiqueta, valor] of Object.entries(e.precios)) {
      const presentacion = base.presentaciones.find((x) => x.etiqueta === etiqueta);
      if (!presentacion) return { error: `${base.nombre} no tiene la presentación ${etiqueta}.` };
      const n = Number(valor);
      if (!Number.isInteger(n) || n < PRECIO_MINIMO || n > PRECIO_MAXIMO)
        return { error: `El precio de ${etiqueta} debe ser un número entero entre ${cop(PRECIO_MINIMO)} y ${cop(PRECIO_MAXIMO)}.` };
      if (n !== presentacion.precio) (ajuste.precios ??= {})[etiqueta] = n;
    }
  }
  if (e.agotadas !== undefined) {
    if (!Array.isArray(e.agotadas)) return { error: 'Las presentaciones agotadas no vienen bien.' };
    const pedidas: unknown[] = e.agotadas;
    const raras = pedidas.filter((x) => !etiquetas.includes(x as string));
    if (raras.length) return { error: `${base.nombre} no tiene la presentación ${raras[0]}.` };
    const agotadas = etiquetas.filter((x) => pedidas.includes(x));
    if (agotadas.length) ajuste.agotadas = agotadas;
  }
  return { ajuste: Object.keys(ajuste).length ? ajuste : null };
}

/** En palabras, qué cambió entre dos ajustes del mismo producto. Vacío si nada. */
export function describirCambio(base: ProductoCatalogo, antes: Ajuste | null, despues: Ajuste | null): string[] {
  const cambios: string[] = [];
  const dispAntes = antes?.disponible ?? base.disponible;
  const dispDespues = despues?.disponible ?? base.disponible;
  if (dispAntes !== dispDespues) cambios.push(dispDespues ? 'Disponible otra vez' : 'Agotado por ahora');
  for (const x of base.presentaciones) {
    const pa = antes?.precios?.[x.etiqueta] ?? x.precio;
    const pd = despues?.precios?.[x.etiqueta] ?? x.precio;
    if (pa !== pd) cambios.push(`${x.etiqueta}: ${cop(pa)} → ${cop(pd)}`);
    const aa = antes?.agotadas?.includes(x.etiqueta) ?? false;
    const ad = despues?.agotadas?.includes(x.etiqueta) ?? false;
    if (aa !== ad) cambios.push(ad ? `${x.etiqueta} agotada` : `${x.etiqueta} disponible otra vez`);
  }
  return cambios;
}

/** El catálogo de los archivos con lo del panel. */
export const ajustarCatalogo = (base: ProductoCatalogo[], ajustes: Ajustes) => base.map((p) => aplicar(p, ajustes[p.slug]));

/** Los datos para Google (JSON-LD) de la página de un producto, con los precios de hoy. */
export function ajustarLd(texto: string, base: ProductoCatalogo[], ajustes: Ajustes): string {
  let datos: { sku?: string; name?: string; offers?: { name?: string; price?: number; availability?: string }[] };
  try {
    datos = JSON.parse(texto);
  } catch {
    return texto;
  }
  const p = base.find((x) => x.slug === datos.sku);
  const a = p && ajustes[p.slug];
  if (!p || !a || !Array.isArray(datos.offers)) return texto;
  datos.offers = datos.offers.map((o, i) => {
    const x = p.presentaciones[i];
    if (!x) return o;
    const e = estado(p, a, x.etiqueta);
    return { ...o, price: e.precio, availability: `https://schema.org/${e.disponible ? 'InStock' : 'OutOfStock'}` };
  });
  return JSON.stringify(datos).replace(/</g, '\\u003c');
}

/** «Talla M» → «talla-m». */
const enSlug = (texto: string) =>
  texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

/**
 * El id de cada presentación en el catálogo de Meta y Google: «helado-500» para gramos y mililitros sin nombre;
 * «delantal-talla-m» o «canasto-3-unidades» para lo demás. No cambia mientras no cambie la presentación.
 */
export const idDelArticulo = (slug: string, x: Pick<Presentacion, 'etiqueta' | 'contenido' | 'unidad'>) =>
  x.unidad !== 'unidad' && x.etiqueta === etiqueta(x.contenido, x.unidad) ? `${slug}-${x.contenido}` : `${slug}-${enSlug(x.etiqueta)}`;

/** El catálogo para Meta y Google (catalogo.xml): precio y disponibilidad de cada presentación. */
export function ajustarXml(xml: string, base: ProductoCatalogo[], ajustes: Ajustes): string {
  const porId = new Map(base.flatMap((p) => p.presentaciones.map((x) => [idDelArticulo(p.slug, x), { p, x }] as const)));
  return xml.replace(/<item>([\s\S]*?)<\/item>/g, (item) => {
    const id = item.match(/<g:id>([^<]+)<\/g:id>/)?.[1];
    const articulo = id ? porId.get(id) : undefined;
    const a = articulo && ajustes[articulo.p.slug];
    if (!articulo || !a) return item;
    const e = estado(articulo.p, a, articulo.x.etiqueta);
    return item
      .replace(/<g:price>[^<]*<\/g:price>/, `<g:price>${e.precio} COP</g:price>`)
      .replace(/<g:availability>[^<]*<\/g:availability>/, `<g:availability>${e.disponible ? 'in_stock' : 'out_of_stock'}</g:availability>`);
  });
}

/** El resumen para asistentes de IA (llms.txt): los precios del renglón de cada producto. */
export function ajustarLlms(texto: string, base: ProductoCatalogo[], ajustes: Ajustes): string {
  const precios = (p: ProductoCatalogo) => p.presentaciones.map((x) => `${x.etiqueta} ${cop(x.precio)}`).join(', ');
  return texto
    .split('\n')
    .map((linea) => {
      const p = base.find((x) => linea.includes(`/producto/${x.slug}/)`));
      const a = p && ajustes[p.slug];
      if (!p || !a) return linea;
      const hoy = aplicar(p, a);
      let nueva = linea.replace(precios(p), precios(hoy));
      if (!hoy.disponible && !nueva.endsWith('. Agotado.')) nueva = nueva.replace(/\.$/, '. Agotado.');
      if (hoy.disponible && nueva.endsWith('. Agotado.')) nueva = nueva.replace(/\. Agotado\.$/, '.');
      return nueva;
    })
    .join('\n');
}
