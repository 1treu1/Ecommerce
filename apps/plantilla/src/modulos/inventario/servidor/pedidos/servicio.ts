// Lo que un pedido le hace al inventario: aparta al confirmarse, descuenta al salir y suma si vuelve en buen estado.
// Con el inventario apagado en negocio.ts, nada de esto mueve ni dice nada.
import { negocio } from '../../../../negocio';
import type { Contexto, Sentencia } from '../../../base/servidor';
import { catalogoBase } from '../../../catalogo/servidor';
import type { PersonaConSesion } from '../../../equipo/servidor';
import {
  agruparLineas,
  clave,
  faltantes,
  nombreDe,
  planDeMovimientos,
  repartirLotes,
  type DatosDelPedido,
  type Efecto,
  type Movimiento,
} from '../../inventario';
import { estados } from '../existencias/servicio';
import * as repo from '../repositorio';

const conf = { ...negocio.inventario, activo: negocio.modulos.inventario };

/** Lo que hace falta saber de un pedido. `lineas` viene como está en la base. */
interface PedidoGuardado {
  numero: string;
  lineas: string;
}
const lineasDe = (p: PedidoGuardado) => agruparLineas(JSON.parse(p.lineas));

type Tipo = Movimiento['tipo'];
const VERBO: Partial<Record<Tipo, string>> = { reserva: 'apartó', liberacion: 'liberó', salida: 'sacó', devolucion: 'devolvió' };
/** Cuántas movió: lo apartado se cuenta aparte de lo que hay en la bodega. */
const cuantas = (tipo: Tipo, existencias: number, reservado: number) => Math.abs(tipo === 'reserva' || tipo === 'liberacion' ? reservado : existencias);

/**
 * Los movimientos que deja un cambio de estado, listos para ir en el mismo batch que el cambio: si la base dice que no
 * alcanza, no se guarda nada. `texto` los cuenta para el historial: "Inventario: apartó 2 de Delantal, Talla M."
 */
export async function movimientosDePedido(
  ctx: Contexto,
  p: PedidoGuardado,
  efecto: Efecto,
  yo: PersonaConSesion,
): Promise<{ pasos: Sentencia[]; texto: string }> {
  if (!efecto || !conf.activo) return { pasos: [], texto: '' };
  const lineas = lineasDe(p);
  const { controladas, movimientos } = await repo.delPedido(ctx.db, p.numero);
  const datos: DatosDelPedido = { controladas: new Set(controladas.map((c) => clave(c.slug, c.etiqueta))), reservado: {}, salidas: {}, lotes: {} };
  for (const m of movimientos) {
    const k = clave(m.slug, m.etiqueta);
    datos.reservado[k] = (datos.reservado[k] ?? 0) + m.d_reservado;
    if (m.tipo === 'salida') (datos.salidas[k] ??= []).push({ lote: m.lote, cantidad: -m.d_existencias });
  }
  if (efecto === 'sacar') {
    for (const l of lineas) {
      const k = clave(l.slug, l.etiqueta);
      if (datos.controladas.has(k)) datos.lotes[k] = await repo.lotesDe(ctx.db, l);
    }
  }
  const plan = planDeMovimientos(efecto, lineas, datos);
  const t = Date.now();
  const catalogo = await catalogoBase(ctx);
  const partes = plan.map((m) => {
    const lote = m.lote ? ` (lote ${m.lote})` : '';
    return `${VERBO[m.tipo]} ${cuantas(m.tipo, m.dExistencias, m.dReservado)} de ${nombreDe(catalogo, m.slug, m.etiqueta)}${lote}`;
  });
  return {
    pasos: plan.map((m) => repo.agregar(ctx.db, { ...m, t, pedido: p.numero }, yo)),
    texto: partes.length ? `Inventario: ${partes.join('; ')}.` : '',
  };
}

/** Por qué no alcanza para confirmar un pedido. */
export async function textoDeFaltantes(ctx: Contexto, p: PedidoGuardado): Promise<string> {
  const lista = faltantes(lineasDe(p), await estados(ctx.db));
  return `No alcanza el inventario para confirmarlo. ${lista.join(' ')} Registra la entrada en «Inventario» o habla con el cliente.`.replace(/\s+/g, ' ');
}

/** Lo que el pedido movió del inventario y, si todavía no sale (`porSalir`), de qué lotes conviene sacarlo. */
export async function inventarioDePedido(ctx: Contexto, p: PedidoGuardado, porSalir: boolean) {
  if (!conf.activo) return null;
  const { controladas, movimientos } = await repo.delPedido(ctx.db, p.numero);
  const seControla = new Set(controladas.map((c) => clave(c.slug, c.etiqueta)));
  const sugeridos = [];
  if (conf.lotes && porSalir) {
    for (const { slug, etiqueta, cantidad } of lineasDe(p)) {
      if (!seControla.has(clave(slug, etiqueta))) continue;
      const lotes = await repo.lotesDe(ctx.db, { slug, etiqueta });
      if (lotes.some((x) => x.lote)) sugeridos.push({ slug, etiqueta, porciones: repartirLotes(lotes, cantidad) });
    }
  }
  return {
    movimientos: movimientos.map((m) => ({
      t: m.t,
      slug: m.slug,
      etiqueta: m.etiqueta,
      tipo: m.tipo,
      cantidad: cuantas(m.tipo, m.d_existencias, m.d_reservado),
      lote: m.lote,
    })),
    sugeridos,
  };
}
