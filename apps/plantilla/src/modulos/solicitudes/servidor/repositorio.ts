// Dueño de las tablas `solicitudes` y `solicitud_historial`.
import type { Base, Sentencia, Subconsulta } from '../../base/servidor';
import { RECLAMOS_DE_DATOS, type Tipo } from '../../legal';

export type EstadoSolicitud = 'abierta' | 'en-tramite' | 'respondida';

export interface Solicitud {
  radicado: string;
  t: number;
  tipo: Tipo;
  nombre: string;
  celular: string | null;
  correo: string | null;
  pedido: string | null;
  mensaje: string;
  estado: EstadoSolicitud;
  vence: string;
  respuesta: string | null;
  respondida: number | null;
  prueba: number;
  anonimizado: number;
  codigo: string | null;
}

export const existe = async (db: Base, radicado: string) => !!(await db.prepare('SELECT 1 FROM solicitudes WHERE radicado = ?').bind(radicado).first());
export const porRadicado = (db: Base, radicado: string) => db.prepare('SELECT * FROM solicitudes WHERE radicado = ?').bind(radicado).first<Solicitud>();

type Nueva = Omit<Solicitud, 'estado' | 'respuesta' | 'respondida' | 'anonimizado'>;

export const radicar = (db: Base, s: Nueva): Sentencia[] => [
  db
    .prepare(
      "INSERT INTO solicitudes (radicado, t, tipo, nombre, celular, correo, pedido, mensaje, estado, vence, prueba, codigo) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'abierta', ?, ?, ?)",
    )
    .bind(s.radicado, s.t, s.tipo, s.nombre, s.celular, s.correo, s.pedido, s.mensaje, s.vence, s.prueba, s.codigo),
  db.prepare("INSERT INTO solicitud_historial (radicado, t, nombre, a) VALUES (?, ?, 'Cliente', 'abierta')").bind(s.radicado, s.t),
];

/** Las que faltan por responder, y las respondidas que llegaron después de `desde` (0 = todas). */
export async function listar(db: Base, desde: number) {
  const { results } = await db
    .prepare(
      `SELECT radicado, t, tipo, nombre, celular, correo, pedido, estado, vence, respondida, prueba, anonimizado FROM solicitudes
       WHERE estado <> 'respondida' OR t > ? ORDER BY CASE estado WHEN 'respondida' THEN 1 ELSE 0 END, vence, t DESC LIMIT 500`,
    )
    .bind(desde)
    .all();
  return results;
}

export interface Movimiento {
  t: number;
  nombre: string | null;
  de: EstadoSolicitud | null;
  a: EstadoSolicitud | null;
  nota: string | null;
}
export const historialDe = async (db: Base, radicado: string) =>
  (await db.prepare('SELECT t, nombre, de, a, nota FROM solicitud_historial WHERE radicado = ? ORDER BY t').bind(radicado).all<Movimiento>()).results;

interface Cambio {
  t: number;
  a: EstadoSolicitud;
  nota: string;
  persona: { id: string; nombre: string };
}
export function cambiarEstado(db: Base, s: Solicitud, { t, a, nota, persona }: Cambio): Sentencia[] {
  const cambia = a !== s.estado;
  return [
    db
      .prepare(
        `UPDATE solicitudes SET estado = ?1, respuesta = CASE WHEN ?1 = 'respondida' THEN ?2 ELSE respuesta END,
           respondida = CASE WHEN ?1 = 'respondida' THEN ?3 ELSE respondida END WHERE radicado = ?4`,
      )
      .bind(a, nota, t, s.radicado),
    db
      .prepare('INSERT INTO solicitud_historial (radicado, t, persona, nombre, de, a, nota) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .bind(s.radicado, t, persona.id, persona.nombre, cambia ? s.estado : null, cambia ? a : null, nota || null),
  ];
}

// --- Los datos de una persona.

/** El radicado de un reclamo de datos sin responder (Ley 1581, art. 15), o null. */
export async function reclamoEnTramite(db: Base, celular: string): Promise<string | null> {
  const tipos = RECLAMOS_DE_DATOS.map((t) => `'${t}'`).join(', ');
  const fila = await db
    .prepare(`SELECT radicado FROM solicitudes WHERE celular = ? AND tipo IN (${tipos}) AND estado <> 'respondida' LIMIT 1`)
    .bind(celular)
    .first<{ radicado: string }>();
  return fila?.radicado ?? null;
}

export const solicitudesDelCelular = (db: Base, celular: string): Sentencia =>
  db.prepare('SELECT * FROM solicitudes WHERE celular = ? ORDER BY t DESC').bind(celular);

export const corregirSolicitudes = (db: Base, celular: string, nombre: string | null, nuevoCelular: string): Sentencia =>
  db.prepare('UPDATE solicitudes SET nombre = COALESCE(?1, nombre), celular = ?2 WHERE celular = ?3 AND anonimizado = 0').bind(nombre, nuevoCelular, celular);

/** Las solicitudes de una persona que todavía tienen sus datos. */
export const conDatosDe = (celular: string): Subconsulta => ({
  sql: 'SELECT radicado FROM solicitudes WHERE anonimizado = 0 AND celular = ?',
  args: [celular],
});

/**
 * Lo que se le respondió, y lo demás que anotó el equipo, puede nombrar a la persona. Quedan el estado, la fecha y
 * quién lo movió. Va antes de `anonimizar`: después, la subconsulta ya no las encuentra.
 */
export const borrarNotas = (db: Base, cuales: Subconsulta): Sentencia =>
  db.prepare(`UPDATE solicitud_historial SET nota = NULL WHERE radicado IN (${cuales.sql})`).bind(...cuales.args);

/** Quita los datos de la persona, lo que escribió y lo que se le respondió. Quedan el tipo, el estado y las fechas. */
export const anonimizar = (db: Base, cuales: Subconsulta): Sentencia =>
  db
    .prepare(
      `UPDATE solicitudes SET nombre = 'Anonimizado', celular = NULL, correo = NULL, mensaje = '(anonimizado)', respuesta = NULL, anonimizado = 1
       WHERE radicado IN (${cuales.sql})`,
    )
    .bind(...cuales.args);

// --- La limpieza de cada noche.

export const dePrueba = (antesDe: number): Subconsulta => ({ sql: 'SELECT radicado FROM solicitudes WHERE prueba = 1 AND t < ?', args: [antesDe] });
export const ANONIMIZADAS: Subconsulta = { sql: 'SELECT radicado FROM solicitudes WHERE anonimizado = 1', args: [] };

export const borrarHistorial = (db: Base, cuales: Subconsulta): Sentencia =>
  db.prepare(`DELETE FROM solicitud_historial WHERE radicado IN (${cuales.sql})`).bind(...cuales.args);
export const borrar = (db: Base, cuales: Subconsulta): Sentencia =>
  db.prepare(`DELETE FROM solicitudes WHERE radicado IN (${cuales.sql})`).bind(...cuales.args);

/** Una PQR ligada a una venta que todavía se guarda espera a que esa venta se anonimice. */
export const paraAnonimizar = (antesDe: number): Subconsulta => ({
  sql: `SELECT radicado FROM solicitudes WHERE anonimizado = 0 AND estado = 'respondida' AND COALESCE(respondida, t) < ?
        AND NOT EXISTS (SELECT 1 FROM pedidos p WHERE p.numero = solicitudes.pedido AND p.anonimizado = 0 AND p.estado NOT IN ('nuevo', 'cancelado'))`,
  args: [antesDe],
});
