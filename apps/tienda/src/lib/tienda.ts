// Lo que las páginas necesitan saber de la tienda. Solo se usa al construir el sitio.
import { getCollection, type CollectionEntry } from 'astro:content';
import { negocio, pendientes } from '../negocio';
import { cuartos, idsCuartos } from '../data/cuartos';
import { enlaceWhatsApp } from './pedido';
import type { ProductoCatalogo } from './carrito';

export type Producto = CollectionEntry<'productos'>;

export async function todos(): Promise<Producto[]> {
  const lista = await getCollection('productos');
  return lista.sort(
    (a, b) =>
      idsCuartos.indexOf(a.data.cuarto) - idsCuartos.indexOf(b.data.cuarto) || a.data.orden - b.data.orden,
  );
}

/** Listo para vender: no es de muestra y tiene foto. Meta y Google no reciben dibujos (SVG). */
export const listo = (p: Producto) => !p.data.muestra && p.data.fotos[0].src.format !== 'svg';

/** Lo que falta para vender de verdad. Vacío = la tienda recibe pedidos. */
export async function faltantes(): Promise<string[]> {
  const falta = pendientes();
  const lista = await todos();
  if (lista.some((p) => p.data.muestra)) falta.push('los productos reales');
  else if (!lista.every(listo)) falta.push('las fotos reales');
  return falta;
}

export function paraCatalogo(p: Producto): ProductoCatalogo {
  return {
    slug: p.id,
    nombre: p.data.nombre,
    foto: p.data.fotos[0].src.src,
    fondo: cuartos[p.data.cuarto].fondo,
    disponible: p.data.disponible,
    packs: p.data.packs,
  };
}

/** "1 caja", "6 cajas" */
export const nombrePack = (p: Producto, unidades: number) =>
  `${unidades} ${unidades === 1 ? p.data.unidad : p.data.unidades}`;

/** Enlace para escribirle al negocio. Sin número todavía, lleva al aviso de prueba. */
export const escribirnos = (texto: string) =>
  negocio.whatsapp ? enlaceWhatsApp(negocio.whatsapp, texto) : '#prueba';

/** "a, b y c" */
export const enLista = (xs: string[]) => new Intl.ListFormat('es').format(xs);

/** Los datos del vendedor, o lo que hay que escribir ahí cuando todavía no están. */
export const vendedor = {
  nombre: negocio.vendedor.nombre || '[tu nombre o razón social]',
  nit: negocio.vendedor.nit || '[tu NIT]',
  direccion: negocio.vendedor.direccion || '[tu dirección]',
  ciudad: negocio.vendedor.ciudad || '[tu ciudad]',
  correo: negocio.vendedor.correo || '[tu correo]',
  whatsapp: negocio.whatsapp ? '+' + negocio.whatsapp : '[tu WhatsApp]',
};
