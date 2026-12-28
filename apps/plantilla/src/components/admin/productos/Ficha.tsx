// Un producto en el panel: si se puede pedir, sus precios, cómo se verá en la tienda y, si el módulo está encendido, sus fotos.
import { useEffect, useId, useState } from 'react';
import type { ProductoCatalogo } from '../../../modulos/carrito';
import { aplicar, listaPrecios, textoDesde, type Ajuste } from '../../../modulos/catalogo';
import { negocio } from '../../../negocio';
import { cuando } from '../api';
import { borradorDe, igual, paraGuardar, type Borrador } from './borrador';
import { FotosProducto } from './FotosProducto';
import { TablaPrecios } from './TablaPrecios';

export interface Fila {
  base: ProductoCatalogo;
  ajuste: Ajuste | null;
  hoy: ProductoCatalogo;
  actualizado: number | null;
}

export type Respuesta = { cambios: string[]; ajuste: Ajuste | null; hoy: ProductoCatalogo; actualizado: number | null };

export function Ficha({ fila, puedeCambiar, onGuardado }: { fila: Fila; puedeCambiar: boolean; onGuardado: (r: Respuesta) => void }) {
  const { base } = fila;
  const id = useId();
  const guardado = borradorDe(base, fila.ajuste);
  const [b, setB] = useState<Borrador>(guardado);
  const [estado, setEstado] = useState<{ tipo: 'ok' | 'error' | 'enviando'; texto: string } | null>(null);

  // Si lo guardado cambia (al guardar o volver a los archivos), el formulario arranca de ahí.
  const claveGuardado = JSON.stringify(fila.ajuste);
  useEffect(() => {
    setB(borradorDe(base, fila.ajuste));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [claveGuardado]);

  const sucio = !igual(paraGuardar(base, b), paraGuardar(base, guardado));
  const listo = paraGuardar(base, b);
  const vista = 'entrada' in listo ? aplicar(base, listo.entrada) : null;
  const todasAgotadas = b.agotadas.length === base.presentaciones.length;
  const enviando = estado?.tipo === 'enviando';

  async function enviar(metodo: 'PUT' | 'DELETE') {
    let cuerpo: string | undefined;
    if (metodo === 'PUT') {
      if ('error' in listo) return setEstado({ tipo: 'error', texto: listo.error });
      cuerpo = JSON.stringify(listo.entrada);
    }
    setEstado({ tipo: 'enviando', texto: 'Guardando…' });
    try {
      const r = await fetch(`/admin/api/productos/${base.slug}`, {
        method: metodo,
        headers: cuerpo ? { 'Content-Type': 'application/json' } : undefined,
        body: cuerpo,
      });
      if (r.status === 401) return location.reload();
      const j = await r.json();
      if (!r.ok) throw new Error(j.error ?? `Error ${r.status}`);
      onGuardado(j);
      setB(borradorDe(base, j.ajuste));
      setEstado({
        tipo: 'ok',
        texto: j.cambios.length ? 'Guardado. La tienda lo muestra en menos de un minuto.' : 'No había nada distinto que guardar.',
      });
    } catch (e) {
      setEstado({ tipo: 'error', texto: `No se guardó: ${String((e as Error)?.message ?? e)}` });
    }
  }

  return (
    <section className="tarjeta ficha" aria-labelledby={`${id}-nombre`}>
      <div className="ficha-cabeza">
        <img src={base.foto} alt="" width="56" height="56" style={{ background: base.fondo }} />
        <div>
          <h2 id={`${id}-nombre`}>{base.nombre}</h2>
          <p className="nota">
            <a href={`/producto/${base.slug}/`} target="_blank" rel="noopener">
              Ver en la tienda
            </a>
            {fila.actualizado ? ` · Cambiado el ${cuando(fila.actualizado)}` : ' · Como en los archivos'}
          </p>
        </div>
        <div className="segmentos" role="radiogroup" aria-label={`¿Se puede pedir ${base.nombre}?`}>
          {[
            { valor: true, nombre: 'Disponible' },
            { valor: false, nombre: 'Agotado' },
          ].map((o) => (
            <button
              key={String(o.valor)}
              type="button"
              role="radio"
              aria-checked={b.disponible === o.valor}
              onClick={() => setB((x) => ({ ...x, disponible: o.valor }))}
            >
              {o.nombre}
            </button>
          ))}
        </div>
      </div>

      <fieldset disabled={!puedeCambiar} className="sin-marco">
        <TablaPrecios id={id} base={base} b={b} setB={setB} />

        <p className="nota vista-previa">
          <span>En la tienda se verá:</span> <strong>{vista ? textoDesde(vista) : '—'}</strong>
          {vista?.disponible && vista.presentaciones.length > 1 && <span> ({listaPrecios(vista)})</span>}
        </p>
        {!b.disponible && <p className="nota">Mientras esté agotado, nadie puede agregarlo al carrito.</p>}
        {b.disponible && todasAgotadas && <p className="nota">Con todas las presentaciones agotadas, el producto queda agotado.</p>}
      </fieldset>
      {puedeCambiar && (
        <div className="acciones">
          <button type="button" className="boton-guardar" disabled={!sucio || enviando} onClick={() => enviar('PUT')}>
            Guardar
          </button>
          <button
            type="button"
            className="boton-suave"
            disabled={!sucio || enviando}
            onClick={() => {
              setB(guardado);
              setEstado(null);
            }}
          >
            Descartar
          </button>
          {fila.ajuste && (
            <button type="button" className="boton-suave" disabled={enviando} onClick={() => enviar('DELETE')}>
              Volver a lo de los archivos
            </button>
          )}
          <p className={`estado${estado?.tipo === 'error' ? ' mal' : ''}`} role="status" aria-live="polite">
            {sucio && estado?.tipo === 'ok' ? 'Hay cambios sin guardar.' : (estado?.texto ?? (sucio ? 'Hay cambios sin guardar.' : ''))}
          </p>
        </div>
      )}
      {puedeCambiar && negocio.modulos.fotosDesdeElPanel && <FotosProducto slug={base.slug} nombre={base.nombre} />}
    </section>
  );
}
