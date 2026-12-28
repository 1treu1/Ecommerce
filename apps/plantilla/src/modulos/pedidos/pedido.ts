import { delAlcohol, delFrio } from '../../data/textos';
import { negocio } from '../../negocio';
import { llevaAlcohol, subtotal, type Linea } from '../carrito';
import { celular, cop } from '../base';
import { leyendasAlcohol } from '../legal';
import { saleDelDepartamento, textoDias, type Municipio, type Opcion } from '../envios';
import { pago } from './pagos';

export interface Datos {
  nombre: string;
  celular: string;
  direccion: string;
  indicaciones: string;
  mayorDeEdad: boolean;
  aceptaTerminos: boolean;
  aceptaDatos: boolean;
  aceptaPromociones: boolean;
}

export const vacio: Datos = {
  nombre: '',
  celular: '',
  direccion: '',
  indicaciones: '',
  mayorDeEdad: false,
  aceptaTerminos: false,
  aceptaDatos: false,
  aceptaPromociones: false,
};

export type Errores = Partial<Record<keyof Datos | 'destino' | 'envio', string>>;

export interface Contexto {
  lineas: Linea[];
  destino: Municipio | null;
  envio: Opcion | null;
  hayOpciones: boolean;
}

/** Si el envío llega a la puerta, hace falta la dirección. Si se recoge (en la tienda o en el aeropuerto), no. */
export const pideDireccion = (envio: Pick<Opcion, 'cobertura'> | null) => !!envio && envio.cobertura === 'puerta';

export function validar(d: Datos, { lineas, destino, envio, hayOpciones }: Contexto): Errores {
  const e: Errores = {};
  if (!destino) e.destino = 'Escribe y elige el municipio al que va tu pedido.';
  else if (!hayOpciones) e.envio = 'A tu municipio no llega todo lo que llevas. Mira las opciones de arriba.';
  else if (!envio) e.envio = 'Elige cómo quieres recibirlo.';
  if (d.nombre.trim().length < 3) e.nombre = 'Escribe tu nombre completo.';
  if (!celular(d.celular)) e.celular = 'Escribe un celular de 10 números, que empiece por 3.';
  if (pideDireccion(envio) && d.direccion.trim().length < 6) e.direccion = 'Escribe la dirección completa, con el número.';
  if (llevaAlcohol(lineas) && !d.mayorDeEdad) e.mayorDeEdad = delAlcohol.sinConfirmar;
  if (!d.aceptaTerminos) e.aceptaTerminos = 'Para hacer el pedido debes aceptar los términos.';
  if (!d.aceptaDatos) e.aceptaDatos = 'Para hacer el pedido necesitamos tu autorización para usar tus datos.';
  return e;
}

/** El código secreto del enlace de seguimiento: 24 letras y números al azar. Solo lo tiene el cliente. */
export function codigoDeSeguimiento(azar: (n: number) => Uint8Array = (n) => crypto.getRandomValues(new Uint8Array(n))): string {
  const letras = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
  return Array.from(azar(24), (b) => letras[b % 64]).join('');
}

/** El enlace donde el cliente ve cómo va su pedido. El código va después de #: no llega a ningún servidor. */
export const enlaceDeSeguimiento = (sitio: string, numero: string, codigo: string) => `${sitio.replace(/\/$/, '')}/pedido/estado/#n=${numero}&c=${codigo}`;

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
  destino: Municipio;
  envio: Opcion;
  autorizadoEl: string; // fecha y hora en que aceptó los términos y la política de datos
  seguimiento?: string; // el enlace para ver cómo va el pedido
}

export const total = (p: Pick<Pedido, 'lineas' | 'envio'>) => subtotal(p.lineas) + p.envio.total;

/** El alcohol que sale del departamento viaja con su guía de transporte (la tornaguía). */
export const requiereTornaguia = (p: Pick<Pedido, 'lineas' | 'destino'>) => llevaAlcohol(p.lineas) && saleDelDepartamento(p.destino.codigo);

/** "2 × Café en grano, 500 g" */
export const describir = (l: Linea) => `${l.cantidad} × ${l.nombre}, ${l.presentacion}`;

/** "Carga aérea. Lo recoges en el aeropuerto de Pereira. 1 a 2 días hábiles. 1 termo de icopor" */
export function describirEnvio(o: Opcion): string {
  const partes = [o.empresa, o.entrega, o.diasMax > 0 ? `${textoDias(o)} hábiles` : ''];
  if (o.termos) partes.push(delFrio.empaque(o.termos));
  return partes.filter(Boolean).join('. ');
}

export function mensaje(p: Pedido): string {
  const d = p.datos;
  const o = p.envio;
  return [
    `Hola, quiero hacer el pedido ${p.numero}:`,
    '',
    ...p.lineas.map((l) => `• ${describir(l)}: ${cop(l.precio * l.cantidad)}`),
    `Envío a ${p.destino.nombre}, ${p.destino.departamento}: ${o.total ? cop(o.total) : 'sin costo'}${o.estimada ? ' (estimado)' : ''}`,
    `  ${describirEnvio(o)}.`,
    `*Total${o.estimada ? ' estimado' : ''}: ${cop(total(p))}*`,
    pago.enElMensaje,
    ...(requiereTornaguia(p) ? [delAlcohol.saleDelDepartamento] : []),
    ...(llevaAlcohol(p.lineas) ? ['Confirmo que tengo 18 años o más.', ...leyendasAlcohol] : []),
    '',
    `Nombre: ${d.nombre.trim()}`,
    `Celular: ${celular(d.celular)}`,
    ...(d.direccion.trim() ? [`Dirección: ${d.direccion.trim()}`] : []),
    ...(d.indicaciones.trim() ? [`Indicaciones: ${d.indicaciones.trim()}`] : []),
    '',
    `Acepté los términos y autoricé el uso de mis datos para este pedido (${p.autorizadoEl}).`,
    ...(negocio.modulos.promociones ? [d.aceptaPromociones ? 'También acepto recibir promociones.' : 'No quiero recibir promociones.'] : []),
    ...(p.seguimiento ? ['', `Para ver cómo va: ${p.seguimiento}`] : []),
  ].join('\n');
}
