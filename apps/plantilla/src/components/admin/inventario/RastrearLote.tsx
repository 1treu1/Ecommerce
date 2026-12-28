// Quién llevó un lote, por si hay que retirarlo.
import { useState } from 'react';
import { celularLegible, cuando, pedir, textoError } from '../api';
import { clave, ElegirPresentacion, separar, type Presentacion } from './comunes';

interface PedidoDeLote {
  numero: string;
  cantidad: number;
  salio: number;
  estado: string | null;
  nombre: string | null;
  celular: string | null;
  municipio: string | null;
  departamento: string | null;
  anonimizado: number | null;
}

export function RastrearLote({ lista }: { lista: Presentacion[] }) {
  const [p, setP] = useState('');
  const [lote, setLote] = useState('');
  const [pedidos, setPedidos] = useState<PedidoDeLote[] | null>(null);
  const [error, setError] = useState('');
  const elegida = lista.find((x) => clave(x) === p);
  return (
    <section className="tarjeta ancha" aria-labelledby="titulo-lote">
      <h3 id="titulo-lote">¿Quién llevó este lote?</h3>
      <p className="nota">Si hay que retirar un lote, aquí salen los pedidos que lo llevaron, para avisarles.</p>
      <form
        className="filtros-pedidos"
        onSubmit={async (ev) => {
          ev.preventDefault();
          setError('');
          const { slug, etiqueta } = separar(p);
          try {
            const r = await pedir<{ pedidos: PedidoDeLote[] }>(`/admin/api/inventario/lote?${new URLSearchParams({ slug, etiqueta, lote })}`);
            setPedidos(r.pedidos);
          } catch (e) {
            setError(textoError(e));
          }
        }}
      >
        <label>
          <span>Presentación</span>
          <ElegirPresentacion
            id="lote-p"
            lista={lista}
            valor={p}
            alCambiar={(v) => {
              setP(v);
              setLote('');
              setPedidos(null);
            }}
          />
        </label>
        <label>
          <span>Lote</span>
          <select value={lote} onChange={(e) => setLote(e.target.value)} required>
            <option value="">Elige…</option>
            {elegida?.lotes
              .filter((l) => l.lote)
              .map((l) => (
                <option key={l.lote} value={l.lote!}>
                  {l.lote}
                </option>
              ))}
          </select>
        </label>
        <button type="submit" className="boton-suave">
          Buscar
        </button>
      </form>
      {error && (
        <p className="aviso" role="alert">
          {error}
        </p>
      )}
      {pedidos && !pedidos.length && <p className="vacio">Ningún pedido ha salido con ese lote.</p>}
      {pedidos && pedidos.length > 0 && (
        <div className="desliza">
          <table className="lista">
            <thead>
              <tr>
                <th scope="col">Pedido</th>
                <th scope="col">Salió</th>
                <th scope="col" className="num">
                  Cantidad
                </th>
                <th scope="col">Cliente</th>
                <th scope="col">Municipio</th>
              </tr>
            </thead>
            <tbody>
              {pedidos.map((x) => (
                <tr key={x.numero}>
                  <th scope="row" className="nombre">
                    {x.numero}
                  </th>
                  <td>{cuando(x.salio)}</td>
                  <td className="num">{x.cantidad}</td>
                  <td>{x.anonimizado ? 'Anonimizado' : `${x.nombre ?? '—'} · ${celularLegible(x.celular)}`}</td>
                  <td>{x.municipio ? `${x.municipio}, ${x.departamento}` : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
