// Entrar al panel: correo y clave, después el código del celular (segundo factor), y queda la sesión.
//
// La primera cuenta (Dueño) se crea con la clave de arranque (secreto CLAVE_ADMIN). Desde que hay un Dueño con
// su segundo factor, esa clave ya no abre nada. Si se pierde el acceso de todos los dueños, ver «Si nadie puede
// entrar» en el README.
import { alAzar, iguales, navegadorYSistema, problema, sha256, type Conexion, type Contexto, type Problema } from '../../../base/servidor';
import { anotarFallo, fallosDesde, huellaDeHoy } from '../../../conexiones/servidor';
import { permisosDe, type Permiso } from '../../permisos';
import * as repo from '../repositorio';
import { claveCorrecta, firmarPaso, guardarClave, leerPaso, revisarClave, revisarTotp, secretoNuevo } from './claves';

export const HORAS_DE_SESION = 12;
export const MINUTOS_DE_PASO = 10;
const INTENTOS_MAXIMOS = 8; // por cada 15 minutos

const DEMASIADOS = problema('Demasiados intentos. Espera 15 minutos.', 429);

export const correoLimpio = (c: unknown) =>
  String(c ?? '')
    .trim()
    .toLowerCase()
    .slice(0, 120);
export const correoValido = (c: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(c);

// --- Las sesiones.

export type PersonaConSesion = repo.FilaSesion & { permisos: Permiso[] };

/** La persona que tiene la sesión abierta, o null. */
export async function personaConSesion(ctx: Contexto, codigo: string | null): Promise<PersonaConSesion | null> {
  if (!codigo) return null;
  const p = await repo.personaDeSesion(ctx.db, await sha256(codigo), Date.now());
  return p && { ...p, permisos: permisosDe(p) };
}

/** Devuelve el código que va en la cookie. */
async function abrirSesion(ctx: Contexto, conexion: Conexion, persona: repo.Persona): Promise<{ sesion: string }> {
  const codigo = alAzar(32);
  const ahora = Date.now();
  const { navegador, sistema } = navegadorYSistema(conexion.navegador);
  const desde = `${navegador} en ${sistema}`;
  const sesion = { huella: await sha256(codigo), persona: persona.id, creada: ahora, vence: ahora + HORAS_DE_SESION * 3600_000, navegador: desde };
  await ctx.db.batch([...repo.abrirSesion(ctx.db, sesion), repo.anotar(ctx.db, persona, 'entrar', persona.correo, desde)]);
  return { sesion: codigo };
}

export async function salir(ctx: Contexto, codigo: string | null) {
  if (codigo) await repo.cerrarSesion(ctx.db, await sha256(codigo)).run();
}

// --- El paso entre la clave y el código: una cookie firmada que dura diez minutos.

export type Paso = 'codigo' | 'configurar';

const darPaso = (ctx: Contexto, para: Paso, persona: string) => firmarPaso(`${para}:${persona}`, Date.now() + MINUTOS_DE_PASO * 60_000, ctx.secretos.firma);

/** De quién es el paso, o null si no es para esto, venció o no está firmado. */
export async function personaDelPaso(ctx: Contexto, para: Paso, cookie: string | null): Promise<string | null> {
  const valor = await leerPaso(cookie, ctx.secretos.firma, Date.now());
  return valor?.startsWith(`${para}:`) ? valor.slice(para.length + 1) : null;
}

const demasiados = async (ctx: Contexto, quien: string) => (await fallosDesde(ctx.db, quien, Date.now() - 15 * 60 * 1000)) >= INTENTOS_MAXIMOS;

// --- Entrar.

export const hayDueno = async (ctx: Contexto) => (await repo.duenosListos(ctx.db)) > 0;

export async function entrar(ctx: Contexto, conexion: Conexion, correo: string, clave: string): Promise<Problema | { paso: string; para: Paso }> {
  const quien = await huellaDeHoy(ctx.db, conexion.ip);
  if (await demasiados(ctx, quien)) return DEMASIADOS;
  const p = await repo.personaPorCorreo(ctx.db, correo);
  if (!(p?.activo === 1 && p.clave && (await claveCorrecta(clave, p.clave)))) {
    await anotarFallo(ctx.db, quien);
    return problema('El correo o la clave no coinciden.', 401);
  }
  const para = p.totp ? 'codigo' : 'configurar';
  return { paso: await darPaso(ctx, para, p.id), para };
}

export async function entrarConCodigo(ctx: Contexto, conexion: Conexion, id: string, codigo: unknown): Promise<Problema | { sesion: string }> {
  const quien = await huellaDeHoy(ctx.db, conexion.ip);
  if (await demasiados(ctx, quien)) return DEMASIADOS;
  const p = await repo.personaPorId(ctx.db, id);
  const paso = p?.activo === 1 && (await revisarTotp(p.totp, codigo, Date.now(), p.totp_paso));
  if (!p || !paso) {
    await anotarFallo(ctx.db, quien);
    return problema('Ese código no sirve. Mira el que muestra ahora tu app.', 401);
  }
  await repo.anotarPaso(ctx.db, id, paso).run();
  return abrirSesion(ctx, conexion, p);
}

// --- Las cuentas nuevas.

const revisarNueva = (clave: string, repetir: string, correo: string) => (clave !== repetir ? 'Las dos claves no son iguales.' : revisarClave(clave, correo));

export interface PrimeraCuenta {
  vieja: string;
  nombre: string;
  correo: string;
  clave: string;
  repetir: string;
}

export async function crearPrimera(ctx: Contexto, conexion: Conexion, d: PrimeraCuenta): Promise<Problema | { paso: string }> {
  const quien = await huellaDeHoy(ctx.db, conexion.ip);
  if (await demasiados(ctx, quien)) return DEMASIADOS;
  const { claveVieja } = ctx.secretos;
  if (!claveVieja || !(await iguales(d.vieja, claveVieja))) {
    await anotarFallo(ctx.db, quien);
    return problema('Esa no es la clave de arranque.', 401);
  }
  if (d.nombre.length < 3) return problema('Escribe tu nombre.');
  if (!correoValido(d.correo)) return problema('Escribe un correo válido.');
  const mal = revisarNueva(d.clave, d.repetir, d.correo);
  if (mal) return problema(mal);
  const existente = await repo.personaPorCorreo(ctx.db, d.correo);
  const id = existente?.id ?? alAzar(12);
  const clave = await guardarClave(d.clave);
  await ctx.db.batch([
    repo.guardarPrimera(ctx.db, { id, correo: d.correo, nombre: d.nombre, clave, yaEstaba: !!existente }),
    repo.anotar(ctx.db, { id, nombre: d.nombre }, 'persona.primera', d.correo),
  ]);
  return { paso: await darPaso(ctx, 'configurar', id) };
}

/** La persona de un enlace de invitación que todavía sirve, o null. */
export const invitada = async (ctx: Contexto, token: string) => (token ? repo.personaInvitada(ctx.db, await sha256(token), Date.now()) : null);

export async function aceptarInvitacion(ctx: Contexto, p: repo.Persona, clave: string, repetir: string): Promise<Problema | { paso: string }> {
  const mal = revisarNueva(clave, repetir, p.correo);
  if (mal) return problema(mal);
  await ctx.db.batch([repo.aceptarInvitacion(ctx.db, p.id, await guardarClave(clave)), repo.anotar(ctx.db, p, 'persona.acepto', p.correo)]);
  return { paso: await darPaso(ctx, 'configurar', p.id) };
}

// --- El segundo factor, la primera vez.

/** La persona y el secreto que va en su app, o null si no le toca configurarlo. */
export async function porConfigurar(ctx: Contexto, id: string): Promise<{ persona: repo.Persona; secreto: string } | null> {
  const persona = await repo.personaPorId(ctx.db, id);
  if (persona?.activo !== 1 || persona.totp) return null;
  if (persona.totp_nuevo) return { persona, secreto: persona.totp_nuevo };
  const secreto = secretoNuevo();
  await repo.proponerTotp(ctx.db, id, secreto).run();
  return { persona, secreto };
}

export async function activarSegundoFactor(
  ctx: Contexto,
  conexion: Conexion,
  persona: repo.Persona,
  secreto: string,
  codigo: unknown,
): Promise<Problema | { sesion: string }> {
  const paso = await revisarTotp(secreto, codigo, Date.now());
  if (!paso) return problema('Ese código no sirve. Revisa que la hora del celular esté bien y escribe el que muestra ahora.');
  await ctx.db.batch([repo.activarTotp(ctx.db, persona.id, secreto, paso), repo.anotar(ctx.db, persona, 'persona.segundo-factor', persona.correo)]);
  return abrirSesion(ctx, conexion, persona);
}
