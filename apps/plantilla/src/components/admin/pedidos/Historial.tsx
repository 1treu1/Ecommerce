// Todo lo que le ha pasado al pedido y las notas del equipo.
import { useState } from 'react';
import { ESTADOS, type Estado } from '../../../modulos/pedidos';
import { cuando } from '../api';
import type { Detalle, Hacer } from './comunes';

export function Historial({ p, hacer }: { p: Detalle; hacer: Hacer }) {
  const [notaInterna, setNotaInterna] = useState('');
  return (
    <section className="tarjeta" aria-labelledby="historial-pedido">
      <h3 id="historial-pedido">Historial y notas</h3>
      <ol className="historial-pedido">
        {p.historial.map((h, i) => (
          <li key={i} className={h.interna ? 'interna' : undefined}>
            <time>{cuando(h.t)}</time> <strong>{h.nombre ?? 'Sistema'}</strong>
            {h.a && (
              <span>
                {' '}
                · {h.de ? `${ESTADOS[h.de as Estado]?.nombre ?? h.de} → ` : ''}
                {ESTADOS[h.a as Estado]?.nombre ?? h.a}
              </span>
            )}
            {h.nota && <span className="nota-historial">{h.nota}</span>}
          </li>
        ))}
      </ol>
      <form
        className="formulario-panel"
        onSubmit={(e) => {
          e.preventDefault();
          hacer('nota', { nota: notaInterna }, 'Nota guardada.', () => setNotaInterna(''));
        }}
      >
        <label>
          <span>Nota para el equipo (el cliente no la ve)</span>
          <textarea rows={2} value={notaInterna} onChange={(e) => setNotaInterna(e.target.value)} maxLength={1000} required />
        </label>
        <div className="acciones">
          <button type="submit" className="boton-suave">
            Guardar la nota
          </button>
        </div>
      </form>
    </section>
  );
}
