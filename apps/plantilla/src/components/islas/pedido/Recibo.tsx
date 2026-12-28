// El acuse de recibo: número, resumen y enlace para seguirlo. Se puede imprimir o guardar en PDF.
import { useEffect, useRef } from 'react';
import { cop } from '../../../modulos/base';
import { describir, describirEnvio, total, type Pedido } from '../../../modulos/pedidos';
import { negocio } from '../../../negocio';
import IconoWhatsApp from '../../IconoWhatsApp';
import type { Guardado } from './guardar';

export interface Hecho {
  pedido: Pedido;
  /** El mensaje de WhatsApp y el enlace que lo abre escrito. */
  texto: string;
  enlace: string;
}

export function Recibo({ pedido: p, texto, enlace, guardado, prueba, alCorregir }: Hecho & { guardado: Guardado; prueba: boolean; alCorregir: () => void }) {
  const final = useRef<HTMLHeadingElement>(null);
  useEffect(() => final.current?.focus(), []);

  return (
    <div className="flex max-w-[46rem] flex-col gap-6">
      <h1 ref={final} tabIndex={-1} className="text-titulo outline-none">
        {prueba ? 'Así llegaría el pedido' : 'Falta un toque: envíalo'}
      </h1>
      <p className="text-guia leading-snug">
        {prueba
          ? 'La tienda está en modo de prueba, así que no se envió nada. Cuando esté lista, esto se abre en WhatsApp.'
          : 'Se abrió WhatsApp con tu pedido escrito. Dale enviar y te respondemos para confirmar el envío y el pago.'}
      </p>
      <section className="recibo flex flex-col gap-3 border-l-4 border-primary bg-card p-5" aria-labelledby="recibo" data-recibo>
        <h2 id="recibo" className="font-semibold">
          Pedido {p.numero}
        </h2>
        <p className="text-chico" role="status" data-guardado={guardado}>
          {guardado === 'guardando' && 'Guardando el pedido en la tienda…'}
          {guardado === 'listo' && `Quedó guardado el ${p.autorizadoEl.replace(/\.$/, '')}. Guarda este número para hablar de tu pedido.`}
          {guardado === 'fallo' && 'No pudimos guardarlo en la tienda, pero tu mensaje de WhatsApp lleva todo: lo confirmamos por ahí.'}
        </p>
        <ul className="flex flex-col gap-1">
          {p.lineas.map((l) => (
            <li key={l.slug + l.presentacion}>
              {describir(l)}: {cop(l.precio * l.cantidad)}
            </li>
          ))}
          <li>
            Envío a {p.destino.nombre}, {p.destino.departamento}: {p.envio.total ? cop(p.envio.total) : 'sin costo'}
            {p.envio.estimada ? ' (estimado)' : ''}. {describirEnvio(p.envio)}.
          </li>
        </ul>
        <p className="font-semibold">
          Total{p.envio.estimada ? ' estimado' : ''}: {cop(total(p))}. Hoy no pagas nada.
        </p>
        <p className="text-chico">
          Vende: {negocio.vendedor.nombre}
          {negocio.vendedor.nit ? `, NIT ${negocio.vendedor.nit}` : ''}. Para cambios, devoluciones o reclamos, ten a mano este número.
        </p>
        {guardado === 'listo' && p.seguimiento && (
          <p>
            <a className="enlace" href={p.seguimiento} data-seguimiento>
              Ver cómo va mi pedido
            </a>{' '}
            <span className="text-chico">(el enlace también va en tu mensaje de WhatsApp)</span>
          </p>
        )}
      </section>
      <details>
        <summary className="cursor-pointer font-semibold">El mensaje que va por WhatsApp</summary>
        <pre className="mt-3 bg-card p-5 font-sans whitespace-pre-wrap" data-mensaje>
          {texto}
        </pre>
      </details>
      <div className="flex flex-wrap gap-3 print:hidden">
        {!prueba && (
          <a className="boton boton-whatsapp" href={enlace} target="_blank" rel="noopener">
            <IconoWhatsApp />
            Abrir WhatsApp
          </a>
        )}
        <button type="button" className="boton bg-secondary text-foreground" onClick={() => navigator.clipboard?.writeText(texto)}>
          Copiar el pedido
        </button>
        <button type="button" className="boton bg-secondary text-foreground" onClick={() => window.print()}>
          Imprimir o guardar en PDF
        </button>
        <button type="button" className="boton bg-secondary text-foreground" onClick={alCorregir}>
          Corregir algo
        </button>
      </div>
    </div>
  );
}
