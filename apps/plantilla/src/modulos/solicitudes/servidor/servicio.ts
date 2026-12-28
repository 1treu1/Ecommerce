import { negocio } from '../../../negocio';
import { celular, enColombia } from '../../base';
import { problema, textoLimpio, type Base, type Conexion, type Contexto, type Cuerpo, type Problema, type Sentencia } from '../../base/servidor';
import { pasoElLimite } from '../../conexiones/servidor';
import { anotar, olvidarDetalle, type PersonaConSesion } from '../../equipo/servidor';
import { CONSERVAR, esTipo, TIPOS, venceEl } from '../../legal';
import { borrarConsentimientos, consentimientos, quitarPersona } from '../../legal/servidor';
import * as repo from './repositorio';
import type { EstadoSolicitud } from './repositorio';

const DIA = 86400_000;
const POR_HORA = 10; // por conexión
const CONSULTAS_POR_HORA = 120;

const ESTADOS: Record<EstadoSolicitud, string> = { abierta: 'Abierta', 'en-tramite': 'En trámite', respondida: 'Respondida' };
const esEstado = (e: unknown): e is EstadoSolicitud => typeof e === 'string' && e in ESTADOS;

const RADICADO = /^[A-Z]{1,3}-\d{6}-[A-Z2-9]{4}$/;
/** El código del enlace de seguimiento lo hace el navegador, como el de los pedidos: 24 letras al azar. */
const CODIGO = /^[A-Za-z0-9_-]{24}$/;

// --- El cliente.

export async function radicar(ctx: Contexto, conexion: Conexion, e: Cuerpo): Promise<Problema | object> {
  const radicado = String(e.radicado ?? '');
  if (!RADICADO.test(radicado)) return problema('Radicado no válido');
  const { tipo } = e;
  if (!esTipo(tipo)) return problema('Tipo no válido');
  const nombre = textoLimpio(e.nombre, 80);
  const mensaje = textoLimpio(e.mensaje, 3000);
  const cel = e.celular ? celular(String(e.celular)) : null;
  const correo = textoLimpio(e.correo, 120) || null;
  if (nombre.length < 3 || mensaje.length < 10) return problema('Faltan el nombre o el mensaje');
  if (!cel && !correo) return problema('Deja un celular o un correo para responderte');
  if (e.aceptaDatos !== true) return problema('Falta la autorización');
  const codigo = CODIGO.test(String(e.codigo ?? '')) ? String(e.codigo) : null;
  if (await repo.existe(ctx.db, radicado)) return { ok: true, radicado, repetido: true };
  if (await pasoElLimite(ctx.db, conexion.ip, 'solicitud', POR_HORA)) return problema('Demasiadas solicitudes seguidas', 429);
  const t = Date.now();
  const vence = venceEl(tipo, new Date(t));
  const pedido = textoLimpio(e.pedido, 20) || null;
  await ctx.db.batch([
    ...repo.radicar(ctx.db, { radicado, t, tipo, nombre, celular: cel, correo, pedido, mensaje, vence, prueba: negocio.estado === 'prueba' || e.prueba === true ? 1 : 0, codigo }),
    ...(await consentimientos(ctx, conexion, { origen: 'solicitud', referencia: radicado, nombre, celular: cel, decisiones: { datos: true } })),
  ]);
  return { ok: true, radicado, vence, dias: TIPOS[tipo].dias };
}

const NO_ESTA = problema('No encontramos ese radicado. Revisa el enlace que te dimos al radicar.', 404);

/**
 * En qué va un caso, para quien tiene el radicado y su código. Solo el tipo, el estado y las fechas: nada de lo que
 * se escribió ni datos de la persona.
 */
