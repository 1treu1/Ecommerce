// El inventario: las existencias de cada presentación salen de sumar movimientos (tabla `inventario`, a la que
// solo se le agregan filas). Una presentación se controla desde su primera entrada o conteo en el panel
// (tabla `inventario_control`); mientras no, se vende como siempre, con el «agotado» manual.
//
// Aquí solo hay cuentas, sin base ni pantalla. Lo usan el Worker (que decide), el panel y la tienda
// (agotado automático y tope del carrito).
import type { Ajuste, Ajustes } from '../catalogo';
import type { ProductoCatalogo } from '../carrito';

export type TipoMovimiento = 'entrada' | 'ajuste' | 'reserva' | 'liberacion' | 'salida' | 'devolucion';

export const TIPOS_MOVIMIENTO: Record<TipoMovimiento, string> = {
  entrada: 'Entrada',
  ajuste: 'Ajuste',
  reserva: 'Apartado para un pedido',
  liberacion: 'Se liberó lo apartado',
  salida: 'Salió en un pedido',
  devolucion: 'Volvió de un pedido',
};

export const MOTIVOS_AJUSTE = {
  merma: 'Merma',
  dano: 'Daño',
  vencido: 'Vencido',
  conteo: 'Conteo',
  otro: 'Otro',
} as const;
export type MotivoAjuste = keyof typeof MOTIVOS_AJUSTE;
export const esMotivo = (m: unknown): m is MotivoAjuste => typeof m === 'string' && m in MOTIVOS_AJUSTE;

/** Topes para que un error de dedo no meta un millón de bolsas. */
export const CANTIDAD_MAXIMA = 100_000;
export const COSTO_MAXIMO = 10_000_000;

export interface Control {
  slug: string;
  etiqueta: string;
  activo: boolean | number;
  umbral: number | null;
}

export interface Existencia {
  slug: string;
  etiqueta: string;
  existencias: number;
  reservado: number;
}

export interface EstadoPresentacion {
  slug: string;
  etiqueta: string;
  existencias: number; // lo que hay en la bodega
  reservado: number; // lo apartado por pedidos confirmados que no han salido
  disponible: number; // lo que se puede vender
  umbral: number;
  agotado: boolean;
  bajo: boolean;
  negativo: boolean; // salió más de lo que había: hace falta un conteo
}

export const clave = (slug: string, etiqueta: string) => `${slug}|${etiqueta}`;

/** Cómo está cada presentación controlada. Las que no se controlan no aparecen. */
export function estadoInventario(controles: Control[], existencias: Existencia[], umbralGeneral: number): EstadoPresentacion[] {
  const por = new Map(existencias.map((e) => [clave(e.slug, e.etiqueta), e]));
  return controles
    .filter((c) => !!c.activo)
    .map((c) => {
      const e = por.get(clave(c.slug, c.etiqueta));
      const hay = Number(e?.existencias ?? 0);
      const apartado = Number(e?.reservado ?? 0);
      const disponible = hay - apartado;
      const umbral = c.umbral ?? umbralGeneral;
      return {
        slug: c.slug,
        etiqueta: c.etiqueta,
        existencias: hay,
        reservado: apartado,
        disponible,
        umbral,
        agotado: disponible <= 0,
        bajo: disponible > 0 && disponible <= umbral,
        negativo: hay < 0,
      };
    });
}

/**
 * Lo del panel (precios y agotados manuales) más lo del inventario: sin disponible, la presentación queda
 * agotada; con disponible, lleva su tope para el carrito y, si se quiere, la marca de «Últimas unidades».
 * Las presentaciones que no se controlan quedan como estaban.
 */
export function ajustesConInventario(ajustes: Ajustes, estados: EstadoPresentacion[], mostrarUltimas: boolean): Ajustes {
  if (!estados.length) return ajustes;
  const salida: Ajustes = { ...ajustes };
  for (const e of estados) {
    const a: Ajuste = { ...(salida[e.slug] ?? {}) };
    if (e.agotado) {
      a.agotadas = [...new Set([...(a.agotadas ?? []), e.etiqueta])];
    } else {
      a.maximos = { ...(a.maximos ?? {}), [e.etiqueta]: e.disponible };
      if (mostrarUltimas && e.bajo) a.pocas = [...new Set([...(a.pocas ?? []), e.etiqueta])];
    }
    salida[e.slug] = a;
  }
  return salida;
}

