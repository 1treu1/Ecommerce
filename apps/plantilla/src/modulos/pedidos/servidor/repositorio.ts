// Dueño de las tablas `pedidos` y `pedido_historial`. Los productos, el envío y los avisos van en JSON: son la foto de
// lo que se pidió ese día, y no cambian aunque cambie el catálogo.
import type { Base, Sentencia, Subconsulta } from '../../base/servidor';
import type { Linea } from '../../carrito';
import type { Opcion } from '../../envios';
import type { Estado } from '../estados';

export type LineaGuardada = Pick<Linea, 'slug' | 'nombre' | 'presentacion' | 'cantidad' | 'precio' | 'conservacion'>;
export type EnvioGuardado = Pick<Opcion, 'servicioId' | 'empresa' | 'entrega' | 'medio' | 'total' | 'estimada' | 'diasMin' | 'diasMax' | 'termos'>;

/** Un pedido, como está en la base. Los que ya cumplieron su plazo no tienen los datos de la persona. */
export interface Pedido {
  numero: string;
  /** El del enlace de seguimiento. Solo lo tiene el cliente: no sale en ninguna respuesta. */
  codigo: string;
  creado: number;
  actualizado: number | null;
  estado: Estado;
  nombre: string | null;
  celular: string | null;
  direccion: string | null;
  indicaciones: string | null;
  municipio: string;
  departamento: string;
  dane: string | null;
  envio: string | null;
  lineas: string;
  subtotal: number;
  valor_envio: number;
  total: number;
  total_cliente: number | null;
  avisos: string | null;
  mayor_de_edad: number;
  promociones: number;
  prueba: number;
  pide_cancelar: number;
  transportadora: string | null;
  guia: string | null;
  pago_medio: string | null;
  pago_referencia: string | null;
  pago_valor: number | null;
  pago_t: number | null;
  motivo_cancelacion: string | null;
  anonimizado: number;
}

export const porNumero = (db: Base, numero: string) => db.prepare('SELECT * FROM pedidos WHERE numero = ?').bind(numero).first<Pedido>();

// --- Guardar el pedido que llega de la tienda.

type Nuevo = Pick<
  Pedido,
  | 'numero'
  | 'codigo'
  | 'creado'
  | 'nombre'
  | 'celular'
  | 'direccion'
  | 'indicaciones'
  | 'municipio'
  | 'departamento'
  | 'dane'
  | 'subtotal'
  | 'valor_envio'
  | 'total'
  | 'total_cliente'
  | 'mayor_de_edad'
  | 'promociones'
  | 'prueba'
> & { envio: EnvioGuardado | null; lineas: LineaGuardada[]; avisos: string[] };

