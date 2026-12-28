import { celular } from '../../base';
import { problema, textoLimpio, type Contexto, type Cuerpo, type Problema } from '../../base/servidor';
import { anotar, type PersonaConSesion } from '../../equipo/servidor';
import { RECLAMOS_DE_DATOS, TIPOS } from '../../legal';
import {
  consentimientos,
  consentimientosDe,
  consentimientosDelCelular,
  quitarPersonaDelCelular,
  textosPorHuella,
  verificarConsentimientos,
  type FilaConsentimiento,
} from '../../legal/servidor';
import { anonimizarPedidos, corregirPedidos, pedidosDelCelular, sinPromociones, type PedidoGuardado } from '../../pedidos/servidor';
import { anonimizarSolicitudes, corregirSolicitudes, solicitudesDelCelular, type Solicitud } from '../../solicitudes/servidor';

const FALTA_CELULAR = problema('Escribe un celular de 10 números.');
const FALTA_MOTIVO = problema('Escribe el motivo (por ejemplo, el radicado de la solicitud).');

// En la actividad, el celular va tapado: basta para reconocer el caso sin copiar el dato.
const tapar = (c: string) => `${c.slice(0, 3)}•••••${c.slice(-2)}`;

// --- Ver.

/** Todo lo que la tienda tiene de un celular. */
async function todoDe(ctx: Contexto, cel: string) {
  const { db } = ctx;
  const [pedidos, solicitudes, autorizaciones] = await db.batch([
    pedidosDelCelular(db, cel),
    solicitudesDelCelular(db, cel),
    consentimientosDelCelular(db, cel),
  ]);
  return {
    pedidos: pedidos.results as unknown as PedidoGuardado[],
    solicitudes: solicitudes.results as unknown as Solicitud[],
    consentimientos: await verificarConsentimientos(ctx, autorizaciones.results as unknown as FilaConsentimiento[]),
  };
}

export async function buscar(ctx: Contexto, yo: PersonaConSesion, escrito: string): Promise<Problema | object> {
  const cel = celular(escrito);
  if (!cel) return FALTA_CELULAR;
  const todo = await todoDe(ctx, cel);
  await anotar(ctx.db, yo, 'datos.buscar', tapar(cel)).run();
  return {
    celular: cel,
    reclamoEnTramite: todo.solicitudes.find((s) => RECLAMOS_DE_DATOS.includes(s.tipo) && s.estado !== 'respondida')?.radicado ?? null,
    pedidos: todo.pedidos.map(({ numero, creado, estado, nombre, municipio, total, promociones, anonimizado }) => ({
      numero,
      creado,
      estado,
      nombre,
      municipio,
      total,
      promociones,
      anonimizado,
    })),
    solicitudes: todo.solicitudes.map((s) => ({ radicado: s.radicado, t: s.t, tipo: TIPOS[s.tipo]?.nombre ?? s.tipo, estado: s.estado })),
    consentimientos: todo.consentimientos.map(({ sello, huella_persona, ...c }) => c),
  };
}

/** Lo mismo, completo y en un archivo, para entregárselo a la persona. Sin el código de sus enlaces ni los sellos. */
export async function exportar(ctx: Contexto, yo: PersonaConSesion, escrito: string): Promise<Problema | { nombre: string; contenido: string }> {
  const cel = celular(escrito);
  if (!cel) return FALTA_CELULAR;
  const todo = await todoDe(ctx, cel);
  await anotar(ctx.db, yo, 'datos.exportar', tapar(cel)).run();
  const salida = {
    celular: cel,
    generado: new Date().toISOString(),
    nota: 'Datos personales que la tienda tiene de este celular (Ley 1581 de 2012).',
    pedidos: todo.pedidos.map(({ codigo, ...p }) => ({ ...p, lineas: JSON.parse(p.lineas), envio: JSON.parse(p.envio ?? 'null') })),
    solicitudes: todo.solicitudes,
    consentimientos: todo.consentimientos.map(({ sello, ...c }) => c),
  };
  return { nombre: `datos-${cel}.json`, contenido: JSON.stringify(salida, null, 2) };
}