export async function seguimiento(ctx: Contexto, conexion: Conexion, radicado: string, codigo: string): Promise<Problema | object> {
  if (!RADICADO.test(radicado) || !CODIGO.test(codigo)) return NO_ESTA;
  if (await pasoElLimite(ctx.db, conexion.ip, 'seguimiento-solicitud', CONSULTAS_POR_HORA)) return problema('Demasiadas consultas', 429);
  const s = await repo.porRadicado(ctx.db, radicado);
  if (!s?.codigo || s.codigo !== codigo) return NO_ESTA;
  const historial = await repo.historialDe(ctx.db, radicado);
  return {
    radicado: s.radicado,
    t: s.t,
    tipo: TIPOS[s.tipo]?.nombre ?? s.tipo,
    estado: s.estado,
    estadoNombre: ESTADOS[s.estado] ?? s.estado,
    vence: s.vence,
    respondida: s.respondida,
    historial: historial.flatMap((h) => (h.a ? [{ t: h.t, estado: ESTADOS[h.a] ?? h.a }] : [])),
  };
}

// --- El panel.

/** Las que faltan por responder primero, por fecha de vencimiento. Las respondidas, solo de los últimos 90 días, salvo que se pidan todas. */
export async function lista(ctx: Contexto, todas: boolean) {
  const ahora = Date.now();
  return { solicitudes: await repo.listar(ctx.db, todas ? 0 : ahora - 90 * DIA), tipos: TIPOS, estados: ESTADOS, hoy: enColombia(ahora).dia };
}

const NO_EXISTE = problema('Esa solicitud no existe.', 404);

export async function detalle(ctx: Contexto, radicado: string): Promise<Problema | object> {
  const s = await repo.porRadicado(ctx.db, radicado);
  if (!s) return NO_EXISTE;
  return { ...s, historial: await repo.historialDe(ctx.db, radicado), tipoNombre: TIPOS[s.tipo]?.nombre ?? s.tipo };
}

export async function cambiarEstado(ctx: Contexto, yo: PersonaConSesion, radicado: string, e: Cuerpo): Promise<Problema | object> {
  const s = await repo.porRadicado(ctx.db, radicado);
  if (!s) return NO_EXISTE;
  const a = esEstado(e.a) ? e.a : s.estado;
  const nota = textoLimpio(e.nota, 3000);
  if (a === 'respondida' && nota.length < 5) return problema('Escribe qué se le respondió.');
  if (a === s.estado && !nota) return problema('No hay nada que guardar.');
  await ctx.db.batch([
    ...repo.cambiarEstado(ctx.db, s, { t: Date.now(), a, nota, persona: yo }),
    anotar(ctx.db, yo, 'solicitud.estado', s.radicado, `${ESTADOS[a]}${nota ? `: ${nota.slice(0, 120)}` : ''}`),
  ]);
  return { ok: true };
}

/**
 * Quita los datos de una persona de sus solicitudes: en las suyas, en el historial y en la actividad, donde queda el
 * comienzo de cada nota. La última sentencia dice cuántas solicitudes fueron.
 */
export function anonimizarSolicitudes(db: Base, celular: string): Sentencia[] {
  const suyas = repo.conDatosDe(celular);
  return [olvidarDetalle(db, 'solicitud.estado', suyas), repo.borrarNotas(db, suyas), repo.anonimizar(db, suyas)];
}

/** Cada noche: borra las de prueba y deja sin datos de la persona las que ya cumplieron su plazo. */
export function limpiezaDeSolicitudes(db: Base, ahora: number): Sentencia[] {
  const dePrueba = repo.dePrueba(ahora - CONSERVAR.pruebaDias * DIA);
  const viejas = repo.paraAnonimizar(ahora - CONSERVAR.solicitudAnos * 365 * DIA);
  return [
    repo.borrarHistorial(db, dePrueba),
    borrarConsentimientos(db, 'solicitud', dePrueba),
    repo.borrar(db, dePrueba),
    repo.borrarNotas(db, viejas),
    repo.anonimizar(db, viejas),
    quitarPersona(db, 'solicitud', repo.ANONIMIZADAS),
  ];
}
