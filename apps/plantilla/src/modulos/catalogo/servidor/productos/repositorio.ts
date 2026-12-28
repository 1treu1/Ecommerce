// Dueño de las tablas `ajustes` (lo que el panel cambió de cada producto) y `cambios` (el historial de esos cambios).
import type { Base, Sentencia } from '../../../base/servidor';
import type { Ajuste } from '../../ajustes';

export interface FilaAjuste {
  slug: string;
  datos: string;
  actualizado: number;
}

export const ajustesGuardados = async (db: Base) => (await db.prepare('SELECT slug, datos, actualizado FROM ajustes').all<FilaAjuste>()).results;

export const ajusteDe = async (db: Base, slug: string) =>
  (await db.prepare('SELECT datos FROM ajustes WHERE slug = ?').bind(slug).first<{ datos: string }>())?.datos ?? null;

/** Guarda lo de un producto; con null lo borra, y vuelve a lo de los archivos. */
export const guardarAjuste = (db: Base, slug: string, ajuste: Ajuste | null, t: number): Sentencia =>
  ajuste
    ? db
        .prepare(
          'INSERT INTO ajustes (slug, datos, actualizado) VALUES (?1, ?2, ?3) ON CONFLICT (slug) DO UPDATE SET datos = excluded.datos, actualizado = excluded.actualizado',
        )
        .bind(slug, JSON.stringify(ajuste), t)
    : db.prepare('DELETE FROM ajustes WHERE slug = ?').bind(slug);

export const anotarCambio = (db: Base, c: { t: number; slug: string; texto: string; persona: string; nombre: string }): Sentencia =>
  db.prepare('INSERT INTO cambios (t, slug, texto, persona, nombre) VALUES (?, ?, ?, ?, ?)').bind(c.t, c.slug, c.texto, c.persona, c.nombre);

export const ultimosCambios = async (db: Base) =>
  (await db.prepare('SELECT t, slug, texto, nombre FROM cambios ORDER BY t DESC, rowid ASC LIMIT 40').all()).results;
