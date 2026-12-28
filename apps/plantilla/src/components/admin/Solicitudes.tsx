// Peticiones, quejas, reclamos y solicitudes sobre datos personales (src/modulos/solicitudes/servidor): la bandeja con
// el día en que vence cada una (en días hábiles) y el detalle para responder y dejar constancia.
import { useEffect, useState } from 'react';
import { saludar } from '../../modulos/pedidos';
import { celularLegible, cuando, dia, pedir, textoError, whatsappA } from './api';

interface Fila {
  radicado: string;
  t: number;
  tipo: string;
  nombre: string;
  celular: string | null;
  correo: string | null;
  pedido: string | null;
  estado: string;
  vence: string;
  respondida: number | null;
  prueba: number;
  anonimizado: number;
}
interface Bandeja {
  solicitudes: Fila[];
  tipos: Record<string, { nombre: string; dias: number; grupo: string }>;
  estados: Record<string, string>;
  hoy: string;
}
interface Detalle extends Fila {
  mensaje: string;
  respuesta: string | null;
  tipoNombre: string;
  historial: { t: number; nombre: string | null; de: string | null; a: string | null; nota: string | null }[];
}

function Plazo({ vence, hoy, estado }: { vence: string; hoy: string; estado: string }) {
  if (estado === 'respondida') return <span className="nota">Respondida</span>;
  const dias = Math.round((Date.parse(vence) - Date.parse(hoy)) / 86400_000);
  const texto = dias < 0 ? `Venció el ${dia(vence)}` : dias === 0 ? 'Vence hoy' : `Vence el ${dia(vence)}`;
  return <span className={dias <= 2 ? 'ojo' : undefined}>{texto}</span>;
}

