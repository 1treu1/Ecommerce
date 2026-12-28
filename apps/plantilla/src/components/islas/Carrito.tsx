import { useEffect, useState } from 'react';
import { useStore } from '@nanostores/react';
import { Drawer } from '@base-ui/react/drawer';
import { ArrowRight, X } from 'lucide-react';
import { $abierto, $carrito } from '../../modulos/carrito/navegador';
import { articulos, llevaAlcohol, subtotal } from '../../modulos/carrito';
import { leyendasAlcohol } from '../../modulos/legal';
import { cop } from '../../modulos/base';
import { textoDesde } from '../../modulos/catalogo';
import { useProductosVivos } from '../../modulos/catalogo/navegador';
import { pago } from '../../modulos/pedidos';
import Lineas from './Lineas';

export interface Sugerido {
  slug: string;
  nombre: string;
  foto: string;
  fondo: string;
  precio: string; // "Desde $4.000"
}

/** El carrito que se abre por la derecha. Lo abre cualquier enlace con `data-carrito`. */
export default function Carrito({ enPedido, sugeridos = [] }: { enPedido: boolean; sugeridos?: Sugerido[] }) {
  const lineas = useStore($carrito);
  const abierto = useStore($abierto);
  const cuantos = articulos(lineas);
  // Para agregar otra cosa: los productos que todavía no lleva, con el precio de hoy si cambió en el panel.
  const vivos = useProductosVivos();
  const otros = sugeridos
    .filter((s) => !lineas.some((l) => l.slug === s.slug))
    .map((s) => {
      const hoy = vivos.find((p) => p.slug === s.slug);
      return hoy ? { ...s, precio: textoDesde(hoy) } : s;
    });

  // El servidor no sabe qué hay en el carrito: se muestra solo en el navegador.
  const [enNavegador, setEnNavegador] = useState(false);
  useEffect(() => setEnNavegador(true), []);

  useEffect(() => {
    if (enPedido) return;
    const alTocar = (e: MouseEvent) => {
      if (e.ctrlKey || e.metaKey || !(e.target as Element).closest('[data-carrito]')) return;
      e.preventDefault();
      $abierto.set(true);
    };
    document.addEventListener('click', alTocar);
    return () => document.removeEventListener('click', alTocar);
  }, [enPedido]);

  useEffect(() => {
    for (const el of document.querySelectorAll('[data-carrito-cuenta]')) {
      el.textContent = cuantos ? ` (${cuantos})` : '';
    }
  }, [cuantos]);

  if (enPedido || !enNavegador) return null;

  return (
    <>
      {cuantos > 0 && (
        <button
          type="button"
          onClick={() => $abierto.set(true)}
          data-barra
          className="boton fixed inset-x-0 bottom-0 z-30 justify-between lg:inset-x-auto lg:right-margen lg:bottom-5 lg:min-w-72"
        >
          <span>Ver carrito ({cuantos})</span>
          <span>{cop(subtotal(lineas))}</span>
        </button>
      )}

      <Drawer.Root open={abierto} onOpenChange={(o) => $abierto.set(o)} swipeDirection="right">
        <Drawer.Portal>
          <Drawer.Backdrop className="fixed inset-0 z-40 min-h-dvh bg-foreground opacity-[calc(0.55*(1-var(--drawer-swipe-progress)))] transition-opacity duration-400 ease-salida data-ending-style:opacity-0 data-starting-style:opacity-0 data-swiping:duration-0" />
          <Drawer.Viewport className="fixed inset-0 z-50 flex items-stretch justify-end">
            <Drawer.Popup className="h-full w-[min(30rem,92vw)] touch-auto overflow-y-auto overscroll-contain bg-background text-foreground outline-none [transform:translateX(var(--drawer-swipe-movement-x))] transition-transform duration-400 ease-salida data-ending-style:[transform:translateX(100%)] data-starting-style:[transform:translateX(100%)] data-swiping:select-none data-swiping:transition-none">
              <Drawer.Content className="flex min-h-full flex-col gap-8 p-6">
                <div className="flex items-center justify-between">
                  <Drawer.Title className="text-titulo">Tu carrito</Drawer.Title>
                  <Drawer.Close className="-mr-2 flex size-11 items-center justify-center" aria-label="Cerrar el carrito">
                    <X size={26} aria-hidden="true" />
                  </Drawer.Close>
                </div>

                {lineas.length === 0 ? <p className="text-guia leading-snug">Todavía está vacío. Escoge algo y aquí lo ves.</p> : <Lineas lineas={lineas} />}

                {otros.length > 0 && (
                  <section aria-labelledby="carrito-otros" className="flex flex-col gap-3">
                    <h3 id="carrito-otros" className="font-semibold">
                      {lineas.length ? 'Agregar otros productos' : 'Escoge uno para empezar'}
                    </h3>
                    <ul className="flex flex-col gap-2">
                      {otros.map((s) => (
                        <li key={s.slug}>
                          <a
                            href={`/producto/${s.slug}/`}
                            className="flex items-center gap-4 bg-card p-2 pr-4 transition-colors duration-200 hover:bg-secondary"
                          >
                            <span className="size-14 shrink-0 p-1.5" style={{ background: s.fondo }}>
                              <img src={s.foto} alt="" width="56" height="56" className="size-full object-contain" />
                            </span>
                            <span className="flex-1 leading-tight">
                              <span className="block font-semibold">{s.nombre}</span>
                              <span className="text-chico">{s.precio}</span>
                            </span>
                            <ArrowRight size={20} aria-hidden="true" />
                          </a>
                        </li>
                      ))}
                    </ul>
                  </section>
                )}

                {lineas.length > 0 && (
                  <>
                    <div className="mt-auto flex flex-col gap-4">
                      <p className="flex items-baseline justify-between text-guia font-semibold">
                        <span>Productos</span>
                        <span>{cop(subtotal(lineas))}</span>
                      </p>
                      <a href="/pedido/" className="boton w-full">
                        Elegir el envío y pedir
                      </a>
                      <Drawer.Close className="boton w-full bg-secondary text-foreground">Seguir comprando</Drawer.Close>
                      {llevaAlcohol(lineas) && <p className="text-chico font-semibold">{leyendasAlcohol.join(' ')}</p>}
                      <p className="text-chico">El envío depende de tu municipio. {pago.enElCarrito}</p>
                    </div>
                  </>
                )}
              </Drawer.Content>
            </Drawer.Popup>
          </Drawer.Viewport>
        </Drawer.Portal>
      </Drawer.Root>
    </>
  );
}