// --- Lotes.

export interface LoteConExistencias {
  lote: string | null; // null: lo que entró sin lote
  vence: string | null; // AAAA-MM-DD
  cantidad: number;
  desde: number; // cuándo entró por primera vez
}

export interface Porcion {
  lote: string | null;
  cantidad: number;
}

/**
 * De qué lotes sale una cantidad: primero el que vence antes, luego los que no tienen fecha y al final lo
 * que entró sin lote. Si no alcanza, lo que falta sale «sin lote» (y las existencias quedan en negativo,
 * que el panel avisa para hacer un conteo).
 */
export function repartirLotes(lotes: LoteConExistencias[], cantidad: number): Porcion[] {
  const orden = lotes
    .filter((l) => l.cantidad > 0)
    .sort((a, b) => Number(a.lote === null) - Number(b.lote === null) || (a.vence ?? '9999-12-31').localeCompare(b.vence ?? '9999-12-31') || a.desde - b.desde);
  const salida: Porcion[] = [];
  let falta = cantidad;
  for (const l of orden) {
    if (falta <= 0) break;
    const c = Math.min(falta, l.cantidad);
    salida.push({ lote: l.lote, cantidad: c });
    falta -= c;
  }
  if (falta > 0) {
    const sin = salida.find((s) => s.lote === null);
    if (sin) sin.cantidad += falta;
    else salida.push({ lote: null, cantidad: falta });
  }
  return salida;
}

// --- Los pedidos.

/** Qué le hace un pedido al inventario cuando cambia de estado. Cuál toca en cada cambio lo dice src/modulos/pedidos/estados.ts. */
export type Efecto = 'reservar' | 'sacar' | 'liberar' | 'devolver' | null;

export interface LineaInventario {
  slug: string;
  etiqueta: string;
  cantidad: number;
  nombre: string;
}

/** Las líneas de un pedido por presentación (si una se repite, se suma). */
export function agruparLineas(lineas: { slug: string; presentacion: string; cantidad: number; nombre?: string }[]): LineaInventario[] {
  const por = new Map<string, LineaInventario>();
  for (const l of lineas) {
    const k = clave(l.slug, l.presentacion);
    const ya = por.get(k);
    if (ya) ya.cantidad += Number(l.cantidad);
    else por.set(k, { slug: l.slug, etiqueta: l.presentacion, cantidad: Number(l.cantidad), nombre: l.nombre ?? l.slug });
  }
  return [...por.values()];
}

export interface Movimiento {
  slug: string;
  etiqueta: string;
  tipo: TipoMovimiento;
  dExistencias: number;
  dReservado: number;
  lote: string | null;
}

export interface DatosDelPedido {
  controladas: Set<string>; // claves de las presentaciones que se controlan
  reservado: Record<string, number>; // por clave: lo que este pedido tiene apartado
  salidas: Record<string, Porcion[]>; // por clave: de qué lotes salió este pedido
  lotes: Record<string, LoteConExistencias[]>; // por clave: los lotes de hoy, para sacar
}

/** Los movimientos que deja un cambio de estado. Vacío si no toca el inventario. */
export function planDeMovimientos(efecto: Efecto, lineas: LineaInventario[], d: DatosDelPedido): Movimiento[] {
  const movs: Movimiento[] = [];
  for (const l of lineas) {
    const k = clave(l.slug, l.etiqueta);
    const base = { slug: l.slug, etiqueta: l.etiqueta };
    const apartado = d.reservado[k] ?? 0;
    if (efecto === 'reservar' && d.controladas.has(k)) {
      movs.push({ ...base, tipo: 'reserva', dExistencias: 0, dReservado: l.cantidad, lote: null });
    } else if (efecto === 'sacar') {
      if (d.controladas.has(k)) {
        repartirLotes(d.lotes[k] ?? [], l.cantidad).forEach((p, i) =>
          movs.push({ ...base, tipo: 'salida', dExistencias: -p.cantidad, dReservado: i === 0 && apartado > 0 ? -apartado : 0, lote: p.lote }),
        );
      } else if (apartado > 0) {
        movs.push({ ...base, tipo: 'liberacion', dExistencias: 0, dReservado: -apartado, lote: null });
      }
    } else if (efecto === 'liberar' && apartado > 0) {
      movs.push({ ...base, tipo: 'liberacion', dExistencias: 0, dReservado: -apartado, lote: null });
    } else if (efecto === 'devolver') {
      for (const p of d.salidas[k] ?? []) movs.push({ ...base, tipo: 'devolucion', dExistencias: p.cantidad, dReservado: 0, lote: p.lote });
    }
  }
  return movs;
}

