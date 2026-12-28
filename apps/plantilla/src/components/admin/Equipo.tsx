// Quién del equipo entra al panel y qué puede hacer (src/modulos/equipo/servidor/cuentas). Solo el Dueño ve esta pestaña.
// Las invitaciones son un enlace que el Dueño le pasa a la persona (por WhatsApp, en persona): la tienda no
// manda correos. También está aquí la actividad: quién hizo qué y cuándo.
import { useEffect, useState } from 'react';
import { ROLES, type Rol } from '../../modulos/equipo';
import { ACCIONES } from './acciones';
import { cuando, pedir, textoError, type Yo } from './api';

interface Persona {
  id: string;
  correo: string;
  nombre: string;
  rol: Rol;
  precios: number;
  activo: number;
  creado: number;
  ultimo_ingreso: number | null;
  tiene_clave: number;
  tiene_totp: number;
  invitacion_vence: number | null;
  sesiones: number;
}


function Enlace({ enlace, vence, nombre }: { enlace: string; vence: number; nombre: string }) {
  const texto = `Hola ${nombre.split(' ')[0]}, este es tu enlace para entrar al panel de la tienda. Vence el ${cuando(vence)} y solo sirve una vez: ${enlace}`;
  return (
    <div className="aviso enlace-invitacion">
      <p>
        <strong>Pásale este enlace a {nombre}.</strong> Vence el {cuando(vence)} y solo sirve una vez. Con él crea su clave y activa el código de su celular.
      </p>
      <input readOnly value={enlace} onFocus={(e) => e.target.select()} aria-label="Enlace de invitación" />
      <div className="acciones">
        <button type="button" className="boton-suave" onClick={() => navigator.clipboard?.writeText(enlace)}>
          Copiar el enlace
        </button>
        <a className="boton-suave" href={`https://wa.me/?text=${encodeURIComponent(texto)}`} target="_blank" rel="noopener">
          Mandarlo por WhatsApp
        </a>
      </div>
    </div>
  );
}

