// Los derechos de cada persona sobre sus datos (Ley 1581 de 2012): buscar todo lo que la tienda tiene de un
// celular, entregárselo en un archivo, corregirlo, dejar de mandarle promociones y anonimizar sus datos.
import { useState } from 'react';
import { cop } from '../../modulos/base';
import { ESTADOS, type Estado } from '../../modulos/pedidos';
import { negocio } from '../../negocio';
import { celularLegible, cuando, pedir, textoError } from './api';

interface Resultado {
  celular: string;
  reclamoEnTramite: string | null;
  pedidos: { numero: string; creado: number; estado: Estado; nombre: string; municipio: string; total: number; promociones: number; anonimizado: number }[];
  solicitudes: { radicado: string; t: number; tipo: string; estado: string }[];
  consentimientos: { id: number; t: number; origen: string; referencia: string; documento: string; version: string | null; acepto: number; valido: boolean }[];
}

/** Con las promociones apagadas en la ficha, el panel no las nombra. */
const { promociones } = negocio.modulos;

export function DatosPersonales() {
  const [celular, setCelular] = useState('');
  const [r, setR] = useState<Resultado | null>(null);
  const [msg, setMsg] = useState<{ tipo: 'ok' | 'error'; texto: string } | null>(null);
  const [motivo, setMotivo] = useState('');
  const [confirmar, setConfirmar] = useState(false);
  const [corregido, setCorregido] = useState({ nombre: '', celular: '', motivo: '' });

  const buscar = async (c = celular) => {
    setMsg(null);
    try {
      setR(await pedir<Resultado>(`/admin/api/datos?celular=${encodeURIComponent(c)}`));
    } catch (e) {
      setR(null);
      setMsg({ tipo: 'error', texto: textoError(e) });
    }
  };

  const nada = r && !r.pedidos.length && !r.solicitudes.length && !r.consentimientos.length;
  return (
    <div className="productos">
      <section className="tarjeta ancha" aria-labelledby="titulo-datos">
        <h2 id="titulo-datos">Datos personales</h2>
        <p className="nota">
          Cuando alguien pide consultar, corregir o borrar sus datos{promociones ? ', o dejar de recibir promociones' : ''}, búscalo aquí por su celular. Cada
          búsqueda y cada cambio quedan anotados en la actividad.
        </p>
        <form
          className="filtros-pedidos"
          onSubmit={(e) => {
            e.preventDefault();
            buscar();
          }}
        >
          <label className="crece">
            <span>Celular</span>
            <input type="tel" inputMode="tel" value={celular} onChange={(e) => setCelular(e.target.value)} placeholder="300 123 4567" required />
          </label>
          <button type="submit" className="boton-guardar">
            Buscar
          </button>
        </form>
        <p className={`estado${msg?.tipo === 'error' ? ' mal' : ''}`} role="status" aria-live="polite">
          {msg?.texto}
        </p>
      </section>

      {nada && <p className="vacio">La tienda no tiene nada guardado de {celularLegible(r.celular)}.</p>}
      {r && !nada && (
        <>
          <section className="tarjeta ancha" aria-labelledby="lo-que-hay">
            <h2 id="lo-que-hay">Lo que la tienda tiene de {celularLegible(r.celular)}</h2>
            {r.reclamoEnTramite && (
              <p className="aviso" role="note">
                <strong>Reclamo en trámite</strong> ({r.reclamoEnTramite}): no uses estos datos para nada distinto de responderlo hasta resolverlo.
              </p>
            )}
            <h3>Pedidos</h3>
            {r.pedidos.length ? (
              <table className="lista">
                <tbody>
                  {r.pedidos.map((p) => (
                    <tr key={p.numero}>
                      <th scope="row" className="nombre">
                        {p.numero}
                        <small>{cuando(p.creado)}</small>
                      </th>
                      <td>{p.anonimizado ? <em>Anonimizado</em> : p.nombre}</td>
                      <td>{p.municipio}</td>
                      <td className="num">{cop(p.total)}</td>
                      <td>{ESTADOS[p.estado]?.nombre ?? p.estado}</td>
                      {promociones && <td>{p.promociones ? 'Acepta promociones' : ''}</td>}
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p className="vacio">Ninguno.</p>
            )}
            <h3>Solicitudes</h3>
            {r.solicitudes.length ? (
              <ul>
                {r.solicitudes.map((s) => (
                  <li key={s.radicado}>
                    {s.radicado} · {s.tipo} · {cuando(s.t)} · {s.estado}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="vacio">Ninguna.</p>
            )}
            <h3>Autorizaciones</h3>
            {r.consentimientos.length ? (
              <table className="lista">
                <tbody>
                  {r.consentimientos.map((c) => (
                    <tr key={c.id}>
                      <th scope="row" className="nombre">
                        {c.documento}
                        <small>
                          {c.origen} {c.referencia}
                        </small>
                      </th>
                      <td>{c.version ?? '—'}</td>
                      <td>{c.acepto ? 'Aceptó' : 'No aceptó / retiró'}</td>
                      <td>{cuando(c.t)}</td>
                      <td>{c.valido ? 'Íntegro' : <strong className="ojo">No cuadra</strong>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p className="vacio">Ninguna.</p>
            )}
          </section>

          <section className="tarjeta ancha" aria-labelledby="acciones-datos">
            <h2 id="acciones-datos">Qué puedes hacer</h2>
            <div className="acciones">
              <a className="boton-guardar" href={`/admin/api/datos/exportar?celular=${r.celular}`} download>
                Descargar sus datos (para entregárselos)
              </a>
              {promociones && (
                <button
                  type="button"
                  className="boton-suave"
                  onClick={async () => {
                    try {
                      await pedir('/admin/api/datos/promociones', { metodo: 'POST', cuerpo: { celular: r.celular } });
                      setMsg({ tipo: 'ok', texto: 'Listo: ya no recibe promociones. Quedó registrado.' });
                      buscar(r.celular);
                    } catch (e) {
                      setMsg({ tipo: 'error', texto: textoError(e) });
                    }
                  }}
                >
                  Dejar de mandarle promociones
                </button>
              )}
            </div>
            <h3>Corregir</h3>
            <p className="nota">
              Cambia el nombre o el celular en sus pedidos y solicitudes. Las autorizaciones no cambian: son la prueba de lo que escribió ese día.
            </p>
            <form
              className="formulario-panel"
              onSubmit={async (e) => {
                e.preventDefault();
                try {
                  const j = await pedir<{ celular: string; pedidos: number; solicitudes: number }>('/admin/api/datos/corregir', {
                    metodo: 'POST',
                    cuerpo: { celular: r.celular, nombre: corregido.nombre, nuevoCelular: corregido.celular, motivo: corregido.motivo },
                  });
                  setMsg({ tipo: 'ok', texto: `Corregido en ${j.pedidos} pedidos y ${j.solicitudes} solicitudes.` });
                  setCorregido({ nombre: '', celular: '', motivo: '' });
                  setCelular(j.celular);
                  buscar(j.celular);
                } catch (er) {
                  setMsg({ tipo: 'error', texto: textoError(er) });
                }
              }}
            >
              <label>
                <span>Nombre corregido (si cambia)</span>
                <input value={corregido.nombre} onChange={(e) => setCorregido({ ...corregido, nombre: e.target.value })} maxLength={80} autoComplete="off" />
              </label>
              <label>
                <span>Celular corregido (si cambia)</span>
                <input
                  type="tel"
                  inputMode="tel"
                  value={corregido.celular}
                  onChange={(e) => setCorregido({ ...corregido, celular: e.target.value })}
                  autoComplete="off"
                />
              </label>
              <label>
                <span>Motivo (por ejemplo, el radicado de su solicitud)</span>
                <input
                  value={corregido.motivo}
                  onChange={(e) => setCorregido({ ...corregido, motivo: e.target.value })}
                  minLength={5}
                  maxLength={300}
                  required
                />
              </label>
              <div className="acciones">
                <button type="submit" className="boton-suave">
                  Corregir sus datos
                </button>
              </div>
            </form>

            <h3>Anonimizar</h3>
            <p className="nota">
              Borra su nombre, celular, dirección e indicaciones de los pedidos y las solicitudes, y deja solo las cifras (para la contabilidad). De sus
              solicitudes también se borra lo que escribió y lo que se le respondió: quedan el tipo, el estado y las fechas. Las autorizaciones quedan sin
              nombre ni celular, pero su sello sigue sirviendo como prueba. No se puede deshacer.
            </p>
            <form
              className="formulario-panel"
              onSubmit={async (e) => {
                e.preventDefault();
                if (!confirmar) return setConfirmar(true);
                try {
                  const j = await pedir<{ pedidos: number; solicitudes: number; consentimientos: number }>('/admin/api/datos/anonimizar', {
                    metodo: 'POST',
                    cuerpo: { celular: r.celular, motivo },
                  });
                  setMsg({ tipo: 'ok', texto: `Anonimizado: ${j.pedidos} pedidos, ${j.solicitudes} solicitudes y ${j.consentimientos} autorizaciones.` });
                  setConfirmar(false);
                  setMotivo('');
                  buscar(r.celular);
                } catch (er) {
                  setMsg({ tipo: 'error', texto: textoError(er) });
                }
              }}
            >
              <label>
                <span>Motivo (por ejemplo, el radicado de su solicitud)</span>
                <input value={motivo} onChange={(e) => setMotivo(e.target.value)} minLength={5} maxLength={300} required />
              </label>
              <div className="acciones">
                <button type="submit" className={confirmar ? 'boton-peligro' : 'boton-suave'}>
                  {confirmar ? 'Sí, anonimizar para siempre' : 'Anonimizar sus datos'}
                </button>
                {confirmar && (
                  <button type="button" className="boton-suave" onClick={() => setConfirmar(false)}>
                    No
                  </button>
                )}
              </div>
            </form>
          </section>
        </>
      )}
    </div>
  );
}
