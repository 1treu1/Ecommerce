import { negocio } from '../../../negocio';
import { sellar, selloValido, sha256, type Conexion, type Contexto, type Sentencia } from '../../base/servidor';
import { casillas, DOCUMENTOS, POLITICA_DE, type Documento, type DocumentoPublicado } from '../casillas';
import { leerDocumento } from '../documento';
import * as repo from './repositorio';
import type { Consentimiento, FilaConsentimiento, Origen } from './repositorio';

// --- Las políticas: el texto exacto de la versión publicada, para guardarlo con cada autorización.

interface TextoPublicado {
  version: string;
  huella: string;
  texto: string;
}
const textos = new Map<DocumentoPublicado, TextoPublicado>(); // el texto no cambia hasta la próxima publicación

async function textoLegal(ctx: Contexto, politica: DocumentoPublicado): Promise<TextoPublicado | null> {
  const ya = textos.get(politica);
  if (ya) return ya;
  const documento = leerDocumento((await ctx.publicado(DOCUMENTOS[politica].ruta)) ?? '');
  if (!documento) return null;
  const valor = { ...documento, huella: await sha256(documento.texto) };
  textos.set(politica, valor);
  await repo.guardarTexto(ctx.db, { huella: valor.huella, documento: politica, version: valor.version, texto: valor.texto, visto: Date.now() });
  return valor;
}

/** Cada noche: guarda la versión publicada de cada política, si es nueva. Así queda también la que nadie alcanzó a aceptar. */
export async function archivarVersiones(ctx: Contexto): Promise<void> {
  for (const documento of Object.keys(DOCUMENTOS) as DocumentoPublicado[]) await textoLegal(ctx, documento);
}

/** Las versiones que se han publicado, para que se puedan leer aunque ya haya otra (Ley 1480, art. 50 lit. d). */
export const versiones = (ctx: Contexto) => repo.versionesGuardadas(ctx.db);
export const versionPorHuella = (ctx: Contexto, huella: string) => (/^[a-f0-9]{64}$/.test(huella) ? repo.textoPorHuella(ctx.db, huella) : null);

// --- La prueba de la autorización.

/** Lo que se sella: todo menos los datos de la persona, que van resumidos en huella_persona. No cambiar el orden. */
const paraSellar = (c: Omit<Consentimiento, 'sello'>) =>
  [c.t, c.origen, c.referencia, c.documento, c.version, c.huella_texto, c.casilla, c.acepto, c.huella_persona].join('|');

interface Autorizacion {
  origen: Origen;
  referencia: string;
  nombre: string | null;
  celular: string | null;
  decisiones: Partial<Record<Documento, boolean>>;
}

/** Las sentencias para guardar lo que alguien autorizó (o no) en un pedido o una solicitud, cada una con su sello. */
export async function consentimientos(ctx: Contexto, conexion: Conexion, a: Autorizacion): Promise<Sentencia[]> {
  const navegador = conexion.navegador.slice(0, 300) || null;
  const huellaPersona = await sha256([a.nombre ?? '', a.celular ?? '', conexion.ip ?? '', navegador ?? ''].join('|'));
  const textosCasillas = casillas(negocio.vendedor.nombre);
  const t = Date.now();
  const filas: Sentencia[] = [];
  for (const [documento, acepto] of Object.entries(a.decisiones) as [Documento, boolean][]) {
    const politica = POLITICA_DE[documento];
    const legal = politica ? await textoLegal(ctx, politica) : null;
    const c = {
      t,
      origen: a.origen,
      referencia: a.referencia,
      nombre: a.nombre,
      celular: a.celular,
      documento,
      version: legal?.version ?? null,
      huella_texto: legal?.huella ?? null,
      casilla: textosCasillas[documento === 'datos' && a.origen === 'solicitud' ? 'solicitud' : documento],
      acepto: acepto ? 1 : 0,
      ip: conexion.ip,
      navegador,
      huella_persona: huellaPersona,
    };
    filas.push(repo.insertarConsentimiento(ctx.db, { ...c, sello: await sellar(paraSellar(c), ctx.secretos.sello) }));
  }
  return filas;
}

/** Revisa los sellos: si alguien cambió una fila sin tener el secreto, no cuadra. */
export const verificarConsentimientos = (ctx: Contexto, filas: FilaConsentimiento[]) =>
  Promise.all(filas.map(async (c) => ({ ...c, valido: await selloValido(paraSellar(c), c.sello, ctx.secretos.sello) })));
