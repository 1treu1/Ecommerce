// Ver el inventario: lo que hay, lo que avisa, los movimientos y quién se llevó un lote.
import { negocio } from '../../../../negocio';
import { enColombia } from '../../../base';
import { fechaYHora, hojaCsv, type Base, type Contexto } from '../../../base/servidor';
import type { Ajustes } from '../../../catalogo';
import { catalogoBase } from '../../../catalogo/servidor';
import { puede } from '../../../equipo';
import { anotar, type PersonaConSesion } from '../../../equipo/servidor';
import { ajustesConInventario, alertas, clave, estadoInventario, MOTIVOS_AJUSTE, nombreDe, TIPOS_MOVIMIENTO, type EstadoPresentacion } from '../../inventario';
import * as repo from '../repositorio';

const conf = { ...negocio.inventario, activo: negocio.modulos.inventario };

/** Cómo está hoy cada presentación que se controla. */
export async function estados(db: Base): Promise<EstadoPresentacion[]> {
  const { controles, existencias } = await repo.cuentas(db);
  return estadoInventario(controles, existencias, conf.umbral);
}

/** Lo que el inventario le cambia al catálogo: lo agotado y el tope del carrito. Con el inventario apagado, nada. */
export const conExistencias = async (db: Base, ajustes: Ajustes): Promise<Ajustes> =>
  conf.activo ? ajustesConInventario(ajustes, await estados(db), conf.mostrarUltimas) : ajustes;

const porClave = <T extends repo.Presentacion>(filas: T[]) => new Map(filas.map((f) => [clave(f.slug, f.etiqueta), f]));

function estadoEnElPanel(e: EstadoPresentacion | undefined) {
  if (!e) return 'sin-control';
  if (e.negativo) return 'negativo';
  if (e.agotado) return 'agotado';
  return e.bajo ? 'bajo' : 'bien';
}

/** Todo lo de la pestaña «Inventario», también las presentaciones que todavía no se controlan. */
export async function resumen(ctx: Contexto, yo: PersonaConSesion) {
  const catalogo = await catalogoBase(ctx);
  const datos = await repo.todo(ctx.db);
  const deHoy = estadoInventario(datos.controles, datos.existencias, conf.umbral);
  const [control, cuenta, estado, costos] = [porClave(datos.controles), porClave(datos.existencias), porClave(deHoy), porClave(datos.costos)];
  const presentaciones = catalogo.flatMap((p) =>
    p.presentaciones.map(({ etiqueta }) => {
      const k = clave(p.slug, etiqueta);
      const c = control.get(k);
      const existencias = Number(cuenta.get(k)?.existencias ?? 0);
      const reservado = Number(cuenta.get(k)?.reservado ?? 0);
      const costo = costos.get(k)?.costo ?? null;
      return {
        slug: p.slug,
        nombre: p.nombre,
        etiqueta,
        controlada: !!c,
        activa: !!c?.activo,
        umbral: c?.umbral ?? null,
        existencias,
        reservado,
        disponible: existencias - reservado,
        estado: estadoEnElPanel(estado.get(k)),
        lotes: datos.lotes.filter((l) => l.slug === p.slug && l.etiqueta === etiqueta).map(({ lote, vence, cantidad }) => ({ lote, vence, cantidad })),
        costo,
        valor: costo !== null && existencias > 0 ? Math.round(costo * existencias) : null,
      };
    }),
  );
  return {
    configuracion: { lotes: conf.lotes, umbral: conf.umbral, mostrarUltimas: conf.mostrarUltimas, venceProntoDias: conf.venceProntoDias },
    puedeCambiar: puede(yo, 'inventario'),
    puedeRastrear: puede(yo, 'pedidos'),
    presentaciones,
    alertas: alertas(deHoy, datos.lotes, catalogo, enColombia(Date.now()).dia, conf.venceProntoDias),
    movimientos: datos.movimientos,
    motivos: MOTIVOS_AJUSTE,
    tipos: TIPOS_MOVIMIENTO,
  };
}

const haceDias = (dias: number) => Date.now() - dias * 86400_000;

export async function movimientos(ctx: Contexto, dias: number, de: repo.Presentacion | null) {
  const filas = await repo.movimientos(ctx.db, haceDias(dias), de);
  return { movimientos: filas.slice(0, 500), total: filas.length };
}

const CAMPOS = ['fecha', 'producto', 'presentacion', 'movimiento', 'existencias', 'apartado', 'lote', 'vence', 'costo', 'pedido', 'motivo', 'nota', 'quien'];

/** Los movimientos en una hoja para Excel. */
export async function hoja(ctx: Contexto, yo: PersonaConSesion, dias: number, de: repo.Presentacion | null) {
  const filas = await repo.movimientos(ctx.db, haceDias(dias), de);
  await anotar(ctx.db, yo, 'inventario.exportar', null, `${filas.length} movimientos, ${dias} días`).run();
  const catalogo = await catalogoBase(ctx);
  const contenido = hojaCsv(
    CAMPOS,
    filas.map((m) => [
      fechaYHora(m.t),
      catalogo.find((p) => p.slug === m.slug)?.nombre ?? m.slug,
      m.etiqueta,
      TIPOS_MOVIMIENTO[m.tipo] ?? m.tipo,
      m.d_existencias,
      m.d_reservado,
      m.lote,
      m.vence,
      m.costo,
      m.pedido,
      m.motivo && (MOTIVOS_AJUSTE[m.motivo] ?? m.motivo),
      m.nota,
      m.nombre,
    ]),
  );
  return { nombre: `inventario-${enColombia(Date.now()).dia}.csv`, contenido };
}

/** ¿Quién llevó este lote? Para retirarlo si hace falta. */
export async function quienLlevo(ctx: Contexto, yo: PersonaConSesion, x: repo.Presentacion, lote: string) {
  const pedidos = await repo.pedidosConLote(ctx.db, x, lote);
  const catalogo = await catalogoBase(ctx);
  await anotar(ctx.db, yo, 'inventario.lote', nombreDe(catalogo, x.slug, x.etiqueta), `Lote ${lote}: ${pedidos.length} pedidos`).run();
  return { pedidos };
}
