// Las fotos de producto que se suben desde el panel: de dónde salieron, con qué permiso y en qué orden se ven.
import { permisoDelProductor } from '../../../../data/textos';
import { alAzar, problema, recordar, textoEnLinea, type Contexto, type Cuerpo, type Problema } from '../../../base/servidor';
import { anotar, type PersonaConSesion } from '../../../equipo/servidor';
import { fotoSubida, ordenarGaleria, type FotoGaleria } from '../../galeria';
import * as repo from './repositorio';
import type { Galeria } from './repositorio';

const MAXIMO_BYTES = 6 * 1024 * 1024; // por archivo, ya achicado en el navegador
export const ANCHOS = [200, 800, 1600];
const PERMISOS: Record<string, string> = {
  ...permisoDelProductor,
  equipo: 'Tomada por el equipo de la tienda',
  abierta: 'Licencia abierta (el crédito va en el pie)',
};
const SIN_CREDITO = problema('Con licencia abierta, el pie debe llevar el crédito y la licencia.');

// --- Las fotos de los archivos, ya optimizadas al publicar (/galerias.json).

interface GaleriaDeArchivo {
  nombre: string;
  fondo: string;
  fotos: (FotoGaleria & { origen?: string })[];
}
let deArchivo: Record<string, GaleriaDeArchivo> | null = null;

const fotosDeArchivo = async (ctx: Contexto) => (deArchivo ??= JSON.parse((await ctx.publicado('/galerias.json')) ?? '{}') as Record<string, GaleriaDeArchivo>);

// --- Lo que ve la tienda.

const memoria = recordar<Record<string, Galeria>>('/__galerias', {}, 30);
/** Las galerías cambiadas en el panel, por producto. Se recuerdan 30 segundos, como los precios. */
export const leerGalerias = (ctx: Contexto) => memoria.leer(ctx, () => repo.galeriasGuardadas(ctx.db));

/** Las fotos de un producto como quedan en la tienda, o null si nada cambió en el panel. */
export async function galeriaDeHoy(ctx: Contexto, slug: string) {
  const g = (await leerGalerias(ctx))[slug];
  const base = (await fotosDeArchivo(ctx))[slug];
  if (!g || !base) return null;
  return { nombre: base.nombre, fondo: base.fondo, fotos: ordenarGaleria(base.fotos, g.subidas.map(fotoSubida), g.orden, g.ocultas) };
}

export const archivoDeFoto = async (ctx: Contexto, id: string, ancho: string, ext: string) =>
  ctx.fotos ? repo.archivoGuardado(ctx.fotos, id, ancho, ext) : null;

// --- El panel.

/** Las fotos de un producto: las de los archivos y lo que hay guardado hoy en la base, sin pasar por la memoria. */
async function abrir(ctx: Contexto, slug: string): Promise<{ base: GaleriaDeArchivo; actual: Galeria } | Problema> {
  const base = (await fotosDeArchivo(ctx))[slug];
  if (!base) return problema('Ese producto no existe.', 404);
  return { base, actual: (await repo.galeriasGuardadas(ctx.db))[slug] ?? { orden: [], ocultas: [], subidas: [] } };
}

export async function fotosDe(ctx: Contexto, slug: string): Promise<Problema | object> {
  const g = await abrir(ctx, slug);
  if ('error' in g) return g;
  const { base, actual } = g;
  const subidas = actual.subidas.map((f) => ({
    ...fotoSubida(f),
    origen: f.origen,
    permiso: f.permiso,
    permisoNombre: PERMISOS[f.permiso] ?? f.permiso,
    creado: f.creado,
    deArchivo: false,
  }));
  const todas = [...base.fotos.map((f) => ({ ...f, deArchivo: true, origen: f.origen ?? 'Archivos de la tienda' })), ...subidas];
  const visibles = ordenarGaleria(base.fotos, actual.subidas.map(fotoSubida), actual.orden, actual.ocultas).map((f) => f.id);
  const ordenadas = [...visibles, ...todas.map((f) => f.id).filter((id) => !visibles.includes(id))];
  const fotos = ordenadas.map((id) => todas.find((f) => f.id === id));
  return { slug, nombre: base.nombre, fondo: base.fondo, fotos, ocultas: actual.ocultas, permisos: PERMISOS, r2: !!ctx.fotos };
}

export interface FotoNueva {
  alt: unknown;
  origen: unknown;
  permiso: unknown;
  pie: unknown;
  derecho: unknown;
  ancho: unknown;
  alto: unknown;
  archivos: [ancho: number, archivo: Blob][];
}

type FotoRevisada = Pick<repo.FilaFoto, 'alt' | 'origen' | 'permiso' | 'pie' | 'ancho' | 'alto' | 'tipo'>;

