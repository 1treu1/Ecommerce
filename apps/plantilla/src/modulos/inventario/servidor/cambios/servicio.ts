// Cambiar el inventario desde el panel: entradas, ajustes, conteos y qué se controla. Después de cada cambio se olvida
// lo recordado del catálogo, para que la tienda muestre lo agotado en menos de un minuto.
import { negocio } from '../../../../negocio';
import { problema, textoEnLinea, type Contexto, type Cuerpo, type Problema, type Sentencia } from '../../../base/servidor';
import { catalogoBase, olvidarAjustes } from '../../../catalogo/servidor';
import { anotar, type PersonaConSesion } from '../../../equipo/servidor';
import {
  CANTIDAD_MAXIMA,
  esMotivo,
  leerFecha,
  limpiarEntrada,
  MOTIVOS_AJUSTE,
  nombreDe,
  repartirLotes,
  type EntradaInventario,
  type MotivoAjuste,
} from '../../inventario';
import * as repo from '../repositorio';

const conf = negocio.inventario;
const FILAS_POR_CARGA = 200;

const SIN_CONTROL = problema('Esa presentación todavía no se controla: registra primero una entrada o un conteo.');
const NO_EXISTE = problema('Esa presentación no existe en la tienda.');

const entero = (v: unknown) => (v === '' || v === null || v === undefined ? NaN : Number(v));
const conSigno = (n: number) => `${n > 0 ? '+' : ''}${n}`;
const loteDe = (e: Cuerpo) => (conf.lotes ? textoEnLinea(e.lote, 40) || null : null);

async function guardar(ctx: Contexto, pasos: Sentencia[]) {
  await ctx.db.batch(pasos);
  await olvidarAjustes(ctx);
}

// --- Entradas.

/** Registra una o varias entradas (también el CSV). Todas o ninguna. */
export async function entradas(ctx: Contexto, yo: PersonaConSesion, e: Cuerpo): Promise<Problema | object> {
  const catalogo = await catalogoBase(ctx);
  const filas: unknown[] = Array.isArray(e.filas) ? e.filas : [];
  if (!filas.length) return problema('No hay entradas para guardar.');
  if (filas.length > FILAS_POR_CARGA) return problema(`Son muchas filas: carga hasta ${FILAS_POR_CARGA} a la vez.`);
  const limpias: EntradaInventario[] = [];
  for (const [i, f] of filas.entries()) {
    const r = limpiarEntrada(f, catalogo, conf.lotes);
    if ('error' in r) return problema(filas.length > 1 ? `Fila ${i + 1}: ${r.error}` : r.error);
    limpias.push(r.entrada);
  }
  const t = Date.now();
  const unidades = limpias.reduce((s, x) => s + x.cantidad, 0);
  const [una] = limpias;
  const [que, detalle] =
    limpias.length === 1
      ? [nombreDe(catalogo, una.slug, una.etiqueta), `${una.cantidad}${una.lote ? ` · lote ${una.lote}` : ''}`]
      : [`${limpias.length} entradas`, `${unidades} unidades`];
  await guardar(ctx, [
    ...limpias.flatMap(({ cantidad, ...x }) => [
      repo.empezarAControlar(ctx.db, x, t),
      repo.agregar(ctx.db, { ...x, t, tipo: 'entrada', dExistencias: cantidad }, yo),
    ]),
    anotar(ctx.db, yo, 'inventario.entrada', que, detalle),
  ]);
  return { ok: true, guardadas: limpias.length, unidades };
}

// --- Ajustes y conteos.

interface Elegida extends repo.Presentacion {
  nombre: string;
}

/** La presentación que llegó del panel, si la tienda la vende. */
async function presentacionDe(ctx: Contexto, e: Cuerpo): Promise<Elegida | null> {
  const catalogo = await catalogoBase(ctx);
  const slug = String(e.slug ?? '');
  const etiqueta = String(e.etiqueta ?? '');
  const existe = catalogo.some((p) => p.slug === slug && p.presentaciones.some((x) => x.etiqueta === etiqueta));
  return existe ? { slug, etiqueta, nombre: nombreDe(catalogo, slug, etiqueta) } : null;
}

type Actual = Awaited<ReturnType<typeof repo.hayDe>>;
interface Diferencia {
  lote: string | null;
  cantidad: number;
  motivo: MotivoAjuste;
  nota: string | null;
}

/** Los movimientos de un ajuste. Lo que sale sin decir de qué lote se reparte desde el que vence antes. */
function ajustar(ctx: Contexto, yo: PersonaConSesion, { slug, etiqueta }: Elegida, actual: Actual, d: Diferencia): Sentencia[] {
  const t = Date.now();
  const repartir = d.cantidad < 0 && !d.lote && conf.lotes;
  const porciones = repartir
    ? repartirLotes(actual.lotes, -d.cantidad).map((p) => ({ lote: p.lote, cantidad: -p.cantidad }))
    : [{ lote: d.lote, cantidad: d.cantidad }];
  return porciones.map(({ lote, cantidad }) => {
    const vence = lote ? (actual.lotes.find((l) => l.lote === lote)?.vence ?? null) : null;
    return repo.agregar(ctx.db, { t, slug, etiqueta, tipo: 'ajuste', dExistencias: cantidad, lote, vence, motivo: d.motivo, nota: d.nota }, yo);
  });
}

