// Lo que se está editando de un producto, antes de guardarlo: los precios como se escriben y cómo se revisan.
import { cop } from '../../../modulos/base';
import type { ProductoCatalogo } from '../../../modulos/carrito';
import { PRECIO_MAXIMO, PRECIO_MINIMO, type Ajuste } from '../../../modulos/catalogo';

/** Lo que se está editando: los precios como se escriben ("13.500"). */
export interface Borrador {
  disponible: boolean;
  precios: Record<string, string>;
  agotadas: string[];
}

export const miles = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 0 });

/** "$13.500", "13.500" o "13500" → 13500. NaN si no hay número. */
export const leerPrecio = (texto: string) => {
  const digitos = texto.replace(/\D/g, '');
  return digitos ? Number(digitos) : NaN;
};

export const borradorDe = (base: ProductoCatalogo, a: Ajuste | null): Borrador => ({
  disponible: a?.disponible ?? base.disponible,
  precios: Object.fromEntries(base.presentaciones.map((x) => [x.etiqueta, miles.format(a?.precios?.[x.etiqueta] ?? x.precio)])),
  agotadas: base.presentaciones.map((x) => x.etiqueta).filter((e) => a?.agotadas?.includes(e)),
});

/** Lo que se manda al Worker, o el primer error para mostrar. */
export function paraGuardar(
  base: ProductoCatalogo,
  b: Borrador,
): { entrada: Required<Pick<Ajuste, 'disponible' | 'precios' | 'agotadas'>> } | { error: string } {
  const precios: Record<string, number> = {};
  for (const x of base.presentaciones) {
    const n = leerPrecio(b.precios[x.etiqueta] ?? '');
    if (!Number.isFinite(n)) return { error: `Escribe el precio de ${x.etiqueta}.` };
    if (n < PRECIO_MINIMO || n > PRECIO_MAXIMO) return { error: `El precio de ${x.etiqueta} debe estar entre ${cop(PRECIO_MINIMO)} y ${cop(PRECIO_MAXIMO)}.` };
    precios[x.etiqueta] = n;
  }
  return { entrada: { disponible: b.disponible, precios, agotadas: b.agotadas } };
}

export const igual = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