/** Lo que no alcanza para confirmar un pedido, en palabras para el panel. */
export function faltantes(lineas: LineaInventario[], estados: EstadoPresentacion[]): string[] {
  return lineas.flatMap((l) => {
    const e = estados.find((x) => x.slug === l.slug && x.etiqueta === l.etiqueta);
    if (!e || e.disponible >= l.cantidad) return [];
    return [`${l.nombre} de ${l.etiqueta}: pide ${l.cantidad} y hay ${Math.max(0, e.disponible)} disponible${Math.max(0, e.disponible) === 1 ? '' : 's'}.`];
  });
}

// --- Lo que se escribe en el panel.

export interface EntradaInventario {
  slug: string;
  etiqueta: string;
  cantidad: number;
  lote: string | null;
  vence: string | null;
  costo: number | null;
  nota: string | null;
}

const LOTE = /^[\p{L}\p{N} ._/-]{1,40}$/u;

/** "2027-03-31", "31/03/2027" o "31-03-2027" → "2027-03-31". Null si no es una fecha. */
export function leerFecha(t: unknown): string | null {
  const s = String(t ?? '').trim();
  let a: number, m: number, d: number;
  const iso = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  const col = s.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  if (iso) [a, m, d] = [Number(iso[1]), Number(iso[2]), Number(iso[3])];
  else if (col) [a, m, d] = [Number(col[3]), Number(col[2]), Number(col[1])];
  else return null;
  const f = new Date(Date.UTC(a, m - 1, d));
  if (f.getUTCFullYear() !== a || f.getUTCMonth() !== m - 1 || f.getUTCDate() !== d || a < 2020 || a > 2100) return null;
  return f.toISOString().slice(0, 10);
}

const textoCorto = (v: unknown, max: number) =>
  typeof v === 'string'
    ? v
        .replace(/[\u0000-\u001f]/g, ' ')
        .trim()
        .slice(0, max)
    : '';

/** El nombre de una presentación para mostrar: "Delantal, Talla M" o "Helado, 500 g". */
export function nombreDe(catalogo: ProductoCatalogo[], slug: string, etiqueta: string) {
  const p = catalogo.find((x) => x.slug === slug);
  return `${p?.nombre ?? slug}, ${etiqueta}`;
}

/** Revisa una entrada que manda el panel. */
export function limpiarEntrada(e: unknown, catalogo: ProductoCatalogo[], conLotes: boolean): { entrada: EntradaInventario } | { error: string } {
  if (!e || typeof e !== 'object') return { error: 'Faltan los datos de la entrada.' };
  const x = e as Record<string, unknown>;
  const p = catalogo.find((y) => y.slug === x.slug);
  const pres = p?.presentaciones.find((y) => y.etiqueta === x.etiqueta);
  if (!p || !pres) return { error: 'Esa presentación no existe en la tienda.' };
  const cantidad = Number(x.cantidad);
  if (!Number.isInteger(cantidad) || cantidad < 1 || cantidad > CANTIDAD_MAXIMA)
    return { error: `La cantidad de ${p.nombre}, ${pres.etiqueta} debe ser un número entero entre 1 y ${CANTIDAD_MAXIMA.toLocaleString('es-CO')}.` };
  let lote: string | null = null;
  let vence: string | null = null;
  if (conLotes) {
    lote = textoCorto(x.lote, 40) || null;
    if (lote && !LOTE.test(lote)) return { error: 'El lote solo puede tener letras, números, espacios, puntos, guiones y barras.' };
    if (x.vence !== undefined && x.vence !== null && x.vence !== '') {
      vence = leerFecha(x.vence);
      if (!vence) return { error: 'La fecha de vencimiento no es válida. Escríbela como 31/03/2027.' };
    }
  }
  let costo: number | null = null;
  if (x.costo !== undefined && x.costo !== null && x.costo !== '') {
    costo = Number(x.costo);
    if (!Number.isInteger(costo) || costo < 0 || costo > COSTO_MAXIMO) return { error: 'El costo por unidad debe ser un número entero en pesos.' };
  }
  return { entrada: { slug: p.slug, etiqueta: pres.etiqueta, cantidad, lote, vence, costo, nota: textoCorto(x.nota, 200) || null } };
}

