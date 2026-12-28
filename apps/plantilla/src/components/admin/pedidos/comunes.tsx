// Lo que comparten las partes de la pestaña «Pedidos».
import { ESTADOS, type Estado } from '../../../modulos/pedidos';

export interface Linea {
  slug: string;
  nombre: string;
  presentacion: string;
  cantidad: number;
  precio: number;
  conservacion?: string;
}
export interface Detalle {
  numero: string;
  creado: number;
  estado: Estado;
  nombre: string;
  celular: string;
  direccion: string | null;
  indicaciones: string | null;
  municipio: string;
  departamento: string;
  lineas: Linea[];
  envio: { empresa: string; entrega: string; total: number; estimada: boolean; termos?: number } | null;
  subtotal: number;
  valor_envio: number;
  total: number;
  total_cliente: number | null;
  avisos: string[];
  mayor_de_edad: number;
  promociones: number;
  transportadora: string | null;
  guia: string | null;
  pago_medio: string | null;
  pago_referencia: string | null;
  pago_valor: number | null;
  pago_t: number | null;
  motivo_cancelacion: string | null;
  pide_cancelar: number;
  prueba: number;
  anonimizado: number;
  historial: { t: number; nombre: string | null; de: string | null; a: string | null; nota: string | null; interna: number }[];
  consentimientos: { id: number; t: number; documento: string; version: string | null; casilla: string; acepto: number; valido: boolean }[];
  enlace: string;
  siguientes: Estado[];
  reclamoEnTramite: string | null;
  inventario: InventarioDelPedido | null;
}
export interface InventarioDelPedido {
  movimientos: { t: number; slug: string; etiqueta: string; tipo: 'reserva' | 'liberacion' | 'salida' | 'devolucion'; cantidad: number; lote: string | null }[];
  sugeridos: { slug: string; etiqueta: string; porciones: { lote: string | null; cantidad: number }[] }[];
}

/** Manda un cambio del pedido y lo vuelve a leer. `despues` corre si salió bien, para limpiar el formulario. */
export type Hacer = (ruta: string, cuerpo: unknown, listo: string, despues?: () => void) => Promise<void>;

/** Lo que se escribe de la transportadora y la guía: lo comparten el cambio a «Enviado» y la tarjeta del envío. */
export interface Guia {
  transportadora: string;
  guia: string;
}

export const llevaAlcohol = (p: Detalle) => p.lineas.some((l) => l.conservacion === 'alcohol');

export function EtiquetaEstado({ estado }: { estado: Estado }) {
  return <span className={`etiqueta-estado estado-${estado}`}>{ESTADOS[estado]?.nombre ?? estado}</span>;
}
