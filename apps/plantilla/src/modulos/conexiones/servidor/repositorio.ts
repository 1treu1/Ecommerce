// Dueño de las tablas `sales` e `intentos`.
import type { Base, Sentencia } from '../../base/servidor';

/** La sal de un día, o null si todavía nadie ha entrado. */
export const salDe = async (db: Base, dia: string): Promise<string | null> =>
  (await db.prepare('SELECT sal FROM sales WHERE dia = ?').bind(dia).first<{ sal: string }>())?.sal ?? null;

export const guardarSal = (db: Base, dia: string, sal: string) => db.prepare('INSERT OR IGNORE INTO sales (dia, sal) VALUES (?, ?)').bind(dia, sal).run();

/** Los intentos de alguien desde un momento. */
export async function contarIntentos(db: Base, quien: string, desde: number): Promise<number> {
  const fila = await db.prepare('SELECT COUNT(*) AS n FROM intentos WHERE quien = ? AND t > ?').bind(quien, desde).first<{ n: number }>();
  return fila?.n ?? 0;
}

export const anotarIntento = (db: Base, quien: string, t: number) => db.prepare('INSERT INTO intentos (quien, t) VALUES (?, ?)').bind(quien, t).run();

export const borrarIntentosDeAntes = (db: Base, t: number): Sentencia => db.prepare('DELETE FROM intentos WHERE t < ?').bind(t);

/** Al empezar un día se borran las sales anteriores: sin la de ayer, nadie puede rehacer las huellas de ayer. */
export const sentenciasParaOlvidar = (db: Base, hoy: string, intentosDeAntes: number): Sentencia[] => [
  db.prepare('DELETE FROM sales WHERE dia <> ?').bind(hoy),
  borrarIntentosDeAntes(db, intentosDeAntes),
];
