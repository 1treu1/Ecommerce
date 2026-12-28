// Las fotos de la ficha de un producto (src/modulos/catalogo/servidor/fotos): subir las que haga falta, ordenarlas, ocultar las de
// los archivos y borrar las subidas.
import { useEffect, useId, useState } from 'react';
import { pedir, textoError } from '../api';
import { EditarFoto, SubirFoto, type Foto } from './FormulariosFoto';

interface Respuesta {
  slug: string;
  nombre: string;
  fondo: string;
  fotos: Foto[];
  ocultas: string[];
  permisos: Record<string, string>;
  r2: boolean;
}

export function FotosProducto({ slug, nombre }: { slug: string; nombre: string }) {
  const id = useId();
  const [datos, setDatos] = useState<Respuesta | null>(null);
  const [orden, setOrden] = useState<string[]>([]);
  const [ocultas, setOcultas] = useState<string[]>([]);
  const [msg, setMsg] = useState<{ tipo: 'ok' | 'error' | 'enviando'; texto: string } | null>(null);
  const [abierto, setAbierto] = useState(false);
  const [editando, setEditando] = useState<string | null>(null);

  const cargar = () =>
    pedir<Respuesta>(`/admin/api/fotos/${slug}`).then(
      (d) => {
        setDatos(d);
        setOrden(d.fotos.map((f) => f.id));
        setOcultas(d.ocultas);
      },
      (e) => setMsg({ tipo: 'error', texto: textoError(e) }),
    );
  useEffect(() => {
    cargar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug]);

  if (!datos)
    return (
      <div className="fotos-producto">
        <h3>Fotos de la ficha</h3>
        <p className="nota">{msg?.texto ?? 'Cargando…'}</p>
      </div>
    );

  const porId = Object.fromEntries(datos.fotos.map((f) => [f.id, f]));
  const sucio =
    JSON.stringify(orden) !== JSON.stringify(datos.fotos.map((f) => f.id)) || JSON.stringify([...ocultas].sort()) !== JSON.stringify([...datos.ocultas].sort());
  const mover = (i: number, paso: number) =>
    setOrden((o) => {
      const n = [...o];
      const j = i + paso;
      if (j < 0 || j >= n.length) return o;
      [n[i], n[j]] = [n[j], n[i]];
      return n;
    });
  const visibles = orden.filter((x) => !ocultas.includes(x));

  const guardarOrden = async () => {
    setMsg({ tipo: 'enviando', texto: 'Guardando…' });
    try {
      await pedir(`/admin/api/fotos/${slug}/orden`, { metodo: 'PUT', cuerpo: { orden, ocultas } });
      setMsg({ tipo: 'ok', texto: 'Orden guardado. La ficha lo muestra en menos de un minuto.' });
      cargar();
    } catch (e) {
      setMsg({ tipo: 'error', texto: textoError(e) });
    }
  };

  return (
    <div className="fotos-producto" aria-labelledby={`${id}-fotos`}>
      <h3 id={`${id}-fotos`}>Fotos de la ficha</h3>
      <p className="nota">La primera es la que se ve al abrir la ficha; las demás se pasan con el dedo o con las miniaturas. {visibles.length} a la vista.</p>
      <ol className="tira-fotos">
        {orden.map((fid, i) => {
          const f = porId[fid];
          if (!f) return null;
          const oculta = ocultas.includes(fid);
          return (
            <li key={fid} className={oculta ? 'oculta' : undefined}>
              <img src={f.miniatura} alt="" width="96" height="96" style={{ background: datos.fondo }} className={f.dibujo ? 'es-dibujo' : undefined} />
              <div className="datos-foto">
                <span className="alt">{f.alt}</span>
                <small>
                  {f.deArchivo ? (f.dibujo ? 'Dibujo de la marca' : 'De los archivos') : `Subida · ${f.permisoNombre ?? f.permiso} · ${f.origen}`}
                  {oculta ? ' · Oculta' : ''}
                </small>
                {f.pie && <small>Pie: {f.pie}</small>}
              </div>
              <div className="botones-foto">
                <button type="button" className="boton-suave" aria-label={`Subir la foto ${i + 1}`} disabled={i === 0} onClick={() => mover(i, -1)}>
                  ↑
                </button>
                <button
                  type="button"
                  className="boton-suave"
                  aria-label={`Bajar la foto ${i + 1}`}
                  disabled={i === orden.length - 1}
                  onClick={() => mover(i, 1)}
                >
                  ↓
                </button>
                {f.deArchivo ? (
                  <button type="button" className="boton-suave" onClick={() => setOcultas((o) => (oculta ? o.filter((x) => x !== fid) : [...o, fid]))}>
                    {oculta ? 'Mostrar' : 'Ocultar'}
                  </button>
                ) : (
                  <>
                    <button type="button" className="boton-suave" onClick={() => setEditando(editando === fid ? null : fid)}>
                      Editar
                    </button>
                    <button
                      type="button"
                      className="boton-suave"
                      onClick={async () => {
                        if (!confirm(`¿Borrar la foto «${f.alt}»? No se puede deshacer.`)) return;
                        try {
                          await pedir(`/admin/api/fotos/${slug}/${fid.replace(/^subida-/, '')}`, { metodo: 'DELETE' });
                          setMsg({ tipo: 'ok', texto: 'Foto borrada.' });
                          cargar();
                        } catch (e) {
                          setMsg({ tipo: 'error', texto: textoError(e) });
                        }
                      }}
                    >
                      Borrar
                    </button>
                  </>
                )}
              </div>
              {editando === fid && (
                <EditarFoto
                  slug={slug}
                  foto={f}
                  permisos={datos.permisos}
                  alListo={() => {
                    setEditando(null);
                    cargar();
                  }}
                />
              )}
            </li>
          );
        })}
      </ol>
      <div className="acciones">
        <button type="button" className="boton-guardar" disabled={!sucio || msg?.tipo === 'enviando'} onClick={guardarOrden}>
          Guardar el orden
        </button>
        {sucio && (
          <button
            type="button"
            className="boton-suave"
            onClick={() => {
              setOrden(datos.fotos.map((f) => f.id));
              setOcultas(datos.ocultas);
            }}
          >
            Descartar
          </button>
        )}
        <button type="button" className="boton-suave" onClick={() => setAbierto((x) => !x)} aria-expanded={abierto}>
          {abierto ? 'Cerrar' : 'Agregar una foto'}
        </button>
        <p className={`estado${msg?.tipo === 'error' ? ' mal' : ''}`} role="status" aria-live="polite">
          {msg?.texto}
        </p>
      </div>
      {abierto &&
        (datos.r2 ? (
          <SubirFoto
            slug={slug}
            nombre={nombre}
            permisos={datos.permisos}
            alListo={(texto) => {
              setAbierto(false);
              setMsg({ tipo: 'ok', texto });
              cargar();
            }}
          />
        ) : (
          <p className="aviso">Falta el depósito de fotos en Cloudflare (R2). Mira el README, «Fotos de producto».</p>
        ))}
    </div>
  );
}
