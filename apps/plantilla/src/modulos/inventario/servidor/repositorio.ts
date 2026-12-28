// Dueño de las tablas `inventario` (los movimientos) e `inventario_control` (las presentaciones que se controlan).
// Las existencias salen de sumar movimientos: solo se agregan filas, nada se edita. La base no deja apartar más de
// lo disponible (migrations/0006_inventario.sql).
import type { Base, Sentencia, Subconsulta } from '../../base/servidor';
import type { Control, Existencia, LoteConExistencias, LoteDePresentacion, MotivoAjuste, TipoMovimiento } from '../inventario';

/** Un movimiento, como está en la base. */
export interface Fila {
  id: number;
  t: number;
  slug: string;
  etiqueta: string;
  tipo: TipoMovimiento;
  d_existencias: number;
  d_reservado: number;
  lote: string | null;
  vence: string | null;
  costo: number | null;
  pedido: string | null;
  motivo: MotivoAjuste | null;
  nota: string | null;
  nombre: string | null;
}

export interface Presentacion {
  slug: string;
  etiqueta: string;
}

interface Nuevo extends Presentacion {
  t: number;
  tipo: TipoMovimiento;
  dExistencias: number;
  dReservado?: number;
  lote: string | null;
  vence?: string | null;
  costo?: number | null;
  pedido?: string;
  motivo?: MotivoAjuste;
  nota?: string | null;
}
type Quien = { id: string; nombre: string };

// --- Escribir.

