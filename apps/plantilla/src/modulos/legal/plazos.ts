// Plazos de respuesta y de conservación. Salen de la matriz legal (documentos/matriz-legal.md, en la carpeta de la
// tienda): si la matriz cambia, se cambian aquí. Las políticas (datos y PQR), el panel, la limpieza y los documentos de
// la tienda leen de este archivo.
import { hoyEnColombia, sumarHabiles } from '../base';
import { negocio } from '../../negocio';

export type Tipo = 'peticion' | 'queja' | 'reclamo' | 'reversion' | 'datos-consulta' | 'datos-correccion' | 'datos-supresion' | 'datos-revocar';

export const TIPOS: Record<Tipo, { nombre: string; dias: number; grupo: 'pqr' | 'datos' }> = {
  peticion: { nombre: 'Petición', dias: 15, grupo: 'pqr' },
  queja: { nombre: 'Queja', dias: 15, grupo: 'pqr' },
  reclamo: { nombre: 'Reclamo', dias: 15, grupo: 'pqr' },
  // Ley 1480 art. 51 y Decreto 587 de 2016: el radicado, con su fecha y hora, sirve de constancia de la queja.
  reversion: { nombre: 'Reversión del pago (compra con tarjeta o PSE)', dias: 15, grupo: 'pqr' },
  // Ley 1581 de 2012: las consultas se responden en 10 días hábiles y los reclamos en 15.
  'datos-consulta': { nombre: 'Consultar mis datos', dias: 10, grupo: 'datos' },
  'datos-correccion': { nombre: 'Corregir mis datos', dias: 15, grupo: 'datos' },
  'datos-supresion': { nombre: 'Borrar mis datos', dias: 15, grupo: 'datos' },
  // Con las promociones apagadas (negocio.modulos.promociones), no se nombran.
  'datos-revocar': {
    nombre: negocio.modulos.promociones ? 'Dejar de recibir promociones o retirar mi autorización' : 'Retirar mi autorización',
    dias: 15,
    grupo: 'datos',
  },
};

/** Reclamos de datos (Ley 1581, art. 15): mientras no se respondan, los datos llevan la leyenda «reclamo en trámite». */
export const RECLAMOS_DE_DATOS: Tipo[] = ['datos-correccion', 'datos-supresion', 'datos-revocar'];

export const esTipo = (t: unknown): t is Tipo => typeof t === 'string' && t in TIPOS;

/** "AAAA-MM-DD": el día hábil en que vence la respuesta, contado desde el día en que llegó. */
export const venceEl = (tipo: Tipo, llego: Date = new Date()) => sumarHabiles(hoyEnColombia(llego), TIPOS[tipo].dias).toISOString().slice(0, 10);

/** Cuánto se guarda cada cosa. La tarea diaria del Worker borra o anonimiza lo vencido. */
export const CONSERVAR = {
  /** Un pedido que nadie confirmó: el cliente quizá ni envió el WhatsApp. */
  pedidoSinConfirmarDias: 30,
  /** Pedidos de prueba. */
  pruebaDias: 1,
  /** Pedidos cancelados: se anonimizan 3 años después de cancelados (CPACA art. 52; Ley 1480 art. 58). */
  canceladoAnos: 3,
  /** Pedidos con venta: se anonimizan 10 años después de su último movimiento (C. de Comercio art. 60; Ley 1480 art. 50 e). */
  ventaAnos: 10,
  /** PQR y solicitudes de datos: se anonimizan 3 años después de respondidas, salvo que sigan ligadas a una venta guardada. */
  solicitudAnos: 3,
  /** Registro de actividad del panel. */
  actividadAnos: 3,
  /** Retiros de promociones hechos desde el panel: la prueba se guarda 3 años y luego queda sin datos de la persona. */
  retiroAnos: 3,
  /** Lo borrado en D1 sigue en las copias de recuperación (Time Travel) hasta este número de días. */
  copiasDias: 30,
} as const;
