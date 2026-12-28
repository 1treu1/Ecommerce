// Dueño de las tablas `consentimientos` y `textos_legales`. A los consentimientos solo se les agregan filas: lo
// único que se les quita, cuando se cumple el plazo o la persona lo pide, son sus datos.
import type { Base, Sentencia, Subconsulta } from '../../base/servidor';

export type Origen = 'pedido' | 'solicitud' | 'panel';

export interface Consentimiento {
  t: number;
  origen: Origen;
  referencia: string;
  nombre: string | null;
  celular: string | null;
  documento: string;
  version: string | null;
  huella_texto: string | null;
  casilla: string;
  acepto: number;
  ip: string | null;
  navegador: string | null;
  /** Resume los datos de la persona: si después se borran, el sello sigue cuadrando. */
  huella_persona: string;
  sello: string;
}
export type FilaConsentimiento = Consentimiento & { id: number };

export interface TextoLegal {
  huella: string;
  documento: string;
  version: string;
  texto: string;
  visto: number;
}

// --- Las políticas.

export const guardarTexto = (db: Base, x: TextoLegal) =>
  db
    .prepare('INSERT OR IGNORE INTO textos_legales (huella, documento, version, texto, visto) VALUES (?, ?, ?, ?, ?)')
    .bind(x.huella, x.documento, x.version, x.texto, x.visto)
    .run();

export const textoPorHuella = (db: Base, huella: string) =>
  db.prepare('SELECT huella, documento, version, texto, visto FROM textos_legales WHERE huella = ?').bind(huella).first<TextoLegal>();

export const versionesGuardadas = async (db: Base) =>
  (await db.prepare('SELECT huella, documento, version, visto FROM textos_legales ORDER BY documento, visto DESC').all<Omit<TextoLegal, 'texto'>>()).results;

export async function textosPorHuella(db: Base, huellas: string[]): Promise<TextoLegal[]> {
  if (!huellas.length) return [];
  const sql = `SELECT huella, documento, version, texto, visto FROM textos_legales WHERE huella IN (${huellas.map(() => '?').join(',')})`;
  return (
    await db
      .prepare(sql)
      .bind(...huellas)
      .all<TextoLegal>()
  ).results;
}

// --- Las autorizaciones.

export const insertarConsentimiento = (db: Base, c: Consentimiento): Sentencia =>
  db
    .prepare(
      `INSERT INTO consentimientos (t, origen, referencia, nombre, celular, documento, version, huella_texto, casilla, acepto, ip, navegador, huella_persona, sello)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .bind(
      c.t,
      c.origen,
      c.referencia,
      c.nombre,
      c.celular,
      c.documento,
      c.version,
      c.huella_texto,
      c.casilla,
      c.acepto,
      c.ip,
      c.navegador,
      c.huella_persona,
      c.sello,
    );

/** Las de un pedido o una solicitud. */
export const consentimientosDe = async (db: Base, referencia: string) =>
  (await db.prepare('SELECT * FROM consentimientos WHERE referencia = ? ORDER BY id').bind(referencia).all<FilaConsentimiento>()).results;

export const consentimientosDelCelular = (db: Base, celular: string): Sentencia =>
  db.prepare('SELECT * FROM consentimientos WHERE celular = ? ORDER BY id').bind(celular);

// --- Borrar o dejar sin datos de la persona. Quien llama dice cuáles, con una subconsulta sobre su propia tabla.

const SIN_PERSONA = 'nombre = NULL, celular = NULL, ip = NULL, navegador = NULL';
const CON_PERSONA = '(nombre IS NOT NULL OR celular IS NOT NULL OR ip IS NOT NULL)';

export const borrarConsentimientos = (db: Base, origen: Origen, cuales: Subconsulta): Sentencia =>
  db.prepare(`DELETE FROM consentimientos WHERE origen = '${origen}' AND referencia IN (${cuales.sql})`).bind(...cuales.args);

export const quitarPersona = (db: Base, origen: Origen, cuales: Subconsulta): Sentencia =>
  db.prepare(`UPDATE consentimientos SET ${SIN_PERSONA} WHERE origen = '${origen}' AND ${CON_PERSONA} AND referencia IN (${cuales.sql})`).bind(...cuales.args);

export const quitarPersonaDelCelular = (db: Base, celular: string): Sentencia =>
  db.prepare(`UPDATE consentimientos SET ${SIN_PERSONA} WHERE ${CON_PERSONA} AND celular = ?`).bind(celular);

/** Los retiros de promociones hechos desde el panel, cuando se cumple su plazo. */
export const olvidarRetirosViejos = (db: Base, antesDe: number): Sentencia =>
  db.prepare(`UPDATE consentimientos SET ${SIN_PERSONA} WHERE origen = 'panel' AND t < ? AND ${CON_PERSONA}`).bind(antesDe);
