import { subtotal, type Linea } from './carrito';
import { cop } from './dinero';

export type FormaDePago = 'contraentrega' | 'anticipado';

export interface Datos {
  nombre: string;
  celular: string;
  ciudad: string;
  departamento: string;
  direccion: string;
  indicaciones: string;
  pago: FormaDePago;
  aceptaDatos: boolean;
  aceptaPromociones: boolean;
}

export const vacio: Datos = {
  nombre: '',
  celular: '',
  ciudad: '',
  departamento: '',
  direccion: '',
  indicaciones: '',
  pago: 'contraentrega',
  aceptaDatos: false,
  aceptaPromociones: false,
};

export const PAGOS: Record<FormaDePago, { titulo: string; detalle: string }> = {
  contraentrega: { titulo: 'Contraentrega', detalle: 'Pagas en efectivo cuando te llega.' },
  anticipado: { titulo: 'Pago anticipado', detalle: 'Te mandamos por WhatsApp cómo pagar.' },
};

/** "300 123 4567" → "3001234567". Devuelve null si no es un celular colombiano. */
export function celular(texto: string): string | null {
  const solo = texto.replace(/\D/g, '').replace(/^57(?=3\d{9}$)/, '');
  return /^3\d{9}$/.test(solo) ? solo : null;
}

export type Errores = Partial<Record<keyof Datos, string>>;

export function validar(d: Datos): Errores {
  const e: Errores = {};
  if (d.nombre.trim().length < 3) e.nombre = 'Escribe tu nombre completo.';
  if (!celular(d.celular)) e.celular = 'Escribe un celular de 10 números, que empiece por 3.';
  if (!d.departamento) e.departamento = 'Elige tu departamento.';
  if (d.ciudad.trim().length < 3) e.ciudad = 'Escribe tu ciudad o municipio.';
  if (d.direccion.trim().length < 6) e.direccion = 'Escribe la dirección completa, con el número.';
  if (!d.aceptaDatos) e.aceptaDatos = 'Para hacer el pedido necesitamos tu autorización.';
  return e;
}

/** Número corto para hablar del pedido: fecha y 4 letras o números fáciles de dictar. */
export function numeroDePedido(hoy: Date, azar: () => number = Math.random): string {
  const letras = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const fecha = hoy.toISOString().slice(2, 10).replace(/-/g, '');
  const cola = Array.from({ length: 4 }, () => letras[Math.floor(azar() * letras.length)]).join('');
  return `${fecha}-${cola}`;
}

export interface Pedido {
  numero: string;
  lineas: Linea[];
  datos: Datos;
  envio: number;
  autorizadoEl: string; // fecha y hora en que aceptó la política de datos
}

export const total = (p: Pick<Pedido, 'lineas' | 'envio'>) => subtotal(p.lineas) + p.envio;

/** "2 × Cajas para zapatos (pack de 6)" */
export function describir(l: Linea): string {
  const pack = l.unidades > 1 ? ` (pack de ${l.unidades})` : '';
  return `${l.cantidad} × ${l.nombre}${pack}`;
}

export function mensaje(p: Pedido): string {
  const d = p.datos;
  return [
    `Hola, quiero hacer el pedido ${p.numero}:`,
    '',
    ...p.lineas.map((l) => `• ${describir(l)}: ${cop(l.precio * l.cantidad)}`),
    `Envío: ${p.envio ? cop(p.envio) : 'incluido'}`,
    `*Total: ${cop(total(p))}*`,
    `Pago: ${PAGOS[d.pago].titulo.toLowerCase()}`,
    '',
    `Nombre: ${d.nombre.trim()}`,
    `Celular: ${celular(d.celular)}`,
    `Dirección: ${d.direccion.trim()}`,
    ...(d.indicaciones.trim() ? [`Indicaciones: ${d.indicaciones.trim()}`] : []),
    `Ciudad: ${d.ciudad.trim()}, ${d.departamento}`,
    '',
    `Autorizo el uso de mis datos para este pedido (${p.autorizadoEl}).`,
    d.aceptaPromociones ? 'También acepto recibir promociones.' : 'No quiero recibir promociones.',
  ].join('\n');
}

export const enlaceWhatsApp = (numero: string, texto: string) =>
  `https://wa.me/${numero}?text=${encodeURIComponent(texto)}`;