// --- Cargar varias entradas pegando o subiendo un CSV.

const normal = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();

function buscarPresentacion(catalogo: ProductoCatalogo[], producto: string, presentacion: string) {
  const np = normal(producto);
  const p = catalogo.find((x) => x.slug === np || normal(x.nombre) === np) ?? catalogo.find((x) => normal(x.nombre).includes(np) && np.length >= 3);
  if (!p) return null;
  const sinEspacios = (s: string) => normal(s).replace(/ /g, '');
  let pres = p.presentaciones.find((x) => sinEspacios(x.etiqueta) === sinEspacios(presentacion));
  // «1000 g» encuentra la de «1 kg», y «6 und» la de «6 unidades». La unidad tiene que ser la misma: 500 g no son 500 ml.
  const m = sinEspacios(presentacion)
    .replace(',', '.')
    .match(/^(\d+(?:\.\d+)?)(g|kg|ml|l|u|und|unidad|unidades)$/);
  if (!pres && m) {
    const unidad = m[2] === 'g' || m[2] === 'kg' ? 'g' : m[2] === 'ml' || m[2] === 'l' ? 'ml' : 'unidad';
    const contenido = Number(m[1]) * (m[2] === 'kg' || m[2] === 'l' ? 1000 : 1);
    pres = p.presentaciones.find((x) => x.contenido === contenido && x.unidad === unidad);
  }
  return pres ? { slug: p.slug, etiqueta: pres.etiqueta } : null;
}

const COLUMNAS = ['producto', 'presentacion', 'cantidad', 'lote', 'vence', 'costo', 'nota'] as const;
const SINONIMOS: Record<string, (typeof COLUMNAS)[number]> = {
  producto: 'producto',
  slug: 'producto',
  presentacion: 'presentacion',
  tamano: 'presentacion',
  cantidad: 'cantidad',
  unidades: 'cantidad',
  lote: 'lote',
  vence: 'vence',
  vencimiento: 'vence',
  'fecha de vencimiento': 'vence',
  costo: 'costo',
  'costo por unidad': 'costo',
  nota: 'nota',
};

/**
 * Lee un CSV de entradas: producto; presentación; cantidad; lote; vence; costo; nota.
 * Acepta punto y coma, coma o tabulador, y una primera fila con los nombres de las columnas (en cualquier orden).
 */
