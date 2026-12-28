// Los precios y la disponibilidad de hoy, en el navegador. Cuando en el panel se cambió algo, el Worker
// (./servidor/paginas) mete en la página un <script id="catalogo-vivo"> con los productos que cambiaron.
// Las islas se encienden con lo que traía la página y, antes de pintar, toman lo de hoy: así React no
// encuentra diferencias al encenderse y el cliente nunca ve el precio viejo.
import { useLayoutEffect, useState } from 'react';
import type { ProductoCatalogo } from '../carrito';

let leidos: ProductoCatalogo[] | null = null;

export function productosVivos(): ProductoCatalogo[] {
  if (leidos) return leidos;
  try {
    const el = document.getElementById('catalogo-vivo');
    leidos = el?.textContent ? (JSON.parse(el.textContent) as ProductoCatalogo[]) : [];
  } catch {
    leidos = [];
  }
  return leidos;
}

/** El producto con lo de hoy. En el servidor y en la primera pintada, el que traía la página. */
export function useProductoVivo(producto: ProductoCatalogo): ProductoCatalogo {
  const [hoy, setHoy] = useState(producto);
  useLayoutEffect(() => {
    const vivo = productosVivos().find((p) => p.slug === producto.slug);
    setHoy(vivo ?? producto);
  }, [producto]);
  return hoy;
}

/** Todos los productos que cambiaron, para listas como las sugerencias del carrito. */
export function useProductosVivos(): ProductoCatalogo[] {
  const [hoy, setHoy] = useState<ProductoCatalogo[]>([]);
  useLayoutEffect(() => setHoy(productosVivos()), []);
  return hoy;
}
