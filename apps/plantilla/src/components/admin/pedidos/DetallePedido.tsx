// Un pedido por dentro: sus avisos, el mensaje para el cliente, sus estados, el pago, el envío, las notas y lo que aceptó.
import { useEffect, useState } from 'react';
import { cop } from '../../../modulos/base';
import { mensajeAlCliente, type Estado } from '../../../modulos/pedidos';
import { cuando, pedir, textoError, whatsappA, type Yo } from '../api';
import { CambiarEstado } from './CambiarEstado';
import { Cliente, Productos } from './ClienteYProductos';
import { EtiquetaEstado, type Detalle, type Guia, type Hacer } from './comunes';
import { Consentimientos } from './Consentimientos';
import { Envio } from './Envio';
import { Historial } from './Historial';
import { Pago } from './Pago';

export function DetallePedido({ numero, yo, alVolver }: { numero: string; yo: Yo; alVolver: () => void }) {
  const [p, setP] = useState<Detalle | null>(null);
  const [error, setError] = useState('');
  const [estado, setEstadoMsg] = useState<{ tipo: 'ok' | 'error'; texto: string } | null>(null);
  const [guia, setGuia] = useState<Guia>({ transportadora: '', guia: '' });
  const [avisar, setAvisar] = useState<Estado | null>(null);
  const todo = yo.permisos.includes('pedidos.todo');
  const bodega = yo.permisos.includes('pedidos.bodega');

  const cargar = () =>
    pedir<Detalle>(`/admin/api/pedidos/${numero}`).then(
      (d) => {
        setP(d);
        setGuia({ transportadora: d.transportadora ?? '', guia: d.guia ?? '' });
      },
      (e) => setError(textoError(e)),
    );
  useEffect(() => {
    cargar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [numero]);

  const hacer: Hacer = async (ruta, cuerpo, listo, despues) => {
    try {
      await pedir(`/admin/api/pedidos/${numero}/${ruta}`, { metodo: 'POST', cuerpo });
      setEstadoMsg({ tipo: 'ok', texto: listo });
      despues?.();
      await cargar();
    } catch (e) {
      setEstadoMsg({ tipo: 'error', texto: textoError(e) });
    }
  };

  if (error)
    return (
      <div>
        <button type="button" className="boton-suave" onClick={alVolver}>
          ← Volver a la lista
        </button>
        <p className="aviso" role="alert">
          {error}
        </p>
      </div>
    );
  if (!p) return <p className="nota">Cargando el pedido…</p>;

  const mensaje = (e: Estado) =>
    mensajeAlCliente(
      e,
      {
        numero: p.numero,
        nombre: p.nombre,
        total: p.total,
        valorEnvio: p.valor_envio,
        envio: p.envio,
        transportadora: p.transportadora,
        guia: p.guia,
        enlace: p.enlace,
      },
      cop,
    );

  return (
    <div className="detalle-pedido">
      <button type="button" className="boton-suave" onClick={alVolver}>
        ← Volver a la lista
      </button>
      <header className="cabeza-pedido">
        <div>
          <h2>
            Pedido {p.numero} {p.prueba ? <small className="marca-prueba">Prueba</small> : null}
          </h2>
          <p className="nota">Llegó el {cuando(p.creado)}</p>
        </div>
        <EtiquetaEstado estado={p.estado} />
      </header>

      {p.pide_cancelar === 1 && <p className="aviso">El cliente pidió cancelar este pedido. Mira su motivo en el historial.</p>}
      {p.reclamoEnTramite && (
        <p className="aviso" role="note">
          <strong>Reclamo en trámite</strong> ({p.reclamoEnTramite}): esta persona pidió corregir, borrar o retirar su autorización. Atiende el pedido, pero no
          uses sus datos para nada más hasta responderle.
        </p>
      )}
      {p.avisos.length > 0 && (
        <div className="aviso" role="note">
          <strong>Revisar antes de confirmar:</strong>
          <ul>
            {p.avisos.map((a) => (
              <li key={a}>{a}</li>
            ))}
          </ul>
        </div>
      )}
      <p className={`estado${estado?.tipo === 'error' ? ' mal' : ''}`} role="status" aria-live="polite">
        {estado?.texto}
      </p>

      {avisar && !p.anonimizado && (
        <div className="tarjeta avisar">
          <p>
            <strong>Avísale al cliente.</strong> El mensaje queda escrito; revísalo antes de enviarlo desde el WhatsApp de la tienda.
          </p>
          <pre>{mensaje(avisar)}</pre>
          <div className="acciones">
            <a className="boton-guardar" href={whatsappA(p.celular, mensaje(avisar))} target="_blank" rel="noopener">
              Abrir WhatsApp
            </a>
            <button type="button" className="boton-suave" onClick={() => setAvisar(null)}>
              Listo
            </button>
          </div>
        </div>
      )}

      <div className="dos">
        <Cliente p={p} alCopiar={() => setEstadoMsg({ tipo: 'ok', texto: 'Enlace copiado.' })} />
        <Productos p={p} />
      </div>

      {p.siguientes.length > 0 && <CambiarEstado p={p} guia={guia} setGuia={setGuia} hacer={hacer} alCambiar={setAvisar} />}

      <div className="dos">
        {todo && <Pago p={p} hacer={hacer} />}
        {bodega && <Envio guia={guia} setGuia={setGuia} hacer={hacer} />}
      </div>

      <Historial p={p} hacer={hacer} />

      {p.consentimientos.length > 0 && (
        <Consentimientos p={p} puedeDescargar={yo.permisos.includes('datos')} alFallar={(texto) => setEstadoMsg({ tipo: 'error', texto })} />
      )}
    </div>
  );
}