export function leerCsvInventario(
  texto: string,
  catalogo: ProductoCatalogo[],
): { filas: (Omit<EntradaInventario, 'cantidad'> & { cantidad: number; fila: number })[]; errores: string[] } {
  const lineas = texto
    .replace(/^﻿/, '')
    .split(/\r?\n/)
    .map((l, i) => ({ l, n: i + 1 }))
    .filter((x) => x.l.trim());
  if (!lineas.length) return { filas: [], errores: ['El archivo está vacío.'] };
  const sep = lineas[0].l.includes(';') ? ';' : lineas[0].l.includes('\t') ? '\t' : ',';
  const celdas = (l: string) =>
    l.split(sep).map((c) =>
      c
        .trim()
        .replace(/^"(.*)"$/, '$1')
        .trim(),
    );
  let orden: (typeof COLUMNAS)[number][] = [...COLUMNAS];
  const primera = celdas(lineas[0].l).map(normal);
  if (primera.some((c) => SINONIMOS[c] === 'producto')) {
    orden = primera.map((c) => SINONIMOS[c] ?? ('nota' as const));
    lineas.shift();
  }
  const filas: ReturnType<typeof leerCsvInventario>['filas'] = [];
  const errores: string[] = [];
  for (const { l, n } of lineas) {
    const v: Partial<Record<(typeof COLUMNAS)[number], string>> = {};
    celdas(l).forEach((c, i) => {
      const col = orden[i];
      if (col && v[col] === undefined) v[col] = c;
    });
    const pres = buscarPresentacion(catalogo, v.producto ?? '', v.presentacion ?? '');
    if (!pres) {
      errores.push(`Fila ${n}: no encontré «${v.producto ?? ''} ${v.presentacion ?? ''}».`);
      continue;
    }
    const cantidad = Number((v.cantidad ?? '').replace(/[.\s]/g, ''));
    if (!Number.isInteger(cantidad) || cantidad < 1 || cantidad > CANTIDAD_MAXIMA) {
      errores.push(`Fila ${n}: la cantidad «${v.cantidad ?? ''}» no es válida.`);
      continue;
    }
    const vence = v.vence ? leerFecha(v.vence) : null;
    if (v.vence && !vence) {
      errores.push(`Fila ${n}: la fecha «${v.vence}» no es válida.`);
      continue;
    }
    const costoTexto = (v.costo ?? '').replace(/[$.\s]/g, '');
    const costo = costoTexto ? Number(costoTexto) : null;
    if (costo !== null && (!Number.isInteger(costo) || costo < 0 || costo > COSTO_MAXIMO)) {
      errores.push(`Fila ${n}: el costo «${v.costo}» no es válido.`);
      continue;
    }
    const lote = (v.lote ?? '').slice(0, 40) || null;
    if (lote && !LOTE.test(lote)) {
      errores.push(`Fila ${n}: el lote «${lote}» tiene caracteres raros.`);
      continue;
    }
    filas.push({ ...pres, cantidad, lote, vence, costo, nota: (v.nota ?? '').slice(0, 200) || null, fila: n });
  }
  return { filas, errores };
}

// --- Alertas del panel.

export interface Alerta {
  tipo: 'agotado' | 'bajo' | 'negativo' | 'vencido' | 'vence';
  texto: string;
}

export interface LoteDePresentacion {
  slug: string;
  etiqueta: string;
  lote: string | null;
  vence: string | null;
  cantidad: number;
}

/** Suma días a una fecha AAAA-MM-DD. */
export const sumarDias = (dia: string, n: number) => new Date(Date.parse(`${dia}T12:00:00Z`) + n * 86400_000).toISOString().slice(0, 10);

/** Lo que el panel avisa arriba: agotados, pocos, cuentas en negativo y lotes vencidos o por vencer. */
export function alertas(
  estados: EstadoPresentacion[],
  lotes: LoteDePresentacion[],
  catalogo: ProductoCatalogo[],
  hoy: string,
  venceProntoDias: number,
): Alerta[] {
  const salida: Alerta[] = [];
  for (const e of estados) {
    const n = nombreDe(catalogo, e.slug, e.etiqueta);
    if (e.negativo) salida.push({ tipo: 'negativo', texto: `${n}: salieron más de las que había (${e.existencias}). Haz un conteo.` });
    else if (e.agotado) salida.push({ tipo: 'agotado', texto: `${n}: agotado. La tienda ya lo muestra agotado.` });
    else if (e.bajo) salida.push({ tipo: 'bajo', texto: `${n}: quedan ${e.disponible} disponibles (el aviso es desde ${e.umbral}).` });
  }
  const limite = sumarDias(hoy, venceProntoDias);
  for (const l of lotes) {
    if (!l.vence || l.cantidad <= 0) continue;
    const n = `${nombreDe(catalogo, l.slug, l.etiqueta)}, lote ${l.lote ?? 'sin lote'}`;
    if (l.vence < hoy) salida.push({ tipo: 'vencido', texto: `${n}: venció el ${l.vence} y quedan ${l.cantidad}. Sácalo con un ajuste por vencido.` });
    else if (l.vence <= limite) salida.push({ tipo: 'vence', texto: `${n}: vence el ${l.vence} y quedan ${l.cantidad}.` });
  }
  return salida;
}
