// El carrito vive en el celular del cliente. Aquí solo hay cuentas: nada de pantalla ni de navegador.

export interface Pack {
  unidades: number;
  precio: number;
}

export interface ProductoCatalogo {
  slug: string;
  nombre: string;
  foto: string;
  fondo: string;
  disponible: boolean;
  packs: Pack[];
}

export interface Linea {
  slug: string;
  unidades: number; // qué pack es
  cantidad: number; // cuántos packs lleva
  nombre: string;
  foto: string;
  fondo: string;
  precio: number; // precio del pack
}

export const MAXIMO = 9;

const misma = (a: Linea, slug: string, unidades: number) => a.slug === slug && a.unidades === unidades;

export function agregar(lineas: Linea[], nueva: Linea): Linea[] {
  const ya = lineas.find((l) => misma(l, nueva.slug, nueva.unidades));
  if (!ya) return [...lineas, nueva];
  return cambiar(lineas, nueva.slug, nueva.unidades, ya.cantidad + nueva.cantidad);
}

export function cambiar(lineas: Linea[], slug: string, unidades: number, cantidad: number): Linea[] {
  if (cantidad < 1) return lineas.filter((l) => !misma(l, slug, unidades));
  return lineas.map((l) =>
    misma(l, slug, unidades) ? { ...l, cantidad: Math.min(cantidad, MAXIMO) } : l,
  );
}

export const subtotal = (lineas: Linea[]) => lineas.reduce((s, l) => s + l.precio * l.cantidad, 0);

export const articulos = (lineas: Linea[]) => lineas.reduce((s, l) => s + l.cantidad, 0);

/** Cuánto se ahorra frente a comprar las mismas unidades de a una. */
export function ahorro(packs: Pack[], pack: Pack): number {
  const uno = packs.find((p) => p.unidades === Math.min(...packs.map((x) => x.unidades)))!;
  return Math.max(0, Math.round((uno.precio / uno.unidades) * pack.unidades) - pack.precio);
}

/**
 * El carrito puede tener días guardado. Antes de pedir se compara con el catálogo de hoy:
 * se actualizan los precios y se saca lo agotado.
 */
export function reconciliar(lineas: Linea[], catalogo: ProductoCatalogo[]) {
  const avisos: string[] = [];
  const nuevas: Linea[] = [];

  for (const l of lineas) {
    const producto = catalogo.find((p) => p.slug === l.slug);
    const pack = producto?.packs.find((p) => p.unidades === l.unidades);
    if (!producto?.disponible || !pack) {
      avisos.push(`${l.nombre} se agotó y lo sacamos de tu pedido.`);
      continue;
    }
    if (pack.precio !== l.precio) avisos.push(`El precio de ${producto.nombre} cambió.`);
    nuevas.push({ ...l, nombre: producto.nombre, foto: producto.foto, fondo: producto.fondo, precio: pack.precio });
  }
  return { lineas: nuevas, avisos };
}
