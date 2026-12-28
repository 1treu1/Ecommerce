// Los estados de un pedido, cómo se pasa de uno a otro y qué se le escribe al cliente en cada uno.
// Lo usan el Worker (que valida cada cambio), el panel y la página de seguimiento.
import { delEquipo } from '../../data/textos';
import { pago } from './pagos';
import type { Permiso } from '../equipo';
import type { Efecto } from '../inventario';

export type Estado = 'nuevo' | 'confirmado' | 'pagado' | 'preparacion' | 'enviado' | 'entregado' | 'cancelado' | 'devuelto';

export const ESTADOS: Record<Estado, { nombre: string; cliente: string; siguientes: Estado[] }> = {
  nuevo: {
    nombre: 'Nuevo',
    cliente: 'Recibimos tu pedido. Te escribimos por WhatsApp para confirmar el envío y el pago.',
    siguientes: ['confirmado', 'cancelado'],
  },
  confirmado: {
    nombre: 'Confirmado',
    cliente: pago.alConfirmar,
    siguientes: ['pagado', 'preparacion', 'cancelado'],
  },
  pagado: {
    nombre: 'Pago recibido',
    cliente: 'Recibimos tu pago. Pronto lo preparamos.',
    siguientes: ['preparacion', 'cancelado', 'devuelto'],
  },
  preparacion: {
    nombre: 'En preparación',
    cliente: 'Estamos preparando tu pedido.',
    siguientes: ['enviado', 'cancelado', 'devuelto'],
  },
  enviado: {
    nombre: 'Enviado',
    cliente: 'Tu pedido va en camino.',
    siguientes: ['entregado', 'devuelto'],
  },
  entregado: {
    nombre: 'Entregado',
    cliente: `Tu pedido fue entregado. ${delEquipo.gracias}`,
    siguientes: ['devuelto'],
  },
  cancelado: {
    nombre: 'Cancelado',
    cliente: 'Este pedido se canceló.',
    siguientes: [],
  },
  devuelto: {
    nombre: 'Devuelto o reembolsado',
    cliente: 'Este pedido se devolvió o se reembolsó.',
    siguientes: [],
  },
};

export const LISTA_ESTADOS = Object.keys(ESTADOS) as Estado[];
export const esEstado = (e: unknown): e is Estado => typeof e === 'string' && e in ESTADOS;

/** Los estados que bodega puede poner. Lo demás (confirmar, pagos, cancelar) es de ventas o del dueño. */
const DE_BODEGA: Estado[] = ['preparacion', 'enviado', 'entregado'];
/** Bodega solo ve pedidos ya confirmados. */
export const VISIBLES_PARA_BODEGA: Estado[] = ['confirmado', 'pagado', 'preparacion', 'enviado', 'entregado'];

/** ¿Se puede pasar de `de` a `a` con estos permisos? Devuelve el motivo si no. */
export function puedeCambiar(de: Estado, a: Estado, permisos: Permiso[]): string | null {
  if (de === a) return 'El pedido ya está en ese estado.';
  if (!ESTADOS[de].siguientes.includes(a)) return `De «${ESTADOS[de].nombre}» no se puede pasar a «${ESTADOS[a].nombre}».`;
  if (permisos.includes('pedidos.todo')) return null;
  if (permisos.includes('pedidos.bodega') && DE_BODEGA.includes(a)) return null;
  return 'Tu rol no puede poner ese estado.';
}

/** Mientras no haya salido, el cliente puede pedir que se cancele. */
export const sePuedeCancelar = (e: Estado) => ['nuevo', 'confirmado', 'pagado', 'preparacion'].includes(e);

/** Confirmado y todavía en la bodega: el inventario tiene apartado lo suyo. */
const POR_SALIR: Estado[] = ['confirmado', 'pagado', 'preparacion'];
export const estaPorSalir = (e: Estado) => POR_SALIR.includes(e);

/**
 * Qué le pasa al inventario cuando un pedido cambia de estado.
 * - Confirmar aparta. Un pedido «Nuevo» no aparta: muchos nunca se confirman.
 * - Enviar descuenta (lo apartado se vuelve salida, con sus lotes).
 * - Cancelar o reembolsar antes de que salga libera lo apartado.
 * - Una devolución después de salir solo suma si el producto volvió a la bodega en buen estado.
 */
export function efectoDeCambio(de: Estado, a: Estado, volvioEnBuenEstado = false): Efecto {
  if (a === 'confirmado' && de === 'nuevo') return 'reservar';
  if (a === 'enviado') return 'sacar';
  if ((a === 'cancelado' || a === 'devuelto') && estaPorSalir(de)) return 'liberar';
  if (a === 'devuelto' && (de === 'enviado' || de === 'entregado')) return volvioEnBuenEstado ? 'devolver' : null;
  return null;
}

/** «Hola Ana, te escribimos de la tienda por tu pedido 261212-AB12.» Así empieza todo lo que el equipo le escribe al cliente. */
export const saludar = (nombre: string | null | undefined, asunto: string) =>
  `Hola${nombre ? ` ${nombre.split(' ')[0]}` : ''}, ${delEquipo.saludo} por tu ${asunto}.`;

/** El mensaje que el equipo le manda al cliente por WhatsApp en cada estado. */
export function mensajeAlCliente(
  e: Estado,
  p: {
    numero: string;
    nombre?: string | null;
    total?: number;
    valorEnvio?: number;
    envio?: { empresa: string; entrega: string } | null;
    transportadora?: string | null;
    guia?: string | null;
    enlace?: string;
  },
  cop: (n: number) => string,
): string {
  const hola = saludar(p.nombre, `pedido ${p.numero}`);
  // El acuse de recibo (Ley 1480, art. 50 lit. d) lleva el tiempo de entrega, el precio exacto con
  // impuestos, el envío y la forma de pago, a más tardar el día siguiente al pedido.
  const acuse = [
    p.total ? `Total: ${cop(p.total)}, con impuestos incluidos` + (p.valorEnvio ? `, de los que ${cop(p.valorEnvio)} son del envío.` : '.') : '',
    p.envio ? `Envío: ${p.envio.empresa}. ${p.envio.entrega}.` : '',
  ]
    .filter(Boolean)
    .join('\n');
  const cuerpo: Record<Estado, string> = {
    nuevo: ['Lo recibimos y lo estamos revisando.', acuse].filter(Boolean).join('\n'),
    confirmado: ['Lo confirmamos.', acuse, pago.paraPagar].filter(Boolean).join('\n'),
    pagado: 'Recibimos tu pago. ¡Gracias! Te avisamos cuando salga.',
    preparacion: 'Lo estamos preparando.',
    enviado: `Ya salió${p.transportadora ? ` con ${p.transportadora}` : ''}${p.guia ? `, guía ${p.guia}` : ''}.`,
    entregado: 'Nos dicen que ya lo recibiste. ¿Llegó todo bien?',
    cancelado: 'Lo cancelamos, como hablamos.',
    devuelto: 'Registramos la devolución o el reembolso.',
  };
  return [hola, cuerpo[e], p.enlace ? `Puedes ver cómo va aquí: ${p.enlace}` : ''].filter(Boolean).join('\n');
}
