// Cómo se paga, según negocio.pagos.formas. La página nunca cobra: el pago se acuerda por WhatsApp o se hace al recibir.
// Todas las frases que hablan del pago salen de aquí: el carrito, el mensaje, los estados del pedido y las políticas.
import { negocio } from '../../negocio';

export type FormaDePago = (typeof negocio.pagos.formas)[number];

export interface ComoSePaga {
  /** La línea del mensaje de WhatsApp. */
  enElMensaje: string;
  /** Bajo el total, en el carrito y en el pedido. */
  enElCarrito: string;
  /** Lo que ve el cliente cuando su pedido queda confirmado. */
  alConfirmar: string;
  /** Lo que el equipo le escribe al confirmar. */
  paraPagar: string;
  /** En los términos y condiciones. */
  enLosTerminos: string;
  /** ¿Puede haber un pago antes de enviar? Sin eso, el seguimiento no muestra el paso «Pago recibido». */
  pagaAntes: boolean;
}

export function comoSePaga(formas: readonly FormaDePago[]): ComoSePaga {
  const antes = formas.includes('acordado');
  const alRecibir = formas.includes('contra-entrega');
  if (antes && alRecibir)
    return {
      enElMensaje: 'Pago: lo acordamos por WhatsApp, antes de enviarlo o al recibirlo.',
      enElCarrito: 'Hoy no pagas nada en la página: por WhatsApp acordamos si pagas antes del envío o al recibir.',
      alConfirmar: 'Confirmamos tu pedido. Lo pagas como lo acordamos por WhatsApp: antes del envío o al recibirlo.',
      paraPagar: 'Puedes pagar antes del envío, con los datos que te mandamos aquí mismo, o al recibirlo. ¿Cómo prefieres?',
      enLosTerminos: 'Puedes pagar antes del envío, con los datos que te mandamos por WhatsApp al confirmar el pedido, o al recibirlo.',
      pagaAntes: true,
    };
  if (alRecibir)
    return {
      enElMensaje: 'Pago: contra entrega, al recibir el pedido.',
      enElCarrito: 'Hoy no pagas nada en la página: pagas al recibir el pedido.',
      alConfirmar: 'Confirmamos tu pedido. Lo pagas al recibirlo.',
      paraPagar: 'Lo pagas al recibirlo.',
      enLosTerminos: 'Pagas al recibir el pedido (contra entrega).',
      pagaAntes: false,
    };
  if (antes)
    return {
      enElMensaje: 'Pago: lo acordamos por WhatsApp.',
      enElCarrito: 'Hoy no pagas nada en la página: al confirmar el pedido acordamos el pago por WhatsApp.',
      alConfirmar: 'Confirmamos tu pedido. Falta el pago que acordamos por WhatsApp.',
      paraPagar: 'Para pagar: te mandamos aquí mismo los datos. ¿Cómo prefieres pagar?',
      enLosTerminos: 'Al confirmar el pedido te mandamos por WhatsApp los datos para pagar. Lo despachamos cuando recibimos el pago.',
      pagaAntes: true,
    };
  // Sin formas de pago la tienda no sale de prueba (src/modulos/ficha/falta.ts): esto solo se ve mientras tanto.
  return {
    enElMensaje: 'Pago: por confirmar.',
    enElCarrito: 'Hoy no pagas nada en la página. La forma de pago está por confirmar: te la decimos por WhatsApp.',
    alConfirmar: 'Confirmamos tu pedido. Te escribimos por WhatsApp para acordar el pago.',
    paraPagar: 'Te escribimos aquí mismo para acordar el pago.',
    enLosTerminos: 'La forma de pago está por confirmar: te la decimos por WhatsApp antes de despachar.',
    pagaAntes: true,
  };
}

/** Los de esta tienda. */
export const pago = comoSePaga(negocio.pagos.formas);

/** «transferencia y efectivo», o «por confirmar». */
export const mediosDePago = negocio.pagos.medios.length ? new Intl.ListFormat('es').format(negocio.pagos.medios) : 'por confirmar';
