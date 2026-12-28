// Cargar muchas entradas de una vez: se revisan aquí y solo se guardan si todas están bien.
import { useEffect, useMemo, useState } from 'react';
import { delPanel } from '../../../data/textos';
import { cop } from '../../../modulos/base';
import type { ProductoCatalogo } from '../../../modulos/carrito';
import { leerCsvInventario } from '../../../modulos/inventario';
import { dia } from '../api';
import type { Hacer } from './comunes';

export function CargarCsv({ hacer }: { hacer: Hacer }) {
  const [texto, setTexto] = useState('');
  const [catalogo, setCatalogo] = useState<ProductoCatalogo[] | null>(null);
  useEffect(() => {
    fetch('/catalogo.json', { cache: 'no-store' })
      .then((r) => r.json())
      .then(setCatalogo, () => setCatalogo([]));
  }, []);
  const leido = useMemo(() => (texto.trim() && catalogo ? leerCsvInventario(texto, catalogo) : null), [texto, catalogo]);
  return (
    <section className="tarjeta ancha" aria-labelledby="titulo-csv">
      <details>
        <summary>
          <h3 id="titulo-csv">Cargar varias entradas (CSV)</h3>
        </summary>
        <p className="nota">
          Para el conteo inicial o una entrada grande. Una fila por entrada: producto; presentación; cantidad; lote; vence; costo; nota. Lo mismo que sale de
          Excel con «Guardar como CSV». Ejemplo: <code>{delPanel.csv}</code>
        </p>
        <div className="formulario-panel">
          <label>
            <span>Archivo</span>
            <input type="file" accept=".csv,.txt,text/csv" onChange={async (e) => setTexto((await e.target.files?.[0]?.text()) ?? '')} />
          </label>
          <label>
            <span>O pega las filas aquí</span>
            <textarea rows={5} value={texto} onChange={(e) => setTexto(e.target.value)} />
          </label>
        </div>
        {leido && (
          <>
            {leido.errores.length > 0 && (
              <div className="aviso" role="alert">
                <strong>Corrige antes de guardar:</strong>
                <ul>
                  {leido.errores.map((x) => (
                    <li key={x}>{x}</li>
                  ))}
                </ul>
              </div>
            )}
            {leido.filas.length > 0 && (
              <div className="desliza">
                <table className="lista">
                  <caption className="sr-only">Lo que se va a guardar</caption>
                  <thead>
                    <tr>
                      <th scope="col">Fila</th>
                      <th scope="col">Producto</th>
                      <th scope="col" className="num">
                        Cantidad
                      </th>
                      <th scope="col">Lote</th>
                      <th scope="col">Vence</th>
                      <th scope="col" className="num">
                        Costo
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {leido.filas.map((x) => (
                      <tr key={x.fila}>
                        <td>{x.fila}</td>
                        <th scope="row" className="nombre">
                          {catalogo?.find((p) => p.slug === x.slug)?.nombre}, {x.etiqueta}
                        </th>
                        <td className="num">{x.cantidad}</td>
                        <td>{x.lote ?? '—'}</td>
                        <td>{x.vence ? dia(x.vence) : '—'}</td>
                        <td className="num">{x.costo !== null ? cop(x.costo) : '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <div className="acciones">
              <button
                type="button"
                className="boton-guardar"
                disabled={!leido.filas.length || leido.errores.length > 0}
                onClick={async () => {
                  const filas = leido.filas.map(({ fila: _fila, ...x }) => x);
                  if (
                    await hacer<{ guardadas: number; unidades: number }>(
                      'entradas',
                      { filas },
                      (r) => `Se guardaron ${r.guardadas} entradas (${r.unidades} unidades).`,
                    )
                  )
                    setTexto('');
                }}
              >
                Guardar {leido.filas.length} entrada{leido.filas.length === 1 ? '' : 's'}
              </button>
            </div>
          </>
        )}
      </details>
    </section>
  );
}
