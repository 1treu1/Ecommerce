// La tabla de existencias: lo que hay, lo apartado y lo disponible de cada presentación, con sus lotes y su aviso.
import { useState } from 'react';
import { clave, numero, textoLote, type Hacer, type Presentacion } from './comunes';

const ESTADOS = {
  'sin-control': { texto: 'Sin control', clase: 'estado-cancelado' },
  bien: { texto: 'Hay', clase: 'estado-entregado' },
  bajo: { texto: 'Quedan pocas', clase: 'estado-nuevo' },
  agotado: { texto: 'Agotado', clase: 'inv-agotado' },
  negativo: { texto: 'Revisar', clase: 'inv-agotado' },
} as const;

export function Existencias({
  lista,
  puedeCambiar,
  umbralGeneral,
  hacer,
}: {
  lista: Presentacion[];
  puedeCambiar: boolean;
  umbralGeneral: number;
  hacer: Hacer;
}) {
  const [umbrales, setUmbrales] = useState<Record<string, string>>({});
  return (
    <div className="desliza">
      <table className="lista tabla-inventario">
        <caption className="sr-only">Existencias de cada presentación</caption>
        <thead>
          <tr>
            <th scope="col">Producto</th>
            <th scope="col" className="num">
              Hay
            </th>
            <th scope="col" className="num">
              Apartado
            </th>
            <th scope="col" className="num">
              Disponible
            </th>
            <th scope="col">Estado</th>
            <th scope="col">Lotes</th>
            <th scope="col">Aviso desde</th>
          </tr>
        </thead>
        <tbody>
          {lista.map((p) => {
            const k = clave(p);
            const e = ESTADOS[p.estado];
            return (
              <tr key={k} className={p.activa ? undefined : 'apagada'}>
                <th scope="row" className="nombre">
                  {p.nombre}, {p.etiqueta}
                  {p.controlada && !p.activa && <small>Dejó de controlarse: se vende con el «agotado» manual.</small>}
                </th>
                <td className="num">{p.controlada ? p.existencias : '—'}</td>
                <td className="num">{p.controlada ? p.reservado : '—'}</td>
                <td className="num">
                  <strong>{p.controlada ? p.disponible : '—'}</strong>
                </td>
                <td>
                  <span className={`etiqueta-estado ${e.clase}`}>{e.texto}</span>
                </td>
                <td>
                  {p.lotes.length ? (
                    <ul className="lotes">
                      {p.lotes.map((l) => (
                        <li key={l.lote ?? '-'}>{textoLote(l)}</li>
                      ))}
                    </ul>
                  ) : (
                    '—'
                  )}
                </td>
                <td>
                  {p.controlada && puedeCambiar ? (
                    <div className="acciones-fila">
                      <label className="sr-only" htmlFor={`umbral-${k}`}>
                        Avisar desde cuántas: {p.nombre}, {p.etiqueta}
                      </label>
                      <input
                        id={`umbral-${k}`}
                        className="campo-corto"
                        inputMode="numeric"
                        placeholder={String(umbralGeneral)}
                        value={umbrales[k] ?? (p.umbral === null ? '' : String(p.umbral))}
                        onChange={(ev) => setUmbrales({ ...umbrales, [k]: ev.target.value })}
                      />
                      <button
                        type="button"
                        className="boton-suave"
                        onClick={() =>
                          hacer(
                            'control',
                            { slug: p.slug, etiqueta: p.etiqueta, umbral: (umbrales[k] ?? '').trim() === '' ? null : numero(umbrales[k]) },
                            () => 'Aviso guardado.',
                          )
                        }
                      >
                        Guardar
                      </button>
                      <button
                        type="button"
                        className="boton-suave"
                        onClick={() => {
                          const apagar = p.activa;
                          if (apagar && !confirm(`¿Dejar de controlar ${p.nombre}, ${p.etiqueta}? La tienda la venderá con el «agotado» manual, sin tope.`))
                            return;
                          hacer('control', { slug: p.slug, etiqueta: p.etiqueta, activo: !apagar }, () =>
                            apagar ? 'Ya no se controla.' : 'Se controla otra vez.',
                          );
                        }}
                      >
                        {p.activa ? 'Dejar de controlar' : 'Volver a controlar'}
                      </button>
                    </div>
                  ) : p.controlada ? (
                    (p.umbral ?? umbralGeneral)
                  ) : (
                    '—'
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
