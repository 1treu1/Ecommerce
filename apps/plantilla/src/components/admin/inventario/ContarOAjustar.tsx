// El formulario para contar lo que hay o para sacar una merma, un daño u otro ajuste.
import { useState } from 'react';
import { MOTIVOS_AJUSTE, type MotivoAjuste } from '../../../modulos/inventario';
import { clave, ElegirPresentacion, numero, separar, type Hacer, type Presentacion } from './comunes';

export function ContarOAjustar({ lista, conLotes, hacer }: { lista: Presentacion[]; conLotes: boolean; hacer: Hacer }) {
  const [modo, setModo] = useState<'conteo' | 'ajuste'>('conteo');
  const vacio = { p: '', lote: '', vence: '', contado: '', cantidad: '', sentido: 'sale' as 'sale' | 'entra', motivo: 'merma' as MotivoAjuste, nota: '' };
  const [f, setF] = useState(vacio);
  const elegida = lista.find((x) => clave(x) === f.p);
  const lotesDe = elegida?.lotes.filter((l) => l.lote) ?? [];
  const enSistema = !elegida ? 0 : f.lote ? (elegida.lotes.find((l) => l.lote === f.lote)?.cantidad ?? 0) : elegida.existencias;
  const diferencia = f.contado.trim() === '' ? null : numero(f.contado) - enSistema;

  return (
    <section className="tarjeta" aria-labelledby="titulo-contar">
      <h3 id="titulo-contar">Contar o ajustar</h3>
      <div className="segmentos" role="radiogroup" aria-label="Qué vas a hacer">
        <button type="button" role="radio" aria-checked={modo === 'conteo'} onClick={() => setModo('conteo')}>
          Conteo
        </button>
        <button type="button" role="radio" aria-checked={modo === 'ajuste'} onClick={() => setModo('ajuste')}>
          Merma, daño u otro
        </button>
      </div>
      <form
        className="formulario-panel"
        onSubmit={async (ev) => {
          ev.preventDefault();
          const { slug, etiqueta } = separar(f.p);
          const ok =
            modo === 'conteo'
              ? await hacer<{ diferencia: number; inicial?: boolean }>(
                  'conteo',
                  { slug, etiqueta, contado: numero(f.contado), lote: f.lote, vence: f.vence, nota: f.nota },
                  (r) =>
                    r.inicial
                      ? 'Conteo inicial guardado: desde ahora se controla.'
                      : r.diferencia === 0
                        ? 'Cuadra: no hubo que ajustar.'
                        : `Se registró una diferencia de ${r.diferencia > 0 ? '+' : ''}${r.diferencia}.`,
                )
              : await hacer(
                  'ajuste',
                  { slug, etiqueta, cantidad: (f.sentido === 'sale' ? -1 : 1) * numero(f.cantidad), motivo: f.motivo, lote: f.lote, nota: f.nota },
                  () => 'Ajuste guardado.',
                );
          if (ok) setF(vacio);
        }}
      >
        <label>
          <span>Producto y presentación</span>
          <ElegirPresentacion
            id="contar-p"
            lista={modo === 'ajuste' ? lista.filter((x) => x.controlada) : lista}
            valor={f.p}
            alCambiar={(p) => setF({ ...f, p, lote: '' })}
          />
        </label>
        {conLotes && (
          <label>
            <span>Lote {modo === 'conteo' && elegida?.controlada ? '(vacío: toda la presentación)' : '(opcional)'}</span>
            <input list="lotes-contar" value={f.lote} onChange={(e) => setF({ ...f, lote: e.target.value })} maxLength={40} />
            <datalist id="lotes-contar">
              {lotesDe.map((l) => (
                <option key={l.lote} value={l.lote!} />
              ))}
            </datalist>
          </label>
        )}
        {modo === 'conteo' ? (
          <>
            <label>
              <span>Cuántas contaste</span>
              <input inputMode="numeric" value={f.contado} onChange={(e) => setF({ ...f, contado: e.target.value })} required />
            </label>
            {elegida && !elegida.controlada && conLotes && (
              <label>
                <span>Vence (opcional)</span>
                <input type="date" value={f.vence} onChange={(e) => setF({ ...f, vence: e.target.value })} />
              </label>
            )}
            {elegida && (
              <p className="nota">
                {!elegida.controlada
                  ? 'Es el conteo inicial: desde aquí esta presentación se controla. Con 0, la tienda la muestra agotada.'
                  : diferencia === null
                    ? `En el sistema hay ${enSistema}${f.lote ? ` del lote ${f.lote}` : ''}.`
                    : diferencia === 0
                      ? 'Cuadra con el sistema.'
                      : `En el sistema hay ${enSistema}: se registra una diferencia de ${diferencia > 0 ? '+' : ''}${diferencia}.`}
              </p>
            )}
          </>
        ) : (
          <>
            <div className="fila-campos">
              <label>
                <span>¿Sale o entra?</span>
                <select value={f.sentido} onChange={(e) => setF({ ...f, sentido: e.target.value as 'sale' | 'entra' })}>
                  <option value="sale">Sale</option>
                  <option value="entra">Entra</option>
                </select>
              </label>
              <label>
                <span>Cantidad</span>
                <input inputMode="numeric" value={f.cantidad} onChange={(e) => setF({ ...f, cantidad: e.target.value })} required />
              </label>
            </div>
            <label>
              <span>Motivo</span>
              <select value={f.motivo} onChange={(e) => setF({ ...f, motivo: e.target.value as MotivoAjuste })}>
                {(Object.keys(MOTIVOS_AJUSTE) as MotivoAjuste[])
                  .filter((m) => m !== 'conteo')
                  .map((m) => (
                    <option key={m} value={m}>
                      {MOTIVOS_AJUSTE[m]}
                    </option>
                  ))}
              </select>
            </label>
            {f.sentido === 'sale' && conLotes && !f.lote && <p className="nota">Sin lote, sale del que vence primero.</p>}
          </>
        )}
        <label>
          <span>Nota {modo === 'ajuste' && f.motivo === 'otro' ? '(obligatoria con «Otro»)' : '(opcional)'}</span>
          <input value={f.nota} onChange={(e) => setF({ ...f, nota: e.target.value })} maxLength={200} required={modo === 'ajuste' && f.motivo === 'otro'} />
        </label>
        <div className="acciones">
          <button type="submit" className="boton-guardar">
            {modo === 'conteo' ? 'Guardar el conteo' : 'Guardar el ajuste'}
          </button>
        </div>
      </form>
    </section>
  );
}