export function Solicitudes() {
  const [bandeja, setBandeja] = useState<Bandeja | null>(null);
  const [todas, setTodas] = useState(false);
  const [error, setError] = useState('');
  const [abierta, setAbierta] = useState<string | null>(null);
  const [vuelta, setVuelta] = useState(0);

  useEffect(() => {
    pedir<Bandeja>(`/admin/api/solicitudes${todas ? '?todas=1' : ''}`).then(setBandeja, (e) => setError(textoError(e)));
  }, [todas, vuelta]);

  if (abierta && bandeja)
    return (
      <DetalleSolicitud
        radicado={abierta}
        estados={bandeja.estados}
        alVolver={() => {
          setAbierta(null);
          setVuelta((n) => n + 1);
        }}
      />
    );

  return (
    <section className="tarjeta ancha" aria-labelledby="titulo-solicitudes">
      <h2 id="titulo-solicitudes">Peticiones, quejas, reclamos y datos personales</h2>
      <p className="nota">
        Llegan desde la página de reclamos. Las de PQR se responden en máximo 15 días hábiles; las consultas de datos, en 10, y los reclamos sobre datos, en 15
        (Ley 1581 de 2012). Las fechas ya cuentan los festivos de Colombia.
      </p>
      <label className="en-linea">
        <input type="checkbox" checked={todas} onChange={(e) => setTodas(e.target.checked)} /> Ver también las respondidas hace más de 90 días
      </label>
      {error && (
        <p className="aviso" role="alert">
          {error}
        </p>
      )}
      {!bandeja && !error && <p className="nota">Cargando…</p>}
      {bandeja && !bandeja.solicitudes.length && <p className="vacio">No hay solicitudes.</p>}
      {bandeja && bandeja.solicitudes.length > 0 && (
        <div className="desliza">
          <table className="lista">
            <thead>
              <tr>
                <th scope="col">Radicado</th>
                <th scope="col">Tipo</th>
                <th scope="col">Quién</th>
                <th scope="col">Llegó</th>
                <th scope="col">Plazo</th>
                <th scope="col">Estado</th>
              </tr>
            </thead>
            <tbody>
              {bandeja.solicitudes.map((s) => (
                <tr key={s.radicado}>
                  <th scope="row">
                    <button type="button" className="enlace-boton" onClick={() => setAbierta(s.radicado)}>
                      {s.radicado}
                    </button>
                    {s.prueba ? <small className="marca-prueba">Prueba</small> : null}
                  </th>
                  <td>{bandeja.tipos[s.tipo]?.nombre ?? s.tipo}</td>
                  <td>{s.anonimizado ? <em>Anonimizado</em> : s.nombre}</td>
                  <td>{cuando(s.t)}</td>
                  <td>
                    <Plazo vence={s.vence} hoy={bandeja.hoy} estado={s.estado} />
                  </td>
                  <td>{bandeja.estados[s.estado] ?? s.estado}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function DetalleSolicitud({ radicado, estados, alVolver }: { radicado: string; estados: Record<string, string>; alVolver: () => void }) {
  const [s, setS] = useState<Detalle | null>(null);
  const [error, setError] = useState('');
  const [a, setA] = useState('');
  const [nota, setNota] = useState('');
  const [msg, setMsg] = useState<{ tipo: 'ok' | 'error'; texto: string } | null>(null);

  const cargar = () =>
    pedir<Detalle>(`/admin/api/solicitudes/${radicado}`).then(
      (d) => {
        setS(d);
        setA(d.estado);
      },
      (e) => setError(textoError(e)),
    );
  useEffect(() => {
    cargar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [radicado]);

  if (error)
    return (
      <div>
        <button type="button" className="boton-suave" onClick={alVolver}>
          ← Volver
        </button>
        <p className="aviso">{error}</p>
      </div>
    );
  if (!s) return <p className="nota">Cargando…</p>;
  const esDatos = s.tipo.startsWith('datos-');

  return (
    <div className="detalle-pedido">
      <button type="button" className="boton-suave" onClick={alVolver}>
        ← Volver a la bandeja
      </button>
      <header className="cabeza-pedido">
        <div>
          <h2>
            {s.tipoNombre} · {s.radicado}
          </h2>
          <p className="nota">
            Llegó el {cuando(s.t)} · vence el {dia(s.vence)}
          </p>
        </div>
        <span className="etiqueta-estado">{estados[s.estado] ?? s.estado}</span>
      </header>
      <p className={`estado${msg?.tipo === 'error' ? ' mal' : ''}`} role="status" aria-live="polite">
        {msg?.texto}
      </p>
      <div className="dos">
        <section className="tarjeta">
          <h3>Quién la pide</h3>
          {s.anonimizado ? (
            <p className="nota">Anonimizado.</p>
          ) : (
            <dl className="datos-pedido">
              <dt>Nombre</dt>
              <dd>{s.nombre}</dd>
              {s.celular && (
                <>
                  <dt>Celular</dt>
                  <dd>
                    <a href={whatsappA(s.celular, saludar(s.nombre, `solicitud ${s.radicado}`))} target="_blank" rel="noopener">
                      {celularLegible(s.celular)}
                    </a>
                  </dd>
                </>
              )}
              {s.correo && (
                <>
                  <dt>Correo</dt>
                  <dd>
                    <a href={`mailto:${s.correo}?subject=${encodeURIComponent(`Solicitud ${s.radicado}`)}`}>{s.correo}</a>
                  </dd>
                </>
              )}
              {s.pedido && (
                <>
                  <dt>Pedido</dt>
                  <dd>{s.pedido}</dd>
                </>
              )}
            </dl>
          )}
          {esDatos && s.celular && (
            <p className="nota">Para consultar, exportar o borrar sus datos, usa la pestaña «Datos personales» con el celular {celularLegible(s.celular)}.</p>
          )}
        </section>
        <section className="tarjeta">
          <h3>Lo que escribió</h3>
          <p className="mensaje-cliente">{s.mensaje}</p>
          {s.respuesta && (
            <>
              <h3>Lo que se le respondió</h3>
              <p className="mensaje-cliente">{s.respuesta}</p>
            </>
          )}
        </section>
      </div>
      <section className="tarjeta">
        <h3>Responder o actualizar</h3>
        <form
          className="formulario-panel"
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              await pedir(`/admin/api/solicitudes/${s.radicado}/estado`, { metodo: 'POST', cuerpo: { a, nota } });
              setMsg({ tipo: 'ok', texto: 'Guardado.' });
              setNota('');
              cargar();
            } catch (er) {
              setMsg({ tipo: 'error', texto: textoError(er) });
            }
          }}
        >
          <div className="segmentos" role="radiogroup" aria-label="Estado">
            {Object.entries(estados).map(([k, v]) => (
              <button key={k} type="button" role="radio" aria-checked={a === k} onClick={() => setA(k)}>
                {v}
              </button>
            ))}
          </div>
          <label>
            <span>{a === 'respondida' ? 'Qué se le respondió (queda como constancia)' : 'Nota'}</span>
            <textarea rows={4} value={nota} onChange={(e) => setNota(e.target.value)} maxLength={3000} />
          </label>
          <div className="acciones">
            <button type="submit" className="boton-guardar">
              Guardar
            </button>
          </div>
        </form>
      </section>
      <section className="tarjeta">
        <h3>Historial</h3>
        <ol className="historial-pedido">
          {s.historial.map((h, i) => (
            <li key={i}>
              <time>{cuando(h.t)}</time> <strong>{h.nombre ?? 'Sistema'}</strong>
              {h.a && (
                <span>
                  {' '}
                  · {h.de ? `${estados[h.de] ?? h.de} → ` : ''}
                  {estados[h.a] ?? h.a}
                </span>
              )}
              {h.nota && <span className="nota-historial">{h.nota}</span>}
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