/** Sacar o sumar a mano: merma, daño, vencido u otro. */
export async function ajuste(ctx: Contexto, yo: PersonaConSesion, e: Cuerpo): Promise<Problema | object> {
  const x = await presentacionDe(ctx, e);
  if (!x) return NO_EXISTE;
  const cantidad = entero(e.cantidad);
  if (!Number.isInteger(cantidad) || cantidad === 0 || Math.abs(cantidad) > CANTIDAD_MAXIMA)
    return problema('Escribe cuántas salen o entran (un número entero).');
  const { motivo } = e;
  if (!esMotivo(motivo) || motivo === 'conteo') return problema('Elige el motivo del ajuste.');
  const nota = textoEnLinea(e.nota, 200) || null;
  if (motivo === 'otro' && !nota) return problema('Con «Otro», escribe qué pasó.');
  const lote = loteDe(e);
  const actual = await repo.hayDe(ctx.db, x, lote);
  if (!actual.controlada) return SIN_CONTROL;
  await guardar(ctx, [
    ...ajustar(ctx, yo, x, actual, { lote, cantidad, motivo, nota }),
    anotar(ctx.db, yo, 'inventario.ajuste', x.nombre, `${conSigno(cantidad)} · ${MOTIVOS_AJUSTE[motivo]}${nota ? ` · ${nota}` : ''}`),
  ]);
  return { ok: true };
}

/**
 * Un conteo físico: se escribe lo que hay y se registra la diferencia como ajuste. Si la presentación no se
 * controlaba, es el conteo inicial: desde aquí se controla (con 0, queda agotada).
 */
export async function conteo(ctx: Contexto, yo: PersonaConSesion, e: Cuerpo): Promise<Problema | object> {
  const x = await presentacionDe(ctx, e);
  if (!x) return NO_EXISTE;
  const contado = entero(e.contado);
  if (!Number.isInteger(contado) || contado < 0 || contado > CANTIDAD_MAXIMA) return problema('Escribe cuántas contaste (un número entero, 0 si no hay).');
  const lote = loteDe(e);
  const nota = textoEnLinea(e.nota, 200) || null;
  const actual = await repo.hayDe(ctx.db, x, lote);
  if (!actual.controlada) return conteoInicial(ctx, yo, x, { contado, lote, nota, vence: e.vence });

  const diferencia = contado - actual.hay;
  const enLote = lote ? ` · lote ${lote}` : '';
  if (diferencia === 0) {
    await anotar(ctx.db, yo, 'inventario.conteo', x.nombre, `Cuadra: ${contado}${enLote}`).run();
    return { ok: true, diferencia };
  }
  await guardar(ctx, [
    ...ajustar(ctx, yo, x, actual, { lote, cantidad: diferencia, motivo: 'conteo', nota }),
    anotar(ctx.db, yo, 'inventario.conteo', x.nombre, `Había ${actual.hay} en el sistema, se contaron ${contado} (${conSigno(diferencia)})${enLote}`),
  ]);
  return { ok: true, diferencia };
}

interface Contado {
  contado: number;
  lote: string | null;
  nota: string | null;
  vence: unknown;
}

async function conteoInicial(ctx: Contexto, yo: PersonaConSesion, x: Elegida, c: Contado): Promise<Problema | object> {
  const { slug, etiqueta } = x;
  const { contado, lote } = c;
  const conFecha = conf.lotes && !!c.vence;
  const vence = conFecha ? leerFecha(c.vence) : null;
  if (conFecha && !vence) return problema('La fecha de vencimiento no es válida. Escríbela como 31/03/2027.');
  const t = Date.now();
  const entrada = { t, slug, etiqueta, tipo: 'entrada', dExistencias: contado, lote, vence, motivo: 'conteo', nota: c.nota ?? 'Conteo inicial' } as const;
  await guardar(ctx, [
    repo.empezarAControlar(ctx.db, x, t),
    ...(contado > 0 ? [repo.agregar(ctx.db, entrada, yo)] : []),
    anotar(ctx.db, yo, 'inventario.conteo', x.nombre, `Conteo inicial: ${contado}`),
  ]);
  return { ok: true, inicial: true, diferencia: contado };
}

// --- Qué se controla.

/** Dejar de controlar, volver a controlar o cambiar desde cuántas avisa. */
export async function control(ctx: Contexto, yo: PersonaConSesion, e: Cuerpo): Promise<Problema | object> {
  const x = await presentacionDe(ctx, e);
  if (!x) return NO_EXISTE;
  const antes = await repo.controlDe(ctx.db, x);
  if (!antes) return SIN_CONTROL;
  const activo = typeof e.activo === 'boolean' ? Number(e.activo) : antes.activo;
  let { umbral } = antes;
  if (e.umbral !== undefined) {
    umbral = e.umbral === null || e.umbral === '' ? null : entero(e.umbral);
    if (umbral !== null && (!Number.isInteger(umbral) || umbral < 0 || umbral > CANTIDAD_MAXIMA)) return problema('El aviso debe ser un número entero.');
  }
  const cambios = [
    activo !== antes.activo ? (activo ? 'Vuelve a controlarse' : 'Deja de controlarse') : '',
    umbral !== antes.umbral ? `Aviso desde ${umbral ?? `${conf.umbral} (el general)`}` : '',
  ].filter(Boolean);
  if (cambios.length) {
    await guardar(ctx, [repo.guardarControl(ctx.db, x, activo, umbral), anotar(ctx.db, yo, 'inventario.control', x.nombre, cambios.join(' · '))]);
  }
  return { ok: true };
}
