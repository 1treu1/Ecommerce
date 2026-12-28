// Los precios y la disponibilidad que se cambian en el panel, sobre el catálogo de los archivos publicados. Para no
// frenar las páginas se recuerdan 30 segundos: un cambio del panel se ve en la tienda en menos de un minuto.
import { problema, recordar, type Base, type Contexto, type Problema } from '../../../base/servidor';
import type { ProductoCatalogo } from '../../../carrito';
import { anotar, type PersonaConSesion } from '../../../equipo/servidor';
import { aplicar, describirCambio, limpiarAjuste, type Ajuste, type Ajustes } from '../../ajustes';
import * as repo from './repositorio';

let base: ProductoCatalogo[] | null = null; // no cambia hasta la próxima publicación

/** El catálogo como quedó en los archivos, sin lo del panel. */
export async function catalogoBase(ctx: Contexto): Promise<ProductoCatalogo[]> {
  if (!base) {
    const publicado = await ctx.publicado('/catalogo.json');
    if (publicado === null) throw new Error('Falta /catalogo.json entre los archivos publicados.');
    base = JSON.parse(publicado) as ProductoCatalogo[];
  }
  return base;
}

function leerDatos(datos: string | null): Ajuste | null {
  try {
    return datos ? (JSON.parse(datos) as Ajuste) : null;
  } catch {
    return null; // una fila dañada no debe tumbar la tienda
  }
}

/** Lo guardado en la base, tal cual. */
async function guardados(db: Base) {
  const filas = await repo.ajustesGuardados(db);
  const ajustes: Ajustes = {};
  for (const f of filas) {
    const a = leerDatos(f.datos);
    if (a) ajustes[f.slug] = a;
  }
  return { ajustes, cuando: Object.fromEntries(filas.map((f) => [f.slug, f.actualizado])) };
}

/** Lo que otro módulo sabe de hoy y cambia el catálogo, como las existencias. */
type Complemento = (db: Base, ajustes: Ajustes) => Promise<Ajustes>;
const complementos: Complemento[] = [];
/** Se llama una sola vez, al armar el servidor (worker/index.ts). Así el catálogo no conoce a esos módulos. */
export const complementarAjustes = (c: Complemento) => void complementos.push(c);

async function ajustesDeHoy(db: Base): Promise<Ajustes> {
  let { ajustes } = await guardados(db);
  for (const complementar of complementos) {
    try {
      ajustes = await complementar(db, ajustes);
    } catch {
      // si el complemento falla, quedan los precios y agotados del panel
    }
  }
  return ajustes;
}

const memoria = recordar<Ajustes>('/__ajustes-catalogo', {}, 30);
/** Lo que hoy es distinto de los archivos, por producto. Si la base falla, se sigue con lo último que se supo. */
export const leerAjustes = (ctx: Contexto) => memoria.leer(ctx, () => ajustesDeHoy(ctx.db));
/** Después de guardar en el panel o de mover el inventario. */
export const olvidarAjustes = (ctx: Contexto) => memoria.olvidar(ctx);

/** Los productos como están en los archivos, lo cambiado en el panel y los últimos cambios. */
export async function productos(ctx: Contexto) {
  const { ajustes, cuando } = await guardados(ctx.db);
  const lista = (await catalogoBase(ctx)).map((p) => ({
    base: p,
    ajuste: ajustes[p.slug] ?? null,
    hoy: aplicar(p, ajustes[p.slug]),
    actualizado: cuando[p.slug] ?? null,
  }));
  return { productos: lista, cambios: await repo.ultimosCambios(ctx.db) };
}

/** Guarda lo de un producto. Con `entrada` null lo borra, y vuelve a lo de los archivos. */
export async function guardarProducto(ctx: Contexto, yo: PersonaConSesion, slug: string, entrada: unknown): Promise<Problema | object> {
  const producto = (await catalogoBase(ctx)).find((p) => p.slug === slug);
  if (!producto) return problema('Ese producto no existe.', 404);
  const antes = leerDatos(await repo.ajusteDe(ctx.db, slug));
  let despues: Ajuste | null = null;
  if (entrada !== null) {
    const r = limpiarAjuste(producto, entrada);
    if ('error' in r) return problema(r.error);
    despues = r.ajuste;
  }
  const textos = describirCambio(producto, antes, despues);
  const ahora = Date.now();
  if (textos.length || JSON.stringify(antes) !== JSON.stringify(despues)) {
    await ctx.db.batch([
      repo.guardarAjuste(ctx.db, slug, despues, ahora),
      ...textos.map((texto) => repo.anotarCambio(ctx.db, { t: ahora, slug, texto, persona: yo.id, nombre: yo.nombre })),
      ...textos.map((texto) => anotar(ctx.db, yo, despues ? 'producto.cambiar' : 'producto.volver', slug, texto)),
    ]);
    await olvidarAjustes(ctx);
  }
  return { ok: true, cambios: textos, ajuste: despues, hoy: aplicar(producto, despues), actualizado: despues ? ahora : null };
}
