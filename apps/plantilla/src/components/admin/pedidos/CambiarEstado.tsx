// Pasar el pedido a otro estado, con lo que pide cada uno: la guía, el motivo, o si el producto volvió bien.
import { useState } from 'react';
import { ESTADOS, type Estado } from '../../../modulos/pedidos';
import type { Detalle, Guia, Hacer } from './comunes';
import { CamposGuia } from './Guia';

interface Props {
  p: Detalle;
  guia: Guia;
  setGuia: (g: Guia) => void;
  hacer: Hacer;
  /** Quedó en ese estado: es el momento de avisarle al cliente. */
  alCambiar: (a: Estado) => void;
}

export function CambiarEstado({ p, guia, setGuia, hacer, alCambiar }: Props) {
  const [nuevo, setNuevo] = useState<Estado | ''>('');
  const [nota, setNota] = useState('');
  const [volvio, setVolvio] = useState(false);
  return (
    <section className="tarjeta" aria-labelledby="cambiar-estado">
      <h3 id="cambiar-estado">Cambiar el estado</h3>
      <div className="segmentos" role="radiogroup" aria-label="Nuevo estado">
        {p.siguientes.map((e) => (
          <button key={e} type="button" role="radio" aria-checked={nuevo === e} onClick={() => setNuevo(e)}>
            {ESTADOS[e].nombre}
          </button>
        ))}
      </div>
      {nuevo && (
        <form
          className="formulario-panel"
          onSubmit={(ev) => {
            ev.preventDefault();
            const a = nuevo;
            hacer('estado', { a, nota, ...guia, volvio }, `Quedó en «${ESTADOS[a].nombre}».`, () => {
              setNuevo('');
              setNota('');
              setVolvio(false);
              alCambiar(a);
            });
          }}
        >
          {nuevo === 'enviado' && <CamposGuia guia={guia} setGuia={setGuia} />}
          {nuevo === 'devuelto' && (p.estado === 'enviado' || p.estado === 'entregado') && p.inventario?.movimientos.some((m) => m.tipo === 'salida') && (
            <label className="en-linea">
              <input type="checkbox" checked={volvio} onChange={(e) => setVolvio(e.target.checked)} />
              <span>El producto volvió a la bodega en buen estado: súmalo otra vez al inventario</span>
            </label>
          )}
          {nuevo === 'confirmado' && p.inventario && (
            <p className="nota">Al confirmarlo se aparta del inventario. Si no alcanza, el panel te dice qué falta y no lo confirma.</p>
          )}
          <label>
            <span>{nuevo === 'cancelado' ? 'Por qué se cancela (obligatorio)' : 'Nota (opcional)'}</span>
            <textarea rows={2} value={nota} onChange={(e) => setNota(e.target.value)} maxLength={500} required={nuevo === 'cancelado'} />
          </label>
          <div className="acciones">
            <button type="submit" className="boton-guardar">
              Pasar a «{ESTADOS[nuevo].nombre}»
            </button>
            <button type="button" className="boton-suave" onClick={() => setNuevo('')}>
              Cancelar
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
