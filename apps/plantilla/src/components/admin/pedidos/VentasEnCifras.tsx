// Las ventas de los últimos días: cifras, lo más vendido y a dónde va.
import { useEffect, useState } from 'react';
import { cop } from '../../../modulos/base';
import { pedir, textoError } from '../api';

interface Ventas {
  dias: number;
  pedidos: number;
  ventas: number;
  valor: number;
  cancelados: number;
  ticket: number;
  sesiones: number;
  porProducto: { producto: string; unidades: number; valor: number }[];
  porMunicipio: { municipio: string; pedidos: number; valor: number }[];
}

export function VentasEnCifras({ dias }: { dias: number }) {
  const [v, setV] = useState<Ventas | null>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    pedir<Ventas>(`/admin/api/ventas?dias=${dias}`).then(setV, (e) => setError(textoError(e)));
  }, [dias]);
  if (error) return <p className="aviso">{error}</p>;
  if (!v) return null;
  const conversion = v.sesiones ? Math.round((v.pedidos / v.sesiones) * 1000) / 10 : 0;
  return (
    <section className="tarjeta ancha" aria-labelledby="titulo-ventas">
      <h2 id="titulo-ventas">Ventas en {dias} días</h2>
      <p className="nota">Cuenta como venta un pedido pagado, en preparación, enviado o entregado. Sin pedidos de prueba.</p>
      <div className="cifras">
        <div className="cifra">
          <span className="valor">{v.pedidos}</span>
          <span className="nombre">Pedidos</span>
        </div>
        <div className="cifra">
          <span className="valor">{v.ventas}</span>
          <span className="nombre">Ventas</span>
        </div>
        <div className="cifra">
          <span className="valor">{cop(v.valor)}</span>
          <span className="nombre">Vendido</span>
        </div>
        <div className="cifra">
          <span className="valor">{v.ticket ? cop(v.ticket) : '—'}</span>
          <span className="nombre">Por venta</span>
        </div>
        <div className="cifra">
          <span className="valor">{conversion} %</span>
          <span className="nombre">Visitas que piden</span>
        </div>
        <div className="cifra">
          <span className="valor">{v.cancelados}</span>
          <span className="nombre">Cancelados</span>
        </div>
      </div>
      {(v.porProducto.length > 0 || v.porMunicipio.length > 0) && (
        <div className="dos">
          <div className="columna">
            <h3>Lo más vendido</h3>
            <table className="lista">
              <thead>
                <tr>
                  <th scope="col">Producto</th>
                  <th scope="col" className="num">
                    Unidades
                  </th>
                  <th scope="col" className="num">
                    Valor
                  </th>
                </tr>
              </thead>
              <tbody>
                {v.porProducto.map((p) => (
                  <tr key={p.producto}>
                    <th scope="row" className="nombre">
                      {p.producto}
                    </th>
                    <td className="num">{p.unidades}</td>
                    <td className="num">{cop(p.valor)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="columna">
            <h3>A dónde van</h3>
            <table className="lista">
              <thead>
                <tr>
                  <th scope="col">Municipio</th>
                  <th scope="col" className="num">
                    Pedidos
                  </th>
                  <th scope="col" className="num">
                    Vendido
                  </th>
                </tr>
              </thead>
              <tbody>
                {v.porMunicipio.map((m) => (
                  <tr key={m.municipio}>
                    <th scope="row" className="nombre">
                      {m.municipio}
                    </th>
                    <td className="num">{m.pedidos}</td>
                    <td className="num">{cop(m.valor)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}