/** La prueba de lo que se autorizó en un pedido o una solicitud, con el texto exacto de cada política. */
export async function prueba(ctx: Contexto, yo: PersonaConSesion, referencia: string) {
  const filas = await consentimientosDe(ctx.db, referencia);
  const huellas = [...new Set(filas.flatMap((c) => c.huella_texto ?? []))];
  const textos = await textosPorHuella(ctx.db, huellas);
  await anotar(ctx.db, yo, 'datos.prueba', referencia).run();
  return { referencia, consentimientos: await verificarConsentimientos(ctx, filas), textos, generado: Date.now() };
}

// --- Cambiar.

/** Retira el permiso para mandarle promociones. Queda como una autorización nueva, en no. */
export async function retirarPromociones(ctx: Contexto, yo: PersonaConSesion, e: Cuerpo): Promise<Problema | object> {
  const cel = celular(String(e.celular ?? ''));
  if (!cel) return FALTA_CELULAR;
  const referencia = textoLimpio(e.radicado, 30) || `panel-${Date.now()}`;
  const conexion = { ip: null, navegador: `Panel: ${yo.nombre}` };
  await ctx.db.batch([
    sinPromociones(ctx.db, cel),
    ...(await consentimientos(ctx, conexion, { origen: 'panel', referencia, nombre: null, celular: cel, decisiones: { promociones: false } })),
    anotar(ctx.db, yo, 'datos.revocar-promociones', tapar(cel), referencia),
  ]);
  return { ok: true };
}

/**
 * Corrige el nombre o el celular (Ley 1581, art. 8 b). Las autorizaciones no se tocan: son la prueba de lo que la
 * persona escribió ese día, y siguen unidas al pedido por su número.
 */
export async function corregir(ctx: Contexto, yo: PersonaConSesion, e: Cuerpo): Promise<Problema | object> {
  const cel = celular(String(e.celular ?? ''));
  const nombre = textoLimpio(e.nombre, 80);
  const nuevo = String(e.nuevoCelular ?? '').trim() ? celular(String(e.nuevoCelular)) : cel;
  const motivo = textoLimpio(e.motivo, 300);
  if (!cel) return FALTA_CELULAR;
  if (!nuevo) return problema('El celular corregido debe tener 10 números.');
  if (!nombre && nuevo === cel) return problema('Escribe el nombre o el celular corregido.');
  if (nombre && nombre.length < 2) return problema('El nombre es muy corto.');
  if (motivo.length < 5) return FALTA_MOTIVO;
  const detalle = [motivo, nombre && 'nombre corregido', nuevo !== cel && `celular cambiado a ${tapar(nuevo)}`].filter(Boolean).join(' · ');
  const [pedidos, solicitudes] = await ctx.db.batch([
    corregirPedidos(ctx.db, cel, nombre || null, nuevo),
    corregirSolicitudes(ctx.db, cel, nombre || null, nuevo),
    anotar(ctx.db, yo, 'datos.corregir', tapar(cel), detalle),
  ]);
  return { ok: true, celular: nuevo, pedidos: pedidos.meta.changes, solicitudes: solicitudes.meta.changes };
}

/**
 * Quita los datos de la persona y deja lo demás (productos, valores, fechas, estados), que puede ser soporte de una
 * venta. Las autorizaciones conservan su huella_persona, así que el sello sigue cuadrando.
 */
export async function anonimizar(ctx: Contexto, yo: PersonaConSesion, e: Cuerpo): Promise<Problema | object> {
  const cel = celular(String(e.celular ?? ''));
  const motivo = textoLimpio(e.motivo, 300);
  if (!cel) return FALTA_CELULAR;
  if (motivo.length < 5) return FALTA_MOTIVO;
  const hechos = await ctx.db.batch([anonimizarPedidos(ctx.db, cel), quitarPersonaDelCelular(ctx.db, cel), ...anonimizarSolicitudes(ctx.db, cel)]);
  const [pedidos, autorizaciones] = hechos.map((r) => r.meta.changes);
  const solicitudes = hechos[hechos.length - 1].meta.changes;
  const detalle = `${motivo} · ${pedidos} pedidos, ${solicitudes} solicitudes, ${autorizaciones} consentimientos`;
  await anotar(ctx.db, yo, 'datos.anonimizar', tapar(cel), detalle).run();
  return { ok: true, pedidos, solicitudes, consentimientos: autorizaciones };
}
