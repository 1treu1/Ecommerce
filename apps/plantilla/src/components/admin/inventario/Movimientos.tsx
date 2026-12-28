// Todo lo que entró, salió o se apartó, del más nuevo al más viejo.
import { useEffect, useState } from 'react';
import { MOTIVOS_AJUSTE, TIPOS_MOVIMIENTO, type MotivoAjuste, type TipoMovimiento } from '../../../modulos/inventario';
import { cuando, pedir, textoError } from '../api';
import { clave, type Presentacion } from './comunes';

interface Movimiento {
  id: number;
  t: number;
  slug: string;
  etiqueta: string;
  tipo: TipoMovimiento;
  d_existencias: number;
  d_reservado: number;
  lote: string | null;
  vence: string | null;
  pedido: string | null;
  motivo: MotivoAjuste | null;
  nota: string | null;
  nombre: string | null;
}

export function Movimientos({ lista, version }: { lista: Presentacion[]; version: number }) {
  const [p, setP] = useState('');
  const [dias, setDias] = useState(90);
  const [movs, setMovs] = useState<Movimiento[] | null>(null);
  const [error, setError] = useState('');
  const parametros = new URLSearchParams({ dias: String(dias), ...(p && { p }) }).toString();
  useEffect(() => {
    pedir<{ movimientos: Movimiento[] }>(`/admin/api/inventario/movimientos?${parametros}`).then(
      (r) => setMovs(r.movimientos),
      (e) => setError(textoError(e)),
    );
  }, [parametros, version]);
  const nombre = (m: Movimiento) => `${lista.find((x) => x.slug === m.slug)?.nombre ?? m.slug}, ${m.etiqueta}`;
  const cambio = (n: number) => (n > 0 ? `+${n}` : String(n));
  return (
    <section className="tarjeta ancha" aria-labelledby="titulo-movimientos">
      <h3 id="titulo-movimientos">Movimientos</h3>
      <div className="filtros-pedidos">
        <label>
          <span>Presentación</span>
          <select value={p} onChange={(e) => setP(e.target.value)}>
            <option value="">Todas</option>
            {lista
              .filter((x) => x.controlada)
              .map((x) => (
                <option key={clave(x)} value={clave(x)}>
                  {x.nombre}, {x.etiqueta}
                </option>
              ))}
          </select>
        </label>
        <label>
          <span>Desde</span>
          <select value={dias} onChange={(e) => setDias(Number(e.target.value))}>
            <option value={30}>30 días</option>
            <option value={90}>90 días</option>
            <option value={365}>Un año</option>
            <option value={3650}>Todo</option>
          </select>
        </label>
        <a className="boton-suave" href={`/admin/api/inventario/movimientos.csv?${parametros}`} download>
          Descargar CSV
        </a>
      </div>
      {error && (
        <p className="aviso" role="alert">
          {error}
        </p>
      )}
      {movs && !movs.length && <p className="vacio">Todavía no hay movimientos.</p>}
      {movs && movs.length > 0 && (
        <div className="desliza">
          <table className="lista">
            <caption className="sr-only">Movimientos del inventario, del más nuevo al más viejo</caption>
            <thead>
              <tr>
                <th scope="col">Cuándo</th>
                <th scope="col">Producto</th>
                <th scope="col">Movimiento</th>
                <th scope="col" className="num">
                  Hay
                </th>
                <th scope="col" className="num">
                  Apartado
                </th>
                <th scope="col">Lote</th>
                <th scope="col">Quién</th>
              </tr>
            </thead>
            <tbody>
              {movs.map((m) => (
                <tr key={m.id}>
                  <td>{cuando(m.t)}</td>
                  <th scope="row" className="nombre">
                    {nombre(m)}
                  </th>
                  <td>
                    {TIPOS_MOVIMIENTO[m.tipo]}
                    {m.motivo && m.tipo === 'ajuste' ? ` · ${MOTIVOS_AJUSTE[m.motivo]}` : ''}
                    {m.pedido && <small>Pedido {m.pedido}</small>}
                    {m.nota && <small>{m.nota}</small>}
                  </td>
                  <td className="num">{m.d_existencias ? cambio(m.d_existencias) : ''}</td>
                  <td className="num">{m.d_reservado ? cambio(m.d_reservado) : ''}</td>
                  <td>{m.lote ?? ''}</td>
                  <td>{m.nombre ?? ''}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
