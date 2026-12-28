// El carrito vive en el celular del cliente. Aquí solo hay cuentas: nada de pantalla ni de navegador.
import type { Carga } from '../envios';

/** Cómo se guarda el producto. Decide si viaja con frío y si se vende solo a mayores. */
export type Conservacion = 'congelado' | 'seco' | 'alcohol';

export type Unidad = 'g' | 'ml' | 'unidad';

export interface Presentacion {
  etiqueta: string; // "250 g", "1 kg", "750 ml", "6 unidades", "Talla M"
  contenido: number; // en gramos, mililitros o unidades: para comparar precios
  unidad: Unidad;
  precio: number;
  pesoGramos: number; // con el empaque, para cotizar el envío
  /** Lo disponible, si el inventario controla esta presentación (src/modulos/inventario/inventario.ts). Sin esto, no hay tope. */
  maximo?: number;
  /** «Últimas unidades»: solo si es verdad y la tienda decidió mostrarlo. */
  pocas?: boolean;
}

export interface ProductoCatalogo {
  slug: string;
  nombre: string;
  foto: string;
  fondo: string;
  disponible: boolean;
  conservacion: Conservacion;
  soloMayores: boolean;
  presentaciones: Presentacion[];
}

export interface Linea {
  slug: string;
  presentacion: string; // la etiqueta: "500 g"
  cantidad: number;
  nombre: string;
  foto: string;
  fondo: string;
  precio: number; // de una unidad de esa presentación
  pesoGramos: number;
  conservacion: Conservacion;
  soloMayores: boolean;
}

/** Tope por línea: deja pedir al por mayor, pero no mil por un error de dedo. */
export const MAXIMO = 200;

/** Cómo se llama una presentación: su nombre si tiene («Talla M»); si no, «1 kg» en vez de «1000 g», o «6 unidades». */
export function etiqueta(contenido: number, unidad: Unidad, nombre?: string): string {
  if (nombre) return nombre;
  if (unidad === 'unidad') return `${contenido} ${contenido === 1 ? 'unidad' : 'unidades'}`;
  if (contenido >= 1000 && contenido % 1000 === 0) return `${contenido / 1000} ${unidad === 'g' ? 'kg' : 'l'}`;
  return `${contenido} ${unidad}`;
}

const misma = (a: Linea, slug: string, presentacion: string) => a.slug === slug && a.presentacion === presentacion;

export function agregar(lineas: Linea[], nueva: Linea): Linea[] {
  const ya = lineas.find((l) => misma(l, nueva.slug, nueva.presentacion));
  if (!ya) return [...lineas, { ...nueva, cantidad: Math.min(nueva.cantidad, MAXIMO) }];
  return cambiar(lineas, nueva.slug, nueva.presentacion, ya.cantidad + nueva.cantidad);
}

export function cambiar(lineas: Linea[], slug: string, presentacion: string, cantidad: number): Linea[] {
  if (cantidad < 1) return lineas.filter((l) => !misma(l, slug, presentacion));
  return lineas.map((l) => (misma(l, slug, presentacion) ? { ...l, cantidad: Math.min(cantidad, MAXIMO) } : l));
}

export const subtotal = (lineas: Linea[]) => lineas.reduce((s, l) => s + l.precio * l.cantidad, 0);

export const articulos = (lineas: Linea[]) => lineas.reduce((s, l) => s + l.cantidad, 0);

export const llevaAlcohol = (lineas: Pick<Linea, 'soloMayores'>[]) => lineas.some((l) => l.soloMayores);

/** Separa el peso en congelado y seco: lo congelado viaja con frío y solo por rutas rápidas. */
export function cargaDe(lineas: Pick<Linea, 'conservacion' | 'pesoGramos' | 'cantidad'>[]): Carga {
  const kilos = (congelado: boolean) =>
    lineas.filter((l) => (l.conservacion === 'congelado') === congelado).reduce((suma, l) => suma + (l.pesoGramos * l.cantidad) / 1000, 0);
  return { kilosSecos: Math.round(kilos(false) * 1000) / 1000, kilosCongelados: Math.round(kilos(true) * 1000) / 1000 };
}

/** Cuánto se ahorra frente a comprar lo mismo en la presentación más pequeña. Las tallas, que tienen el mismo contenido, no ahorran. */
export function ahorro(presentaciones: Presentacion[], p: Presentacion): number {
  const chica = presentaciones.reduce((a, b) => (b.contenido < a.contenido ? b : a));
  if (p.contenido <= chica.contenido || p.unidad !== chica.unidad) return 0;
  return Math.max(0, Math.round((chica.precio / chica.contenido) * p.contenido) - p.precio);
}

/**
 * El carrito puede tener días guardado. Antes de pedir se compara con el catálogo de hoy:
 * se actualizan los precios y los pesos, se saca lo agotado y, si el inventario lo controla,
 * se baja la cantidad a lo que hay.
 */
export function reconciliar(lineas: Linea[], catalogo: ProductoCatalogo[]) {
  const avisos: string[] = [];
  const nuevas: Linea[] = [];

  for (const l of lineas) {
    const producto = catalogo.find((p) => p.slug === l.slug);
    const p = producto?.presentaciones.find((x) => x.etiqueta === l.presentacion);
    if (!producto?.disponible || !p) {
      avisos.push(`${l.nombre} de ${l.presentacion} se agotó y lo sacamos de tu pedido.`);
      continue;
    }
    if (p.precio !== l.precio) avisos.push(`El precio de ${producto.nombre} de ${p.etiqueta} cambió.`);
    const cantidad = p.maximo !== undefined ? Math.min(l.cantidad, p.maximo) : l.cantidad;
    if (cantidad < l.cantidad) avisos.push(`Por ahora tenemos ${cantidad} de ${producto.nombre} de ${p.etiqueta}: ajustamos la cantidad.`);
    nuevas.push({
      ...l,
      cantidad,
      nombre: producto.nombre,
      foto: producto.foto,
      fondo: producto.fondo,
      precio: p.precio,
      pesoGramos: p.pesoGramos,
      conservacion: producto.conservacion,
      soloMayores: producto.soloMayores,
    });
  }
  return { lineas: nuevas, avisos };
}