export const guardar = (db: Base, p: Nuevo): Sentencia[] => [
  db
    .prepare(
      `INSERT INTO pedidos (numero, codigo, creado, actualizado, estado, nombre, celular, direccion, indicaciones, municipio, departamento, dane,
         envio, lineas, subtotal, valor_envio, total, total_cliente, avisos, mayor_de_edad, promociones, prueba)
       VALUES (?, ?, ?, ?, 'nuevo', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .bind(
      p.numero,
      p.codigo,
      p.creado,
      p.creado,
      p.nombre,
      p.celular,
      p.direccion,
      p.indicaciones,
      p.municipio,
      p.departamento,
      p.dane,
      JSON.stringify(p.envio),
      JSON.stringify(p.lineas),
      p.subtotal,
      p.valor_envio,
      p.total,
      p.total_cliente,
      p.avisos.length ? JSON.stringify(p.avisos) : null,
      p.mayor_de_edad,
      p.promociones,
      p.prueba,
    ),
  db
    .prepare("INSERT INTO pedido_historial (numero, t, nombre, a, nota) VALUES (?, ?, 'Cliente', 'nuevo', ?)")
    .bind(p.numero, p.creado, p.prueba ? 'Pedido de prueba' : null),
];

export const pedirCancelacion = (db: Base, numero: string, t: number, motivo: string): Sentencia[] => [
  db.prepare('UPDATE pedidos SET pide_cancelar = 1, actualizado = ? WHERE numero = ?').bind(t, numero),
  db.prepare("INSERT INTO pedido_historial (numero, t, nombre, nota) VALUES (?, ?, 'Cliente', ?)").bind(numero, t, `Pidió cancelar: ${motivo}`),
];

// --- El historial.

export interface Movimiento {
  t: number;
  nombre: string | null;
  de: Estado | null;
  a: Estado | null;
  nota: string | null;
  /** 1: solo la ve el equipo. */
  interna: number;
}

export const historialDe = async (db: Base, numero: string) =>
  (await db.prepare('SELECT t, nombre, de, a, nota, interna FROM pedido_historial WHERE numero = ? ORDER BY t').bind(numero).all<Movimiento>()).results;

type Quien = { id: string; nombre: string };

const anotarCambio = (db: Base, numero: string, t: number, quien: Quien, de: Estado, a: Estado, nota: string): Sentencia =>
  db
    .prepare('INSERT INTO pedido_historial (numero, t, persona, nombre, de, a, nota, interna) VALUES (?, ?, ?, ?, ?, ?, ?, 0)')
    .bind(numero, t, quien.id, quien.nombre, de, a, nota || null);

/** Una nota que solo ve el equipo. */
export const anotarInterna = (db: Base, numero: string, t: number, quien: Quien, nota: string): Sentencia =>
  db
    .prepare('INSERT INTO pedido_historial (numero, t, persona, nombre, de, a, nota, interna) VALUES (?, ?, ?, ?, NULL, NULL, ?, 1)')
    .bind(numero, t, quien.id, quien.nombre, nota);

// --- Los cambios del equipo.

interface CambioDeEstado {
  a: Estado;
  nota: string;
  transportadora: string | null;
  guia: string | null;
}
export const cambiarEstado = (db: Base, p: Pedido, t: number, quien: Quien, { a, nota, transportadora, guia }: CambioDeEstado): Sentencia[] => [
  db
    .prepare(
      `UPDATE pedidos SET estado = ?1, actualizado = ?2, transportadora = ?3, guia = ?4, motivo_cancelacion = COALESCE(?5, motivo_cancelacion),
         pide_cancelar = CASE WHEN ?1 = 'cancelado' THEN 0 ELSE pide_cancelar END WHERE numero = ?6`,
    )
    .bind(a, t, transportadora, guia, a === 'cancelado' ? nota : null, p.numero),
  anotarCambio(db, p.numero, t, quien, p.estado, a, nota),
];

export const tocar = (db: Base, numero: string, t: number): Sentencia => db.prepare('UPDATE pedidos SET actualizado = ? WHERE numero = ?').bind(t, numero);

export const registrarPago = (db: Base, numero: string, t: number, medio: string, referencia: string | null, valor: number): Sentencia =>
  db
    .prepare('UPDATE pedidos SET pago_medio = ?, pago_referencia = ?, pago_valor = ?, pago_t = ?, actualizado = ? WHERE numero = ?')
    .bind(medio, referencia, valor, t, t, numero);

export const cambiarEnvio = (db: Base, numero: string, t: number, transportadora: string | null, guia: string | null): Sentencia =>
  db.prepare('UPDATE pedidos SET transportadora = ?, guia = ?, actualizado = ? WHERE numero = ?').bind(transportadora, guia, t, numero);

// --- La lista del panel.

export interface Filtro {
  desde: number;
  estado: Estado | null;
  /** Solo estos estados: bodega no ve los que faltan por confirmar. */
  visibles: Estado[] | null;
  conPruebas: boolean;
  /** Número, celular, nombre o municipio. */
  texto: string;
  producto: string | null;
}

export async function listar(db: Base, f: Filtro) {
  const condiciones = ['creado >= ?1'];
  const args: (string | number)[] = [f.desde];
  /** Agrega el valor y devuelve cómo se llama en la consulta: ?2, ?3… */
  const valor = (v: string) => `?${args.push(v)}`;
  if (f.estado) condiciones.push(`estado = ${valor(f.estado)}`);
  if (f.visibles) condiciones.push(`estado IN (${f.visibles.map((e) => `'${e}'`).join(',')})`);
  if (!f.conPruebas) condiciones.push('prueba = 0');
  if (f.texto) {
    const t = valor(`%${f.texto}%`);
    condiciones.push(`(numero LIKE ${t} OR celular LIKE ${t} OR nombre LIKE ${t} OR municipio LIKE ${t})`);
  }
  if (f.producto) condiciones.push(`EXISTS (SELECT 1 FROM json_each(pedidos.lineas) WHERE json_extract(value, '$.slug') = ${valor(f.producto)})`);
  const { results } = await db
    .prepare(`SELECT * FROM pedidos WHERE ${condiciones.join(' AND ')} ORDER BY creado DESC LIMIT 1000`)
    .bind(...args)
    .all<Pedido>();
  return results;
}

// --- Las ventas en cifras. Cuentan como venta los pedidos pagados en adelante.

const VENTA = "estado IN ('pagado','preparacion','enviado','entregado')";

export interface Totales {
  pedidos: number;
  ventas: number;
  valor: number;
  cancelados: number;
}

/** Totales, por estado, por día, por producto y por municipio, en ese orden. */
export const ventas = (db: Base, desde: number): Sentencia[] =>
  [
    `SELECT COUNT(*) AS pedidos, SUM(CASE WHEN ${VENTA} THEN 1 ELSE 0 END) AS ventas, SUM(CASE WHEN ${VENTA} THEN total ELSE 0 END) AS valor,
       SUM(CASE WHEN estado = 'cancelado' THEN 1 ELSE 0 END) AS cancelados FROM pedidos WHERE creado >= ?1 AND prueba = 0`,
    `SELECT estado, COUNT(*) AS n FROM pedidos WHERE creado >= ?1 AND prueba = 0 GROUP BY estado`,
    `SELECT date(creado / 1000 - 18000, 'unixepoch') AS dia, COUNT(*) AS pedidos, SUM(CASE WHEN ${VENTA} THEN total ELSE 0 END) AS valor
     FROM pedidos WHERE creado >= ?1 AND prueba = 0 GROUP BY dia ORDER BY dia`,
    `SELECT json_extract(l.value, '$.nombre') || ', ' || json_extract(l.value, '$.presentacion') AS producto,
       SUM(json_extract(l.value, '$.cantidad')) AS unidades, SUM(json_extract(l.value, '$.cantidad') * json_extract(l.value, '$.precio')) AS valor
     FROM pedidos p, json_each(p.lineas) l WHERE p.creado >= ?1 AND p.prueba = 0 AND p.${VENTA} GROUP BY producto ORDER BY valor DESC`,
    `SELECT municipio || ', ' || departamento AS municipio, COUNT(*) AS pedidos, SUM(CASE WHEN ${VENTA} THEN total ELSE 0 END) AS valor
     FROM pedidos WHERE creado >= ?1 AND prueba = 0 GROUP BY municipio, departamento ORDER BY pedidos DESC LIMIT 20`,
  ].map((sql) => db.prepare(sql).bind(desde));

// --- Los datos de una persona.

export const pedidosDelCelular = (db: Base, celular: string): Sentencia =>
  db.prepare('SELECT * FROM pedidos WHERE celular = ? ORDER BY creado DESC').bind(celular);

export const sinPromociones = (db: Base, celular: string): Sentencia => db.prepare('UPDATE pedidos SET promociones = 0 WHERE celular = ?').bind(celular);

export const corregirPedidos = (db: Base, celular: string, nombre: string | null, nuevoCelular: string): Sentencia =>
  db.prepare('UPDATE pedidos SET nombre = COALESCE(?1, nombre), celular = ?2 WHERE celular = ?3 AND anonimizado = 0').bind(nombre, nuevoCelular, celular);

/** Quita los datos de la persona y deja lo demás (productos, valores, fechas), que puede ser soporte de una venta. */
const SIN_PERSONA = "nombre = 'Anonimizado', celular = NULL, direccion = NULL, indicaciones = NULL, anonimizado = 1";

export const anonimizarPedidos = (db: Base, celular: string): Sentencia =>
  db.prepare(`UPDATE pedidos SET ${SIN_PERSONA} WHERE anonimizado = 0 AND celular = ?`).bind(celular);

// --- La limpieza de cada noche.

/** Los que se borran del todo: los de prueba y los que nadie confirmó. */
export const paraBorrar = (pruebaAntesDe: number, nuevoAntesDe: number): Subconsulta => ({
  sql: "SELECT numero FROM pedidos WHERE (prueba = 1 AND creado < ?) OR (estado = 'nuevo' AND creado < ?)",
  args: [pruebaAntesDe, nuevoAntesDe],
});

/**
 * Los que se quedan sin datos de la persona: cancelados viejos y ventas que ya cumplieron su plazo. Se cuenta desde el
 * último movimiento del pedido (cancelación, entrega o reembolso), no desde que se hizo.
 */
export const paraAnonimizar = (canceladoAntesDe: number, ventaAntesDe: number): Subconsulta => ({
  sql: `SELECT numero FROM pedidos WHERE anonimizado = 0
        AND ((estado = 'cancelado' AND COALESCE(actualizado, creado) < ?) OR COALESCE(actualizado, creado) < ?)`,
  args: [canceladoAntesDe, ventaAntesDe],
});

export const cuantos = async (db: Base, cuales: Subconsulta) =>
  (
    await db
      .prepare(`SELECT COUNT(*) AS n FROM (${cuales.sql})`)
      .bind(...cuales.args)
      .first<{ n: number }>()
  )?.n ?? 0;

export const borrarHistorial = (db: Base, cuales: Subconsulta): Sentencia =>
  db.prepare(`DELETE FROM pedido_historial WHERE numero IN (${cuales.sql})`).bind(...cuales.args);
export const borrar = (db: Base, cuales: Subconsulta): Sentencia => db.prepare(`DELETE FROM pedidos WHERE numero IN (${cuales.sql})`).bind(...cuales.args);
export const anonimizar = (db: Base, cuales: Subconsulta): Sentencia =>
  db.prepare(`UPDATE pedidos SET ${SIN_PERSONA} WHERE numero IN (${cuales.sql})`).bind(...cuales.args);
