import { $carrito } from '../../lib/estado';
import { cambiar, type Linea } from '../../lib/carrito';
import { cop } from '../../lib/dinero';
import Cantidad from './Cantidad';

/** Los productos que lleva el cliente, con su foto, su precio y cuántos son. */
export default function Lineas({ lineas }: { lineas: Linea[] }) {
  return (
    <ul className="flex flex-col gap-6">
      {lineas.map((l) => (
        <li key={l.slug + l.unidades} className="grid grid-cols-[5.5rem_1fr] gap-4">
          <a href={`/producto/${l.slug}/`} className="aspect-square p-1" style={{ background: l.fondo }}>
            <img src={l.foto} alt="" width="88" height="88" className="size-full object-cover" />
          </a>
          <div className="flex flex-col justify-between gap-2">
            <div className="flex items-start justify-between gap-4 leading-tight">
              <p>
                <a href={`/producto/${l.slug}/`} className="font-semibold">
                  {l.nombre}
                </a>
                {l.unidades > 1 && <span className="block pt-1 text-chico">Pack de {l.unidades}</span>}
              </p>
              <p className="font-semibold">{cop(l.precio * l.cantidad)}</p>
            </div>
            <Cantidad
              valor={l.cantidad}
              nombre={l.nombre}
              alCambiar={(n) => $carrito.set(cambiar($carrito.get(), l.slug, l.unidades, n))}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}
