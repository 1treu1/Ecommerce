// El pago que acordaron por WhatsApp: se registra aquí.
import { useState } from 'react';
import { cop } from '../../../modulos/base';
import { cuando } from '../api';
import type { Detalle, Hacer } from './comunes';

export function Pago({ p, hacer }: { p: Detalle; hacer: Hacer }) {
  const [pago, setPago] = useState({ medio: '', valor: '', referencia: '' });
  return (
    <section className="tarjeta" aria-labelledby="pago">
      <h3 id="pago">Pago</h3>
      {p.pago_valor ? (
        <p>
          {cop(p.pago_valor)} por {p.pago_medio}
          {p.pago_referencia ? ` (ref. ${p.pago_referencia})` : ''}, registrado el {cuando(p.pago_t!)}.
        </p>
      ) : (
        <p className="nota">Todavía no hay pago registrado.</p>
      )}
      <form
        className="formulario-panel"
        onSubmit={(e) => {
          e.preventDefault();
          hacer('pago', { medio: pago.medio, valor: Number(pago.valor.replace(/\D/g, '')), referencia: pago.referencia }, 'Pago registrado.', () =>
            setPago({ medio: '', valor: '', referencia: '' }),
          );
        }}
      >
        <div className="fila-campos">
          <label>
            <span>Medio</span>
            <input list="medios-pago" value={pago.medio} onChange={(e) => setPago({ ...pago, medio: e.target.value })} required maxLength={40} />
          </label>
          <label>
            <span>Valor</span>
            <input inputMode="numeric" value={pago.valor} onChange={(e) => setPago({ ...pago, valor: e.target.value })} required />
          </label>
        </div>
        <label>
          <span>Referencia o comprobante (opcional)</span>
          <input value={pago.referencia} onChange={(e) => setPago({ ...pago, referencia: e.target.value })} maxLength={80} />
        </label>
        <datalist id="medios-pago">
          <option value="Nequi" />
          <option value="Daviplata" />
          <option value="Transferencia Bancolombia" />
          <option value="Efectivo" />
        </datalist>
        <div className="acciones">
          <button type="submit" className="boton-guardar">
            {p.pago_valor ? 'Cambiar el pago' : 'Registrar el pago'}
          </button>
        </div>
      </form>
    </section>
  );
}
