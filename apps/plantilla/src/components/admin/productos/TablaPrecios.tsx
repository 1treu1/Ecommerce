// El precio de hoy y el «agotada» de cada presentación.
import type { Dispatch, SetStateAction } from 'react';
import { cop } from '../../../modulos/base';
import type { ProductoCatalogo } from '../../../modulos/carrito';
import { leerPrecio, miles, type Borrador } from './borrador';

export function TablaPrecios({ id, base, b, setB }: { id: string; base: ProductoCatalogo; b: Borrador; setB: Dispatch<SetStateAction<Borrador>> }) {
  const cambiarPrecio = (etiqueta: string, texto: string) => setB((x) => ({ ...x, precios: { ...x.precios, [etiqueta]: texto } }));
  const ordenar = (lista: string[]) => base.presentaciones.map((x) => x.etiqueta).filter((e) => lista.includes(e));

  return (
    <table className={`lista precios${b.disponible ? '' : ' apagada'}`}>
      <caption className="sr-only">Precios de {base.nombre} por presentación</caption>
      <colgroup>
        <col />
        <col className="col-precio" />
        <col className="col-agotada" />
      </colgroup>
      <thead>
        <tr>
          <th scope="col">Presentación</th>
          <th scope="col">Precio de hoy</th>
          <th scope="col" className="centro">
            Agotada
          </th>
        </tr>
      </thead>
      <tbody>
        {base.presentaciones.map((x) => {
          const n = leerPrecio(b.precios[x.etiqueta] ?? '');
          const salto = Number.isFinite(n) ? (n - x.precio) / x.precio : 0;
          const agotada = b.agotadas.includes(x.etiqueta);
          return (
            <tr key={x.etiqueta}>
              <th scope="row">
                {x.etiqueta}
                <small className="en-archivos">En los archivos: {cop(x.precio)}</small>
              </th>
              <td>
                <label className="campo-precio">
                  <span aria-hidden="true">$</span>
                  <input
                    type="text"
                    inputMode="numeric"
                    autoComplete="off"
                    aria-label={`Precio de hoy, ${x.etiqueta}`}
                    aria-describedby={Math.abs(salto) > 0.5 ? `${id}-${x.contenido}-ojo` : undefined}
                    value={b.precios[x.etiqueta] ?? ''}
                    onChange={(e) => cambiarPrecio(x.etiqueta, e.target.value)}
                    onBlur={(e) => {
                      const v = leerPrecio(e.target.value);
                      if (Number.isFinite(v)) cambiarPrecio(x.etiqueta, miles.format(v));
                    }}
                  />
                </label>
                {Math.abs(salto) > 0.5 && (
                  <small className="ojo" id={`${id}-${x.contenido}-ojo`}>
                    Revisa: {Math.round(Math.abs(salto) * 100)} % {salto > 0 ? 'más' : 'menos'} que en los archivos
                  </small>
                )}
              </td>
              <td className="centro">
                <input
                  type="checkbox"
                  className="marca"
                  aria-label={`${x.etiqueta} agotada`}
                  checked={agotada}
                  onChange={(e) =>
                    setB((y) => ({
                      ...y,
                      agotadas: ordenar(e.target.checked ? [...y.agotadas, x.etiqueta] : y.agotadas.filter((z) => z !== x.etiqueta)),
                    }))
                  }
                />
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