/** Revisa una foto antes de guardarla: qué se ve, de quién es, con qué permiso y que sea una imagen. */
function revisarFoto(f: FotoNueva): FotoRevisada | Problema {
  const alt = textoEnLinea(f.alt, 200);
  const origen = textoEnLinea(f.origen, 200);
  const permiso = String(f.permiso ?? '');
  const pie = textoEnLinea(f.pie, 200) || null;
  if (alt.length < 5) return problema('Describe qué se ve en la foto (mínimo 5 letras).');
  if (origen.length < 3) return problema('Escribe quién tomó la foto o de dónde salió.');
  if (!(permiso in PERMISOS)) return problema('Elige con qué permiso se usa la foto.');
  if (permiso === 'abierta' && !pie) return SIN_CREDITO;
  if (f.derecho !== '1') return problema('Confirma que la tienda tiene derecho a usar la foto.');
  const ancho = Math.round(Number(f.ancho));
  const alto = Math.round(Number(f.alto));
  if (!(ancho > 0 && alto > 0)) return problema('Faltan las medidas de la foto.');
  if (!f.archivos.length) return problema('No llegó la foto.');
  const tipo = f.archivos[0][1].type;
  if (!['image/webp', 'image/jpeg'].includes(tipo) || f.archivos.some(([, a]) => a.type !== tipo)) return problema('La foto debe llegar en WebP o JPEG.');
  if (f.archivos.some(([, a]) => a.size > MAXIMO_BYTES)) return problema('La foto es demasiado pesada.');
  return { alt, origen, permiso, pie, ancho, alto, tipo };
}

export async function subirFoto(ctx: Contexto, yo: PersonaConSesion, slug: string, f: FotoNueva): Promise<Problema | object> {
  const g = await abrir(ctx, slug);
  if ('error' in g) return g;
  if (!ctx.fotos) return problema('Falta el depósito de fotos (R2) en wrangler.jsonc.', 503);
  const foto = revisarFoto(f);
  if ('error' in foto) return foto;
  const id = alAzar(12).replace(/[^\w-]/g, '');
  await repo.guardarArchivos(ctx.fotos, id, foto.tipo, f.archivos);
  const orden = [...(g.actual.orden.length ? g.actual.orden : g.base.fotos.map((x) => x.id)), `subida-${id}`];
  await ctx.db.batch([
    repo.guardarFoto(ctx.db, { ...foto, id, slug, anchos: f.archivos.map(([w]) => w), creado: Date.now(), persona: yo.id }),
    repo.guardarOrden(ctx.db, slug, orden, g.actual.ocultas),
    anotar(ctx.db, yo, 'foto.subir', slug, `${foto.alt} · ${PERMISOS[foto.permiso]} · ${foto.origen}`),
  ]);
  await memoria.olvidar(ctx);
  return { ok: true, id: `subida-${id}` };
}

/** Cambia el orden y qué fotos de los archivos se ocultan. Siempre queda al menos una a la vista. */
export async function ordenarFotos(ctx: Contexto, yo: PersonaConSesion, slug: string, e: Cuerpo): Promise<Problema | object> {
  const g = await abrir(ctx, slug);
  if ('error' in g) return g;
  const validos = new Set([...g.base.fotos.map((x) => x.id), ...g.actual.subidas.map((x) => `subida-${x.id}`)]);
  const orden = Array.isArray(e.orden) ? e.orden.filter((id) => validos.has(id)) : [];
  const ocultas = Array.isArray(e.ocultas) ? e.ocultas.filter((id) => validos.has(id) && id.startsWith('archivo-')) : [];
  if (!orden.some((id) => !ocultas.includes(id))) return problema('Debe quedar al menos una foto a la vista.');
  await ctx.db.batch([
    repo.guardarOrden(ctx.db, slug, orden, ocultas),
    anotar(ctx.db, yo, 'foto.orden', slug, `${orden.length} fotos, ${ocultas.length} ocultas`),
  ]);
  await memoria.olvidar(ctx);
  return { ok: true };
}

const NO_EXISTE = problema('Esa foto no existe.', 404);

export async function cambiarFoto(ctx: Contexto, yo: PersonaConSesion, slug: string, id: string, e: Cuerpo): Promise<Problema | object> {
  const g = await abrir(ctx, slug);
  if ('error' in g) return g;
  const foto = g.actual.subidas.find((x) => x.id === id);
  if (!foto) return NO_EXISTE;
  const alt = textoEnLinea(e.alt ?? foto.alt, 200);
  const origen = textoEnLinea(e.origen ?? foto.origen, 200);
  const permiso = String(e.permiso ?? foto.permiso);
  const pie = e.pie === undefined ? foto.pie : textoEnLinea(e.pie, 200) || null;
  if (alt.length < 5 || origen.length < 3 || !(permiso in PERMISOS)) return problema('Revisa la descripción, el origen y el permiso.');
  if (permiso === 'abierta' && !pie) return SIN_CREDITO;
  await ctx.db.batch([repo.cambiarFoto(ctx.db, { id, alt, origen, permiso, pie }), anotar(ctx.db, yo, 'foto.cambiar', slug, alt)]);
  await memoria.olvidar(ctx);
  return { ok: true };
}

export async function borrarFoto(ctx: Contexto, yo: PersonaConSesion, slug: string, id: string): Promise<Problema | object> {
  const g = await abrir(ctx, slug);
  if ('error' in g) return g;
  const foto = g.actual.subidas.find((x) => x.id === id);
  if (!foto) return NO_EXISTE;
  if (ctx.fotos) await repo.borrarArchivos(ctx.fotos, foto);
  const orden = g.actual.orden.filter((x) => x !== `subida-${id}`);
  await ctx.db.batch([
    repo.borrarFoto(ctx.db, id),
    repo.guardarOrden(ctx.db, slug, orden, g.actual.ocultas),
    anotar(ctx.db, yo, 'foto.borrar', slug, foto.alt),
  ]);
  await memoria.olvidar(ctx);
  return { ok: true };
}
