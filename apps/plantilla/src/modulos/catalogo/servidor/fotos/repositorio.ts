// Dueño de las tablas `fotos` y `galerias`, y de los archivos del depósito (R2).
import type { R2Bucket } from '@cloudflare/workers-types';
import type { Base, Sentencia } from '../../../base/servidor';

export interface FilaFoto {
  id: string;
  slug: string;
  alt: string;
  pie: string | null;
  origen: string;
  permiso: string;
  ancho: number;
  alto: number;
  /** Los anchos que se guardaron: [200, 800, 1600]. */
  anchos: number[];
  tipo: string;
  creado: number;
  persona: string | null;
}

/** Lo cambiado en el panel para un producto: el orden, las fotos de los archivos que se ocultan y las subidas. */
export interface Galeria {
  orden: string[];
  ocultas: string[];
  subidas: FilaFoto[];
}

export async function galeriasGuardadas(db: Base): Promise<Record<string, Galeria>> {
  const [galerias, fotos] = await db.batch([db.prepare('SELECT slug, orden, ocultas FROM galerias'), db.prepare('SELECT * FROM fotos ORDER BY creado')]);
  const salida: Record<string, Galeria> = {};
  for (const r of galerias.results as { slug: string; orden: string; ocultas: string }[]) {
    try {
      salida[r.slug] = { orden: JSON.parse(r.orden), ocultas: JSON.parse(r.ocultas), subidas: [] };
    } catch {
      // una fila dañada no tumba la tienda
    }
  }
  for (const r of fotos.results as (Omit<FilaFoto, 'anchos'> & { anchos: string })[]) {
    (salida[r.slug] ??= { orden: [], ocultas: [], subidas: [] }).subidas.push({ ...r, anchos: JSON.parse(r.anchos) });
  }
  return salida;
}

export const guardarOrden = (db: Base, slug: string, orden: string[], ocultas: string[]): Sentencia =>
  db
    .prepare(
      'INSERT INTO galerias (slug, orden, ocultas, actualizado) VALUES (?1, ?2, ?3, ?4) ON CONFLICT (slug) DO UPDATE SET orden = ?2, ocultas = ?3, actualizado = ?4',
    )
    .bind(slug, JSON.stringify(orden), JSON.stringify(ocultas), Date.now());

export const guardarFoto = (db: Base, f: FilaFoto): Sentencia =>
  db
    .prepare('INSERT INTO fotos (id, slug, alt, pie, origen, permiso, ancho, alto, anchos, tipo, creado, persona) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
    .bind(f.id, f.slug, f.alt, f.pie, f.origen, f.permiso, f.ancho, f.alto, JSON.stringify(f.anchos), f.tipo, f.creado, f.persona);

export const cambiarFoto = (db: Base, f: Pick<FilaFoto, 'id' | 'alt' | 'origen' | 'permiso' | 'pie'>): Sentencia =>
  db.prepare('UPDATE fotos SET alt = ?, origen = ?, permiso = ?, pie = ? WHERE id = ?').bind(f.alt, f.origen, f.permiso, f.pie, f.id);

export const borrarFoto = (db: Base, id: string): Sentencia => db.prepare('DELETE FROM fotos WHERE id = ?').bind(id);

// --- Los archivos: un mismo nombre nunca cambia de contenido, así que se pueden guardar para siempre en las cachés.

const nombreDe = (id: string, ancho: number | string, ext: string) => `productos/${id}-${ancho}.${ext}`;
const extensionDe = (tipo: string) => (tipo === 'image/jpeg' ? 'jpg' : 'webp');

export const archivoGuardado = (deposito: R2Bucket, id: string, ancho: string, ext: string) => deposito.get(nombreDe(id, ancho, ext));

export const guardarArchivos = (deposito: R2Bucket, id: string, tipo: string, archivos: [ancho: number, archivo: Blob][]) =>
  Promise.all(archivos.map(([w, a]) => deposito.put(nombreDe(id, w, extensionDe(tipo)), a.stream() as never, { httpMetadata: { contentType: tipo } })));

export const borrarArchivos = (deposito: R2Bucket, f: FilaFoto) => deposito.delete(f.anchos.map((w) => nombreDe(f.id, w, extensionDe(f.tipo))));
