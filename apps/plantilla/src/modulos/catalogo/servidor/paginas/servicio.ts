// Qué cambia hoy en una página publicada: los precios, los agotados y las fotos que se movieron en el panel.
import type { Contexto } from '../../../base/servidor';
import type { ProductoCatalogo } from '../../../carrito';
import { ajustarCatalogo, ajustarLd, ajustarLlms, ajustarXml, aplicar, type Ajustes } from '../../ajustes';
import type { FotoGaleria } from '../../galeria';
import { galeriaDeHoy, leerGalerias } from '../fotos/servicio';
import { catalogoBase, leerAjustes } from '../productos/servicio';

export interface CambiosDeHoy {
  ajustes: Ajustes;
  /** El producto de la página, si en el panel se cambiaron sus fotos. */
  conFotos: string | null;
}

/** null si todo está como en los archivos. */
export async function cambiosDeHoy(ctx: Contexto, ruta: string): Promise<CambiosDeHoy | null> {
  const [ajustes, galerias] = await Promise.all([leerAjustes(ctx), leerGalerias(ctx)]);
  const ficha = ruta.match(/^\/producto\/([a-z0-9-]+)\/$/)?.[1];
  const conFotos = ficha && galerias[ficha] ? ficha : null;
  return Object.keys(ajustes).length || conFotos ? { ajustes, conFotos } : null;
}

/** Los archivos de datos, con los precios de hoy. null si esta dirección es una página. */
export async function datosDeHoy(ctx: Contexto, ruta: string, { ajustes }: CambiosDeHoy, publicado: () => Promise<string>): Promise<string | null> {
  const productos = await catalogoBase(ctx);
  if (ruta === '/catalogo.json') return JSON.stringify(ajustarCatalogo(productos, ajustes));
  if (ruta === '/catalogo.xml') return ajustarXml(await publicado(), productos, ajustes);
  if (ruta === '/llms.txt') return ajustarLlms(await publicado(), productos, ajustes);
  return null;
}

export const escaparJson = (datos: unknown) => JSON.stringify(datos).replace(/</g, '\\u003c');

/** Las fotos del panel en los datos para buscadores (Product.image). */
function ldConFotos(texto: string, fotos: FotoGaleria[] | undefined, origen: string): string {
  if (!fotos) return texto;
  try {
    const datos = JSON.parse(texto);
    if (datos['@type'] !== 'Product') return texto;
    const direcciones = fotos.filter((f) => !f.dibujo).map((f) => new URL(f.src, origen).href);
    datos.image = direcciones.length ? direcciones : datos.image;
    return escaparJson(datos);
  } catch {
    return texto;
  }
}

export interface PaginaDeHoy {
  /** Los productos que cambiaron, como se venden hoy. */
  vivos: ProductoCatalogo[];
  galeria: { slug: string; nombre: string; fondo: string; fotos: FotoGaleria[] } | null;
  /** Los datos para buscadores (JSON-LD), con lo de hoy. */
  ld(texto: string): string;
}

export async function armarPagina(ctx: Contexto, { ajustes, conFotos }: CambiosDeHoy): Promise<PaginaDeHoy> {
  const productos = await catalogoBase(ctx);
  const galeria = conFotos ? await galeriaDeHoy(ctx, conFotos) : null;
  return {
    vivos: productos.filter((p) => ajustes[p.slug]).map((p) => aplicar(p, ajustes[p.slug])),
    galeria: galeria && conFotos ? { slug: conFotos, ...galeria } : null,
    ld: (texto) => ldConFotos(ajustarLd(texto, productos, ajustes), galeria?.fotos, ctx.origen),
  };
}
