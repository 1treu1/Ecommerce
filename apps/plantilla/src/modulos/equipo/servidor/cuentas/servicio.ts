// Las cuentas del equipo: el Dueño invita, cambia roles y quita el acceso. Cada quien cambia su propia clave.
import { alAzar, problema, sha256, type Contexto, type Cuerpo, type Problema } from '../../../base/servidor';
import { esRol, ROLES } from '../../permisos';
import { claveCorrecta, guardarClave, revisarClave } from '../entrada/claves';
import { correoLimpio, correoValido, type PersonaConSesion } from '../entrada/servicio';
import * as repo from '../repositorio';

const HORAS_DE_INVITACION = 72;
const HECHO = { ok: true };

export async function cambiarMiClave(ctx: Contexto, yo: PersonaConSesion, e: Cuerpo): Promise<Problema | object> {
  const guardada = (await repo.personaPorId(ctx.db, yo.id))?.clave;
  if (!(await claveCorrecta(String(e.actual ?? ''), guardada))) return problema('La clave actual no es esa.');
  const mal = revisarClave(e.nueva, yo.correo);
  if (mal) return problema(mal);
  await ctx.db.batch([
    repo.cambiarClave(ctx.db, yo.id, await guardarClave(String(e.nueva))),
    repo.cerrarLasDemas(ctx.db, yo.id, yo.sesion),
    repo.anotar(ctx.db, yo, 'persona.clave', yo.correo),
  ]);
  return HECHO;
}

export const actividad = (ctx: Contexto, filtro: string) => repo.actividadReciente(ctx.db, filtro);
export const equipo = async (ctx: Contexto) => ({ personas: await repo.listaDelEquipo(ctx.db, Date.now()), roles: ROLES });

/** Un enlace para crear la clave. En la base solo queda su huella. */
async function nuevaInvitacion(ctx: Contexto) {
  const token = alAzar(24);
  return { huella: await sha256(token), vence: Date.now() + HORAS_DE_INVITACION * 3600_000, enlace: `${ctx.origen}/admin/invitacion?t=${token}` };
}

export async function invitar(ctx: Contexto, yo: PersonaConSesion, e: Cuerpo): Promise<Problema | object> {
  const correo = correoLimpio(e.correo);
  const nombre = String(e.nombre ?? '')
    .trim()
    .slice(0, 80);
  if (!correoValido(correo)) return problema('Escribe un correo válido.');
  if (nombre.length < 3) return problema('Escribe el nombre de la persona.');
  if (!esRol(e.rol)) return problema('Elige un rol.');
  if (await repo.personaPorCorreo(ctx.db, correo)) return problema('Ya hay alguien con ese correo.', 409);
  const inv = await nuevaInvitacion(ctx);
  const id = alAzar(12);
  await ctx.db.batch([
    repo.invitar(ctx.db, { id, correo, nombre, rol: e.rol, precios: e.precios ? 1 : 0 }, inv, yo.id),
    repo.anotar(ctx.db, yo, 'persona.invitar', correo, `${ROLES[e.rol].nombre}${e.precios ? ' + productos' : ''}`),
  ]);
  return { ok: true, id, enlace: inv.enlace, vence: inv.vence };
}

const NO_EXISTE = problema('Esa persona no existe.', 404);

/** Para quien perdió la clave o el celular: empieza otra vez, con un enlace nuevo. */
export async function restablecer(ctx: Contexto, yo: PersonaConSesion, id: string): Promise<Problema | object> {
  const p = await repo.personaPorId(ctx.db, id);
  if (!p) return NO_EXISTE;
  const inv = await nuevaInvitacion(ctx);
  await ctx.db.batch([repo.volverAInvitar(ctx.db, p.id, inv), repo.cerrarSesionesDe(ctx.db, p.id), repo.anotar(ctx.db, yo, 'persona.restablecer', p.correo)]);
  return { ok: true, enlace: inv.enlace, vence: inv.vence };
}

export async function cerrarSesiones(ctx: Contexto, yo: PersonaConSesion, id: string): Promise<Problema | object> {
  const p = await repo.personaPorId(ctx.db, id);
  if (!p) return NO_EXISTE;
  await ctx.db.batch([repo.cerrarSesionesDe(ctx.db, p.id), repo.anotar(ctx.db, yo, 'persona.cerrar-sesiones', p.correo)]);
  return HECHO;
}

/** Cambia el rol, el permiso de productos o el acceso. Siempre queda al menos un Dueño. */
export async function cambiarAcceso(ctx: Contexto, yo: PersonaConSesion, id: string, e: Cuerpo): Promise<Problema | object> {
  const p = await repo.personaPorId(ctx.db, id);
  if (!p) return NO_EXISTE;
  const rol = e.rol === undefined ? p.rol : e.rol;
  const activo = e.activo === undefined ? p.activo : e.activo ? 1 : 0;
  const precios = e.precios === undefined ? p.precios : e.precios ? 1 : 0;
  if (!esRol(rol)) return problema('Elige un rol.');
  const dejaDeSerDueno = p.rol === 'dueno' && p.activo === 1 && (rol !== 'dueno' || !activo);
  if (dejaDeSerDueno && (await repo.otrosDuenos(ctx.db, p.id)) === 0) return problema('Tiene que quedar al menos un Dueño con acceso.');
  const cambios: string[] = [];
  if (rol !== p.rol) cambios.push(`rol: ${ROLES[p.rol]?.nombre ?? p.rol} → ${ROLES[rol].nombre}`);
  if (precios !== p.precios) cambios.push(precios ? 'puede cambiar productos' : 'ya no cambia productos');
  if (activo !== p.activo) cambios.push(activo ? 'acceso devuelto' : 'acceso quitado');
  if (!cambios.length) return HECHO;
  await ctx.db.batch([
    repo.cambiarAcceso(ctx.db, p.id, rol, activo, precios),
    ...(activo ? [] : [repo.cerrarSesionesDe(ctx.db, p.id)]),
    repo.anotar(ctx.db, yo, activo ? 'persona.cambiar' : 'persona.quitar', p.correo, cambios.join(' · ')),
  ]);
  return HECHO;
}