export function Equipo({ yo }: { yo: Yo }) {
  const [personas, setPersonas] = useState<Persona[] | null>(null);
  const [error, setError] = useState('');
  const [msg, setMsg] = useState<{ tipo: 'ok' | 'error'; texto: string } | null>(null);
  const [nueva, setNueva] = useState({ nombre: '', correo: '', rol: 'ventas' as Rol, precios: false });
  const [enlace, setEnlace] = useState<{ enlace: string; vence: number; nombre: string } | null>(null);
  const [actividad, setActividad] = useState<{ t: number; nombre: string | null; accion: string; objeto: string | null; detalle: string | null }[]>([]);
  const [filtro, setFiltro] = useState('');

  const cargar = () =>
    pedir<{ personas: Persona[] }>('/admin/api/equipo').then(
      (j) => setPersonas(j.personas),
      (e) => setError(textoError(e)),
    );
  const cargarActividad = (q = filtro) =>
    pedir<{ actividad: typeof actividad }>(`/admin/api/actividad${q ? `?q=${encodeURIComponent(q)}` : ''}`).then(
      (j) => setActividad(j.actividad),
      () => {},
    );
  useEffect(() => {
    cargar();
    cargarActividad('');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const cambiar = async (p: Persona, cambios: Partial<{ rol: Rol; activo: boolean; precios: boolean }>, listo: string) => {
    try {
      await pedir(`/admin/api/equipo/${p.id}`, { metodo: 'PATCH', cuerpo: cambios });
      setMsg({ tipo: 'ok', texto: listo });
      cargar();
      cargarActividad();
    } catch (e) {
      setMsg({ tipo: 'error', texto: textoError(e) });
    }
  };

  if (error) return <p className="aviso">{error}</p>;
  if (!personas) return <p className="nota">Cargando…</p>;

  return (
    <div className="productos equipo">
      <section className="tarjeta ancha" aria-labelledby="titulo-equipo">
        <h2 id="titulo-equipo">El equipo</h2>
        <p className="nota">Cada persona entra con su correo, su clave y el código de 6 números de la app de su celular. Nadie comparte clave.</p>
        <p className={`estado${msg?.tipo === 'error' ? ' mal' : ''}`} role="status" aria-live="polite">
          {msg?.texto}
        </p>
        {enlace && <Enlace {...enlace} />}
        <div className="desliza">
          <table className="lista">
            <thead>
              <tr>
                <th scope="col">Persona</th>
                <th scope="col">Rol</th>
                <th scope="col">Cambia productos</th>
                <th scope="col">Estado</th>
                <th scope="col">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {personas.map((p) => {
                const soyYo = p.id === yo.id;
                const pendiente = !p.tiene_clave || !p.tiene_totp;
                return (
                  <tr key={p.id} className={p.activo ? undefined : 'apagada'}>
                    <th scope="row" className="nombre">
                      {p.nombre}
                      {soyYo ? ' (tú)' : ''}
                      <small>{p.correo}</small>
                    </th>
                    <td>
                      <select
                        aria-label={`Rol de ${p.nombre}`}
                        value={p.rol}
                        disabled={soyYo || !p.activo}
                        onChange={(e) => cambiar(p, { rol: e.target.value as Rol }, `${p.nombre} ahora es ${ROLES[e.target.value as Rol].nombre}.`)}
                      >
                        {(Object.keys(ROLES) as Rol[]).map((r) => (
                          <option key={r} value={r}>
                            {ROLES[r].nombre}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="centro">
                      <input
                        type="checkbox"
                        className="marca"
                        aria-label={`${p.nombre} puede cambiar precios, agotados y fotos`}
                        checked={p.rol === 'dueno' || !!p.precios}
                        disabled={p.rol === 'dueno' || !p.activo}
                        onChange={(e) =>
                          cambiar(
                            p,
                            { precios: e.target.checked },
                            e.target.checked ? `${p.nombre} ya puede cambiar productos.` : `${p.nombre} ya no cambia productos.`,
                          )
                        }
                      />
                    </td>
                    <td>
                      {!p.activo
                        ? 'Sin acceso'
                        : pendiente
                          ? p.invitacion_vence && p.invitacion_vence > Date.now()
                            ? 'Invitación pendiente'
                            : 'Invitación vencida'
                          : p.ultimo_ingreso
                            ? `Entró el ${cuando(p.ultimo_ingreso)}`
                            : 'Activa'}
                      {p.sesiones > 0 && (
                        <small>
                          {p.sesiones} sesión{p.sesiones > 1 ? 'es' : ''} abierta{p.sesiones > 1 ? 's' : ''}
                        </small>
                      )}
                    </td>
                    <td className="acciones-fila">
                      {!soyYo && p.activo === 1 && (
                        <button type="button" className="boton-suave" onClick={() => cambiar(p, { activo: false }, `${p.nombre} ya no puede entrar.`)}>
                          Quitar acceso
                        </button>
                      )}
                      {!soyYo && p.activo === 0 && (
                        <button type="button" className="boton-suave" onClick={() => cambiar(p, { activo: true }, `${p.nombre} puede volver a entrar.`)}>
                          Devolver acceso
                        </button>
                      )}
                      {!soyYo && (
                        <button
                          type="button"
                          className="boton-suave"
                          onClick={async () => {
                            try {
                              const j = await pedir<{ enlace: string; vence: number }>(`/admin/api/equipo/${p.id}/restablecer`, { metodo: 'POST' });
                              setEnlace({ ...j, nombre: p.nombre });
                              cargar();
                            } catch (e) {
                              setMsg({ tipo: 'error', texto: textoError(e) });
                            }
                          }}
                        >
                          {pendiente ? 'Nuevo enlace' : 'Restablecer clave y código'}
                        </button>
                      )}
                      {p.sesiones > 0 && !soyYo && (
                        <button
                          type="button"
                          className="boton-suave"
                          onClick={async () => {
                            await pedir(`/admin/api/equipo/${p.id}/cerrar-sesiones`, { metodo: 'POST' }).catch(() => {});
                            cargar();
                          }}
                        >
                          Cerrar sus sesiones
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section className="tarjeta ancha" aria-labelledby="invitar">
        <h2 id="invitar">Invitar a alguien</h2>
        <form
          className="formulario-panel"
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              const j = await pedir<{ enlace: string; vence: number }>('/admin/api/equipo', { metodo: 'POST', cuerpo: nueva });
              setEnlace({ ...j, nombre: nueva.nombre });
              setMsg({ tipo: 'ok', texto: `Invitación creada para ${nueva.nombre}.` });
              setNueva({ nombre: '', correo: '', rol: 'ventas', precios: false });
              cargar();
              cargarActividad();
            } catch (er) {
              setMsg({ tipo: 'error', texto: textoError(er) });
            }
          }}
        >
          <div className="fila-campos">
            <label>
              <span>Nombre</span>
              <input value={nueva.nombre} onChange={(e) => setNueva({ ...nueva, nombre: e.target.value })} required minLength={3} maxLength={80} />
            </label>
            <label>
              <span>Correo</span>
              <input type="email" value={nueva.correo} onChange={(e) => setNueva({ ...nueva, correo: e.target.value })} required />
            </label>
          </div>
          <fieldset className="roles">
            <legend>Rol</legend>
            {(Object.keys(ROLES) as Rol[]).map((r) => (
              <label key={r} className="en-linea">
                <input type="radio" name="rol" value={r} checked={nueva.rol === r} onChange={() => setNueva({ ...nueva, rol: r })} />
                <span>
                  <strong>{ROLES[r].nombre}.</strong> {ROLES[r].explica}
                </span>
              </label>
            ))}
          </fieldset>
          {nueva.rol !== 'dueno' && (
            <label className="en-linea">
              <input type="checkbox" checked={nueva.precios} onChange={(e) => setNueva({ ...nueva, precios: e.target.checked })} /> También puede cambiar
              precios, agotados y fotos
            </label>
          )}
          <div className="acciones">
            <button type="submit" className="boton-guardar">
              Crear la invitación
            </button>
          </div>
        </form>
      </section>

      <section className="tarjeta ancha" aria-labelledby="actividad">
        <h2 id="actividad">Actividad</h2>
        <form
          className="filtros-pedidos"
          onSubmit={(e) => {
            e.preventDefault();
            cargarActividad();
          }}
        >
          <label className="crece">
            <span>Filtrar</span>
            <input type="search" value={filtro} onChange={(e) => setFiltro(e.target.value)} placeholder="Nombre, pedido o acción" />
          </label>
          <button type="submit" className="boton-suave">
            Filtrar
          </button>
        </form>
        {actividad.length ? (
          <ol className="historial-pedido">
            {actividad.map((a, i) => (
              <li key={i}>
                <time>{cuando(a.t)}</time> <strong>{a.nombre ?? 'Sistema'}</strong> · {ACCIONES[a.accion] ?? a.accion}
                {a.objeto && <span> · {a.objeto}</span>}
                {a.detalle && <span className="nota-historial">{a.detalle}</span>}
              </li>
            ))}
          </ol>
        ) : (
          <p className="vacio">Sin actividad.</p>
        )}
      </section>
    </div>
  );
}
