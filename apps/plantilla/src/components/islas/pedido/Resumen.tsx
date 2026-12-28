// Lo que lleva el pedido y cuánto cuesta. Va de primeras: la ley pide mostrarlo antes de pedir.
import { cop } from '../../../modulos/base';
import { llevaAlcohol, subtotal, type Linea } from '../../../modulos/carrito';
import type { Opcion } from '../../../modulos/envios';
import { leyendasAlcohol } from '../../../modulos/legal';
import { pago } from '../../../modulos/pedidos';
import { negocio } from '../../../negocio';
import Lineas from '../Lineas';

/** Sin opción de envío todavía, el total es solo el de los productos. */
export const totalDe = (lineas: Linea[], envio: Opcion | null) => subtotal(lineas) + (envio?.total ?? 0);

export function Resumen({ lineas, envio, avisos }: { lineas: Linea[]; envio: Opcion | null; avisos: string[] }) {
  const estimado = envio?.estimada ?? true;
  return (
    <section className="flex flex-col gap-8 self-start lg:sticky lg:top-8 lg:col-start-2 lg:row-start-1" aria-labelledby="resumen">
      <h1 id="resumen" className="text-titulo">
        Tu pedido
      </h1>
      {avisos.length > 0 && (
        <div role="status" className="bg-accent p-4 text-accent-foreground">
          {avisos.map((a) => (
            <p key={a}>{a}</p>
          ))}
        </div>
      )}
      <Lineas lineas={lineas} />
      <dl className="grid grid-cols-[1fr_auto] gap-y-2">
        <dt>Productos</dt>
        <dd className="text-right">{cop(subtotal(lineas))}</dd>
        <dt>Envío{envio && estimado ? ' (estimado)' : ''}</dt>
        <dd className="text-right">{envio ? (envio.total ? cop(envio.total) : 'Gratis') : 'Elige tu municipio'}</dd>
        <dt className="text-guia font-semibold">Total{estimado ? ' estimado' : ''}</dt>
        <dd className="text-right text-guia font-semibold">{cop(totalDe(lineas, envio))}</dd>
      </dl>
      {llevaAlcohol(lineas) && <p className="border-l-4 border-primary pl-3 font-semibold">{leyendasAlcohol.join(' ')}</p>}
      <p className="text-chico">
        {estimado && `La tarifa de envío desde ${negocio.origen.nombre} es estimada: te confirmamos el valor por WhatsApp antes de enviar. `}
        {pago.enElCarrito}{' '}
        <a className="enlace" href="/politicas/cambios/" target="_blank">
          Cambios y devoluciones
        </a>
        .
      </p>
    </section>
  );
}
