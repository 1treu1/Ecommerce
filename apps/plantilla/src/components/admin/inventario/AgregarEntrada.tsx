// El formulario de lo que llega a la bodega.
import { useState } from 'react';
import { ElegirPresentacion, numero, separar, type Hacer, type Presentacion } from './comunes';

export function AgregarEntrada({ lista, conLotes, hacer }: { lista: Presentacion[]; conLotes: boolean; hacer: Hacer }) {
  const vacio = { p: '', cantidad: '', lote: '', vence: '', costo: '', nota: '' };
  const [f, setF] = useState(vacio);
  return (
    <section className="tarjeta" aria-labelledby="titulo-entrada">
      <h3 id="titulo-entrada">Agregar inventario</h3>
      <p className="nota">Lo que llega a la bodega: lo que produces o lo que compras.</p>
      <form
        className="formulario-panel"
        onSubmit={async (ev) => {
          ev.preventDefault();
          const { slug, etiqueta } = separar(f.p);
          const fila = { slug, etiqueta, cantidad: numero(f.cantidad), lote: f.lote, vence: f.vence, costo: f.costo ? numero(f.costo) : null, nota: f.nota };
          if (await hacer<{ unidades: number }>('entradas', { filas: [fila] }, (r) => `Entraron ${r.unidades}.`)) setF(vacio);
        }}
      >
        <label>
          <span>Producto y presentación</span>
          <ElegirPresentacion id="entrada-p" lista={lista} valor={f.p} alCambiar={(p) => setF({ ...f, p })} />
        </label>
        <label>
          <span>Cantidad</span>
          <input inputMode="numeric" value={f.cantidad} onChange={(e) => setF({ ...f, cantidad: e.target.value })} required />
        </label>
        {conLotes && (
          <div className="fila-campos">
            <label>
              <span>Lote (opcional)</span>
              <input value={f.lote} onChange={(e) => setF({ ...f, lote: e.target.value })} maxLength={40} />
            </label>
            <label>
              <span>Vence (opcional)</span>
              <input type="date" value={f.vence} onChange={(e) => setF({ ...f, vence: e.target.value })} />
            </label>
          </div>
        )}
        <label>
          <span>Costo por unidad (opcional; no sale en la tienda)</span>
          <input inputMode="numeric" value={f.costo} onChange={(e) => setF({ ...f, costo: e.target.value })} />
        </label>
        <label>
          <span>Nota (opcional)</span>
          <input value={f.nota} onChange={(e) => setF({ ...f, nota: e.target.value })} maxLength={200} />
        </label>
        <div className="acciones">
          <button type="submit" className="boton-guardar">
            Agregar
          </button>
        </div>
      </form>
    </section>
  );
}
