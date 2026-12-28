// La cuenta de quien entra: sus datos, su rol y el cambio de clave. Cualquiera del equipo la ve.
import { useState } from 'react';
import { ROLES, type Rol } from '../../modulos/equipo';
import { pedir, textoError, type Yo } from './api';

export function MiCuenta({ yo }: { yo: Yo }) {
  const [actual, setActual] = useState('');
  const [nueva, setNueva] = useState('');
  const [msg, setMsg] = useState<{ tipo: 'ok' | 'error'; texto: string } | null>(null);
  return (
    <div className="productos">
      <section className="tarjeta ancha" aria-labelledby="mi-cuenta">
        <h2 id="mi-cuenta">Mi cuenta</h2>
        <p>
          {yo.nombre} · {yo.correo} · {yo.rolNombre}
        </p>
        <p className="nota">{ROLES[yo.rol as Rol]?.explica}</p>
        <h3>Cambiar mi clave</h3>
        <form
          className="formulario-panel"
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              await pedir('/admin/api/yo/clave', { metodo: 'POST', cuerpo: { actual, nueva } });
              setMsg({ tipo: 'ok', texto: 'Clave cambiada. Se cerraron tus otras sesiones.' });
              setActual('');
              setNueva('');
            } catch (er) {
              setMsg({ tipo: 'error', texto: textoError(er) });
            }
          }}
        >
          <input type="email" autoComplete="username" value={yo.correo} readOnly hidden />
          <label>
            <span>Clave actual</span>
            <input type="password" autoComplete="current-password" value={actual} onChange={(e) => setActual(e.target.value)} required />
          </label>
          <label>
            <span>Clave nueva (10 letras o más; una frase sirve)</span>
            <input type="password" autoComplete="new-password" value={nueva} onChange={(e) => setNueva(e.target.value)} required minLength={10} />
          </label>
          <div className="acciones">
            <button type="submit" className="boton-guardar">
              Cambiar la clave
            </button>
          </div>
          <p className={`estado${msg?.tipo === 'error' ? ' mal' : ''}`} role="status" aria-live="polite">
            {msg?.texto}
          </p>
        </form>
        <p className="nota">¿Cambiaste de celular? Pídele al Dueño que restablezca tu acceso para activar el código en el nuevo.</p>
      </section>
    </div>
  );
}
