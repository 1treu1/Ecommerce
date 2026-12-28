// La pestaña «Inventario» del panel (src/modulos/inventario/servidor): existencias por presentación, alertas, entradas,
// conteos, ajustes, carga por CSV, quién llevó un lote y los movimientos. Las cuentas están en
// src/modulos/inventario/inventario.ts. Lo que cada rol puede hacer lo decide el Worker; aquí solo se esconde.
import { useEffect, useState } from 'react';
import { cop } from '../../../modulos/base';
import { pedir, textoError } from '../api';
import { AgregarEntrada } from './AgregarEntrada';
import { CargarCsv } from './CargarCsv';
import type { Presentacion } from './comunes';
import { ContarOAjustar } from './ContarOAjustar';
import { Existencias } from './Existencias';
import { Movimientos } from './Movimientos';
import { RastrearLote } from './RastrearLote';

interface Resumen {
  configuracion: { lotes: boolean; umbral: number; mostrarUltimas: boolean; venceProntoDias: number };
  puedeCambiar: boolean;
  puedeRastrear: boolean;
  presentaciones: Presentacion[];
  alertas: { tipo: string; texto: string }[];
}
type Mensaje = { tipo: 'ok' | 'error'; texto: string } | null;

export function Inventario() {
  const [datos, setDatos] = useState<Resumen | null>(null);
  const [error, setError] = useState('');
  const [mensaje, setMensaje] = useState<Mensaje>(null);
  const [version, setVersion] = useState(0);

  const cargar = () => pedir<Resumen>('/admin/api/inventario').then(setDatos, (e) => setError(textoError(e)));
  useEffect(() => {
    cargar();
  }, []);

  /** Guarda algo y recarga. Devuelve si salió bien, para limpiar el formulario. */
  const hacer = async <T,>(ruta: string, cuerpo: unknown, listo: (r: T) => string) => {
    try {
      const r = await pedir<T>(`/admin/api/inventario/${ruta}`, { metodo: 'POST', cuerpo });
      setMensaje({ tipo: 'ok', texto: listo(r) });
      await cargar();
      setVersion((v) => v + 1);
      return true;
    } catch (e) {
      setMensaje({ tipo: 'error', texto: textoError(e) });
      return false;
    }
  };

  if (error) return <p className="aviso">No se pudo abrir el inventario: {error}</p>;
  if (!datos) return <p className="nota">Cargando el inventario…</p>;

  const { presentaciones: lista, configuracion: conf } = datos;
  const valorTotal = lista.reduce((s, p) => s + (p.valor ?? 0), 0);
  const conLotes = lista.filter((p) => p.lotes.some((l) => l.lote));

  return (
    <div className="inventario">
      <section className="tarjeta ancha" aria-labelledby="titulo-inventario">
        <h2 id="titulo-inventario">Inventario</h2>
        <p className="nota">
          Cada presentación se controla desde su primera entrada o conteo. Mientras no, se vende como siempre, con el «agotado» de «Productos y precios». Con
          existencias, la tienda la agota sola cuando no queda disponible y no deja pedir más de lo que hay. Confirmar un pedido lo aparta del inventario;
          enviarlo lo descuenta; cancelarlo antes de que salga lo libera.
        </p>
        {datos.alertas.length > 0 && (
          <div className="aviso" role="note">
            <strong>Para revisar:</strong>
            <ul>
              {datos.alertas.map((a) => (
                <li key={a.texto}>{a.texto}</li>
              ))}
            </ul>
          </div>
        )}
        <p className={`estado${mensaje?.tipo === 'error' ? ' mal' : ''}`} role="status" aria-live="polite">
          {mensaje?.texto}
        </p>
        <Existencias lista={lista} puedeCambiar={datos.puedeCambiar} umbralGeneral={conf.umbral} hacer={hacer} />
        {valorTotal > 0 && (
          <p className="nota">
            Valor del inventario, con el costo promedio de las entradas que lo registraron: <strong>{cop(valorTotal)}</strong>. El costo nunca se muestra en la
            tienda.
          </p>
        )}
      </section>

      {datos.puedeCambiar && (
        <div className="dos">
          <AgregarEntrada lista={lista} conLotes={conf.lotes} hacer={hacer} />
          <ContarOAjustar lista={lista} conLotes={conf.lotes} hacer={hacer} />
        </div>
      )}
      {datos.puedeCambiar && <CargarCsv hacer={hacer} />}
      {datos.puedeRastrear && conLotes.length > 0 && <RastrearLote lista={conLotes} />}
      <Movimientos lista={lista} version={version} />
    </div>
  );
}
