import { $carrito } from '../../modulos/carrito/navegador';
import { cambiar, type Linea } from '../../modulos/carrito';
import { cop } from '../../modulos/base';
import Cantidad from './Cantidad';

/** Los productos que lleva el cliente, con su dibujo, su tamaño, su precio y cuántos son. */
export default function Lineas({ lineas }: { lineas: Linea[] }) {
  return (
    <ul className="flex flex-col gap-6">
      {lineas.map((l) => (
        <li key={l.slug + l.presentacion} className="grid grid-cols-[5.5rem_1fr] gap-4">
          <a href={`/producto/${l.slug}/`} className="aspect-square p-2" style={{ background: l.fondo }}>
            <img src={l.foto} alt="" width="88" height="88" className="size-full object-contain" />
          </a>
          <div className="@container flex flex-col justify-between gap-2">
            {/* En una columna angosta (el celular) el precio va debajo del nombre, en todas las filas por igual:
                al lado, un nombre largo se partía en cuatro renglones. */}
            <div className="flex flex-col items-start gap-1 leading-tight @min-[17rem]:flex-row @min-[17rem]:justify-between @min-[17rem]:gap-4">
              <p>
                <a href={`/producto/${l.slug}/`} className="font-semibold">
                  {l.nombre}
                </a>
                <span className="block pt-1 text-chico">
                  {l.presentacion}
                  {l.conservacion === 'congelado' && ', viaja congelada'}
                </span>
              </p>
              <p className="font-semibold">{cop(l.precio * l.cantidad)}</p>
            </div>
            <Cantidad
              valor={l.cantidad}
              nombre={`${l.nombre}, ${l.presentacion}`}
              alCambiar={(n) => $carrito.set(cambiar($carrito.get(), l.slug, l.presentacion, n))}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}
