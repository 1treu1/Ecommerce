// Dueño de las tablas `personas`, `sesiones` y `actividad`.
import type { Base, Sentencia, Subconsulta } from '../../base/servidor';
import type { Rol } from '../permisos';

// --- La actividad: quién hizo qué. Solo se le agregan filas; al anonimizar a alguien, se les quita el detalle.

/** Quien hace algo. null es la tienda misma (la limpieza de cada noche). */
export type Autor = { id: string; nombre: string } | null;

export const anotar = (db: Base, autor: Autor, accion: string, objeto: string | null = null, detalle: string | null = null): Sentencia =>
  db
    .prepare('INSERT INTO actividad (t, persona, nombre, accion, objeto, detalle) VALUES (?, ?, ?, ?, ?, ?)')
    .bind(Date.now(), autor?.id ?? null, autor?.nombre ?? 'Tienda', accion, objeto, detalle);

/** Quita el texto de lo anotado sobre unos objetos, por si nombra a la persona. Quedan quién, qué hizo y cuándo. */
export const olvidarDetalle = (db: Base, accion: string, objetos: Subconsulta): Sentencia =>
  db.prepare(`UPDATE actividad SET detalle = NULL WHERE accion = ? AND objeto IN (${objetos.sql})`).bind(accion, ...objetos.args);

export async function actividadReciente(db: Base, filtro: string) {
  const sql = `SELECT t, nombre, accion, objeto, detalle FROM actividad
               ${filtro ? 'WHERE nombre LIKE ?1 OR accion LIKE ?1 OR objeto LIKE ?1' : ''} ORDER BY t DESC LIMIT 300`;
  const consulta = filtro ? db.prepare(sql).bind(`%${filtro}%`) : db.prepare(sql);
  return (await consulta.all()).results;
}

// --- Las personas.

export interface Persona {
  id: string;
  correo: string;
  nombre: string;
  rol: Rol;
  precios: number;
  activo: number;
  clave: string | null;
  totp: string | null;
  totp_nuevo: string | null;
  totp_paso: number;
}

const CAMPOS = 'id, correo, nombre, rol, precios, activo, clave, totp, totp_nuevo, totp_paso';

export const personaPorId = (db: Base, id: string) => db.prepare(`SELECT ${CAMPOS} FROM personas WHERE id = ?`).bind(id).first<Persona>();
export const personaPorCorreo = (db: Base, correo: string) => db.prepare(`SELECT ${CAMPOS} FROM personas WHERE correo = ?`).bind(correo).first<Persona>();
export const personaInvitada = (db: Base, huella: string, ahora: number) =>
  db.prepare(`SELECT ${CAMPOS} FROM personas WHERE invitacion = ? AND invitacion_vence > ? AND activo = 1`).bind(huella, ahora).first<Persona>();

const contar = async (consulta: Sentencia) => (await consulta.first<{ n: number }>())?.n ?? 0;
/** Los dueños que ya pueden entrar, con su segundo factor. */
export const duenosListos = (db: Base) => contar(db.prepare("SELECT COUNT(*) AS n FROM personas WHERE rol = 'dueno' AND activo = 1 AND totp IS NOT NULL"));
/** Cuántos dueños activos quedarían sin contar a `id`. */
export const otrosDuenos = (db: Base, id: string) =>
  contar(db.prepare("SELECT COUNT(*) AS n FROM personas WHERE rol = 'dueno' AND activo = 1 AND id <> ?").bind(id));

export async function listaDelEquipo(db: Base, ahora: number) {
  const { results } = await db
    .prepare(
      `SELECT p.id, p.correo, p.nombre, p.rol, p.precios, p.activo, p.creado, p.ultimo_ingreso,
         p.clave IS NOT NULL AS tiene_clave, p.totp IS NOT NULL AS tiene_totp, p.invitacion_vence,
         (SELECT COUNT(*) FROM sesiones s WHERE s.persona = p.id AND s.vence > ?1) AS sesiones
       FROM personas p ORDER BY p.activo DESC, p.nombre`,
    )
    .bind(ahora)
    .all();
  return results;
}

/** La primera cuenta. Si ese correo ya estaba (no terminó de entrar), queda como Dueño y empieza de nuevo. */
export const guardarPrimera = (db: Base, p: { id: string; correo: string; nombre: string; clave: string; yaEstaba: boolean }): Sentencia =>
  p.yaEstaba
    ? db
        .prepare("UPDATE personas SET nombre = ?, rol = 'dueno', activo = 1, clave = ?, totp = NULL, totp_nuevo = NULL, invitacion = NULL WHERE id = ?")
        .bind(p.nombre, p.clave, p.id)
    : db
        .prepare("INSERT INTO personas (id, correo, nombre, rol, precios, activo, clave, creado) VALUES (?, ?, ?, 'dueno', 1, 1, ?, ?)")
        .bind(p.id, p.correo, p.nombre, p.clave, Date.now());