export const agregar = (db: Base, m: Nuevo, quien: Quien): Sentencia =>
  db
    .prepare(
      `INSERT INTO inventario (t, slug, etiqueta, tipo, d_existencias, d_reservado, lote, vence, costo, pedido, motivo, nota, persona, nombre)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .bind(
      m.t,
      m.slug,
      m.etiqueta,
      m.tipo,
      m.dExistencias,
      m.dReservado ?? 0,
      m.lote,
      m.vence ?? null,
      m.costo ?? null,
      m.pedido ?? null,
      m.motivo ?? null,
      m.nota ?? null,
      quien.id,
      quien.nombre,
    );

/** Desde su primera entrada o conteo. Si ya se controlaba, queda como estaba. */
export const empezarAControlar = (db: Base, x: Presentacion, t: number): Sentencia =>
  db
    .prepare('INSERT INTO inventario_control (slug, etiqueta, activo, umbral, desde) VALUES (?, ?, 1, NULL, ?) ON CONFLICT (slug, etiqueta) DO NOTHING')
    .bind(x.slug, x.etiqueta, t);

export const guardarControl = (db: Base, x: Presentacion, activo: number, umbral: number | null): Sentencia =>
  db.prepare('UPDATE inventario_control SET activo = ?, umbral = ? WHERE slug = ? AND etiqueta = ?').bind(activo, umbral, x.slug, x.etiqueta);

/** Lo que movieron unos pedidos que se borran del todo (los de prueba). */
export const borrarDePedidos = (db: Base, cuales: Subconsulta): Sentencia =>
  db.prepare(`DELETE FROM inventario WHERE pedido IN (${cuales.sql})`).bind(...cuales.args);

// --- Leer.

const controles = (db: Base) => db.prepare('SELECT slug, etiqueta, activo, umbral FROM inventario_control');
const existencias = (db: Base) =>
  db.prepare('SELECT slug, etiqueta, SUM(d_existencias) AS existencias, SUM(d_reservado) AS reservado FROM inventario GROUP BY slug, etiqueta');

/** Lo que se controla y lo que hay. */
export async function cuentas(db: Base) {
  const [c, e] = await db.batch([controles(db), existencias(db)]);
  return { controles: c.results as unknown as Control[], existencias: e.results as unknown as Existencia[] };
}

const lotes = (db: Base, x: Presentacion) =>
  db
    .prepare(
      `SELECT lote, MIN(vence) AS vence, MIN(t) AS desde, SUM(d_existencias) AS cantidad
       FROM inventario WHERE slug = ? AND etiqueta = ? GROUP BY lote`,
    )
    .bind(x.slug, x.etiqueta);
export const lotesDe = async (db: Base, x: Presentacion) => (await lotes(db, x).all<LoteConExistencias>()).results;

export interface CostoPorUnidad extends Presentacion {
  costo: number;
}

/** Lo que muestra la pestaña «Inventario»: cuentas, lotes, costo promedio y los últimos movimientos. */
export async function todo(db: Base) {
  const [c, e, l, k, m] = await db.batch([
    controles(db),
    existencias(db),
    db.prepare(`SELECT slug, etiqueta, lote, MIN(vence) AS vence, MIN(t) AS desde, SUM(d_existencias) AS cantidad
                FROM inventario GROUP BY slug, etiqueta, lote HAVING SUM(d_existencias) <> 0 ORDER BY vence IS NULL, vence, desde`),
    db.prepare(`SELECT slug, etiqueta, ROUND(SUM(costo * d_existencias) * 1.0 / SUM(d_existencias)) AS costo
                FROM inventario WHERE tipo = 'entrada' AND costo IS NOT NULL AND d_existencias > 0 GROUP BY slug, etiqueta`),
    db.prepare(
      'SELECT id, t, slug, etiqueta, tipo, d_existencias, d_reservado, lote, vence, pedido, motivo, nota, nombre FROM inventario ORDER BY id DESC LIMIT 60',
    ),
  ]);
  return {
    controles: c.results as unknown as Control[],
    existencias: e.results as unknown as Existencia[],
    lotes: l.results as unknown as LoteDePresentacion[],
    costos: k.results as unknown as CostoPorUnidad[],
    movimientos: m.results as unknown as Omit<Fila, 'costo'>[],
  };
}

export async function movimientos(db: Base, desde: number, de: Presentacion | null) {
  const { results } = await db
    .prepare(
      `SELECT id, t, slug, etiqueta, tipo, d_existencias, d_reservado, lote, vence, costo, pedido, motivo, nota, nombre FROM inventario
       WHERE t >= ?${de ? ' AND slug = ? AND etiqueta = ?' : ''} ORDER BY id DESC LIMIT 5000`,
    )
    .bind(desde, ...(de ? [de.slug, de.etiqueta] : []))
    .all<Fila>();
  return results;
}

export const controlDe = (db: Base, x: Presentacion) =>
  db
    .prepare('SELECT activo, umbral FROM inventario_control WHERE slug = ? AND etiqueta = ?')
    .bind(x.slug, x.etiqueta)
    .first<{ activo: number; umbral: number | null }>();

/** Lo que hay de una presentación (o de un lote suyo) y si se controla. */
export async function hayDe(db: Base, x: Presentacion, lote: string | null) {
  const [c, suma, l] = await db.batch([
    db.prepare('SELECT activo FROM inventario_control WHERE slug = ? AND etiqueta = ?').bind(x.slug, x.etiqueta),
    db
      .prepare(`SELECT COALESCE(SUM(d_existencias), 0) AS hay FROM inventario WHERE slug = ? AND etiqueta = ?${lote ? ' AND lote = ?' : ''}`)
      .bind(x.slug, x.etiqueta, ...(lote ? [lote] : [])),
    lotes(db, x),
  ]);
  return {
    controlada: c.results.length > 0,
    hay: Number((suma.results[0] as { hay?: number } | undefined)?.hay ?? 0),
    lotes: l.results as unknown as LoteConExistencias[],
  };
}

export type DelPedido = Pick<Fila, 't' | 'slug' | 'etiqueta' | 'tipo' | 'd_existencias' | 'd_reservado' | 'lote'>;

/** Lo que ya movió un pedido y qué presentaciones se controlan hoy. */
export async function delPedido(db: Base, numero: string) {
  const [c, m] = await db.batch([
    db.prepare('SELECT slug, etiqueta FROM inventario_control WHERE activo = 1'),
    db.prepare('SELECT t, slug, etiqueta, tipo, d_existencias, d_reservado, lote FROM inventario WHERE pedido = ? ORDER BY id').bind(numero),
  ]);
  return { controladas: c.results as unknown as Presentacion[], movimientos: m.results as unknown as DelPedido[] };
}

/** Los pedidos que salieron con un lote, para avisarles si hay que retirarlo. */
export async function pedidosConLote(db: Base, x: Presentacion, lote: string) {
  const { results } = await db
    .prepare(
      `SELECT i.pedido AS numero, -SUM(i.d_existencias) AS cantidad, MIN(i.t) AS salio, p.estado, p.nombre, p.celular, p.municipio, p.departamento, p.anonimizado
       FROM inventario i LEFT JOIN pedidos p ON p.numero = i.pedido
       WHERE i.slug = ? AND i.etiqueta = ? AND i.lote = ? AND i.tipo IN ('salida', 'devolucion') AND i.pedido IS NOT NULL
       GROUP BY i.pedido HAVING SUM(i.d_existencias) < 0 ORDER BY salio`,
    )
    .bind(x.slug, x.etiqueta, lote)
    .all();
  return results;
}