export interface Invitacion {
  huella: string;
  vence: number;
}

export const invitar = (db: Base, p: { id: string; correo: string; nombre: string; rol: Rol; precios: number }, i: Invitacion, quien: string): Sentencia =>
  db
    .prepare(
      'INSERT INTO personas (id, correo, nombre, rol, precios, activo, invitacion, invitacion_vence, creado, creado_por) VALUES (?, ?, ?, ?, ?, 1, ?, ?, ?, ?)',
    )
    .bind(p.id, p.correo, p.nombre, p.rol, p.precios, i.huella, i.vence, Date.now(), quien);

/** Sin clave y sin segundo factor, con un enlace nuevo para empezar otra vez. */
export const volverAInvitar = (db: Base, id: string, i: Invitacion): Sentencia =>
  db
    .prepare('UPDATE personas SET clave = NULL, totp = NULL, totp_nuevo = NULL, invitacion = ?, invitacion_vence = ?, activo = 1 WHERE id = ?')
    .bind(i.huella, i.vence, id);

export const aceptarInvitacion = (db: Base, id: string, clave: string): Sentencia =>
  db.prepare('UPDATE personas SET clave = ?, invitacion = NULL, invitacion_vence = NULL, totp = NULL, totp_nuevo = NULL WHERE id = ?').bind(clave, id);

export const cambiarClave = (db: Base, id: string, clave: string): Sentencia => db.prepare('UPDATE personas SET clave = ? WHERE id = ?').bind(clave, id);
export const cambiarAcceso = (db: Base, id: string, rol: Rol, activo: number, precios: number): Sentencia =>
  db.prepare('UPDATE personas SET rol = ?, activo = ?, precios = ? WHERE id = ?').bind(rol, activo, precios, id);

// --- El segundo factor.

export const proponerTotp = (db: Base, id: string, secreto: string): Sentencia =>
  db.prepare('UPDATE personas SET totp_nuevo = ? WHERE id = ?').bind(secreto, id);
export const activarTotp = (db: Base, id: string, secreto: string, paso: number): Sentencia =>
  db.prepare('UPDATE personas SET totp = ?, totp_nuevo = NULL, totp_paso = ? WHERE id = ?').bind(secreto, paso, id);
/** El último código usado: no sirve dos veces. */
export const anotarPaso = (db: Base, id: string, paso: number): Sentencia => db.prepare('UPDATE personas SET totp_paso = ? WHERE id = ?').bind(paso, id);

// --- Las sesiones. Se guarda la huella del código de la cookie, no el código.

export type FilaSesion = Pick<Persona, 'id' | 'correo' | 'nombre' | 'rol' | 'precios'> & { sesion: string };

export const personaDeSesion = (db: Base, huella: string, ahora: number) =>
  db
    .prepare(
      `SELECT p.id, p.correo, p.nombre, p.rol, p.precios, s.id AS sesion FROM sesiones s JOIN personas p ON p.id = s.persona
       WHERE s.id = ? AND s.vence > ? AND p.activo = 1 AND p.totp IS NOT NULL`,
    )
    .bind(huella, ahora)
    .first<FilaSesion>();

/** Abre una sesión, anota cuándo entró y borra las vencidas. */
export const abrirSesion = (db: Base, s: { huella: string; persona: string; creada: number; vence: number; navegador: string }): Sentencia[] => [
  db.prepare('INSERT INTO sesiones (id, persona, creada, vence, navegador) VALUES (?, ?, ?, ?, ?)').bind(s.huella, s.persona, s.creada, s.vence, s.navegador),
  db.prepare('UPDATE personas SET ultimo_ingreso = ? WHERE id = ?').bind(s.creada, s.persona),
  borrarSesionesVencidas(db, s.creada),
];

export const cerrarSesion = (db: Base, huella: string): Sentencia => db.prepare('DELETE FROM sesiones WHERE id = ?').bind(huella);
export const cerrarSesionesDe = (db: Base, persona: string): Sentencia => db.prepare('DELETE FROM sesiones WHERE persona = ?').bind(persona);
export const cerrarLasDemas = (db: Base, persona: string, menos: string): Sentencia =>
  db.prepare('DELETE FROM sesiones WHERE persona = ? AND id <> ?').bind(persona, menos);
const borrarSesionesVencidas = (db: Base, ahora: number): Sentencia => db.prepare('DELETE FROM sesiones WHERE vence < ?').bind(ahora);

/** Lo que se borra cada noche: la actividad vieja, las sesiones vencidas y las invitaciones que nadie usó. */
export const limpiezaDeEquipo = (db: Base, ahora: number, actividadAntesDe: number): Sentencia[] => [
  db.prepare('DELETE FROM actividad WHERE t < ?').bind(actividadAntesDe),
  borrarSesionesVencidas(db, ahora),
  db.prepare('UPDATE personas SET invitacion = NULL WHERE invitacion_vence < ?').bind(ahora),
];
