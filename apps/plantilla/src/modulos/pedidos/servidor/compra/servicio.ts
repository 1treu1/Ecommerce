// Lo que hace el cliente: pedir, ver cómo va su pedido y pedir que se cancele.
import { delAlcohol } from '../../../../data/textos';
import { negocio } from '../../../../negocio';
import { celular, cop } from '../../../base';
import { esProblema, iguales, problema, textoLimpio, type Conexion, type Contexto, type Cuerpo, type Problema } from '../../../base/servidor';
import { llevaAlcohol } from '../../../carrito';
import { catalogoBase, leerAjustes } from '../../../catalogo/servidor';
import { pasoElLimite } from '../../../conexiones/servidor';
import { consentimientos } from '../../../legal/servidor';
import { ESTADOS, sePuedeCancelar } from '../../estados';
import * as repo from '../repositorio';
import type { EnvioGuardado, LineaGuardada, Pedido } from '../repositorio';
import { rehacerPedido, type PedidoDeHoy } from './rehacer';

const PEDIDOS_POR_HORA = 15; // por conexión: frena a quien llene la base a propósito
const CONSULTAS_POR_HORA = 120;

const NUMERO = /^\d{6}-[A-Z2-9]{4}$/;
const CODIGO = /^[\w-]{20,64}$/;

// --- Guardar el pedido.

/** Quién pide y qué aceptó. Nada de esto se calcula: es lo que escribió la persona. */
interface Cliente {
  nombre: string;
  celular: string;
  direccion: string | null;
  indicaciones: string | null;
  mayorDeEdad: boolean;
  promociones: boolean;
}

function leerCliente(d: Cuerpo): Cliente | Problema {
  const nombre = textoLimpio(d.nombre, 80);
  const cel = celular(String(d.celular ?? ''));
  if (nombre.length < 3 || !cel) return problema('Faltan el nombre o el celular');
  if (d.aceptaTerminos !== true || d.aceptaDatos !== true) return problema('Faltan las autorizaciones');
  return {
    nombre,
    celular: cel,
    direccion: textoLimpio(d.direccion, 160) || null,
    indicaciones: textoLimpio(d.indicaciones, 300) || null,
    mayorDeEdad: d.mayorDeEdad === true,
    promociones: negocio.modulos.promociones && d.aceptaPromociones === true,
  };
}

const guardarLinea = ({ slug, nombre, presentacion, cantidad, precio, conservacion }: PedidoDeHoy['lineas'][number]): LineaGuardada => ({
  slug,
  nombre,
  presentacion,
  cantidad,
  precio,
  conservacion,
});

const guardarEnvio = ({ servicioId, empresa, entrega, medio, total, estimada, diasMin, diasMax, termos }: EnvioGuardado): EnvioGuardado => ({
  servicioId,
  empresa,
  entrega,
  medio,
  total,
  estimada,
  diasMin,
  diasMax,
  termos,
});

const leerTotal = (v: unknown) => (Number.isFinite(Number(v)) ? Math.round(Number(v)) : null);

export async function crear(ctx: Contexto, conexion: Conexion, e: Cuerpo): Promise<Problema | object> {
  const numero = String(e.numero ?? '');
  const codigo = String(e.codigo ?? '');
  if (!NUMERO.test(numero) || !CODIGO.test(codigo)) return problema('Número o código no válido');
  const cliente = leerCliente((e.datos ?? {}) as Cuerpo);
  if (esProblema(cliente)) return cliente;

  const existente = await repo.porNumero(ctx.db, numero);
  if (existente) return existente.codigo === codigo ? { ok: true, numero, repetido: true } : problema('Ese número ya existe', 409);
  if (await pasoElLimite(ctx.db, conexion.ip, 'pedido', PEDIDOS_POR_HORA)) return problema('Demasiados pedidos seguidos', 429);

  const p = rehacerPedido(await catalogoBase(ctx), await leerAjustes(ctx), e);
  if (esProblema(p)) return p;
  const alcohol = llevaAlcohol(p.lineas);
  const totalCliente = leerTotal(e.totalCliente);
  const avisos = [
    ...p.avisos,
    ...(alcohol && !cliente.mayorDeEdad ? [delAlcohol.aviso] : []),
    ...(totalCliente !== null && totalCliente !== p.total
      ? [`El cliente vio un total de ${cop(totalCliente)}; con los precios de hoy es ${cop(p.total)}.`]
      : []),
  ];
  const { mayorDeEdad, promociones, ...persona } = cliente;
  const guardado = {
    ...persona,
    numero,
    codigo,
    creado: Date.now(),
    municipio: p.destino.nombre,
    departamento: p.destino.departamento,
    dane: p.destino.codigo,
    envio: p.envio && guardarEnvio(p.envio),
    lineas: p.lineas.map(guardarLinea),
    subtotal: p.subtotal,
    valor_envio: p.valorEnvio,
    total: p.total,
    total_cliente: totalCliente,
    avisos,
    mayor_de_edad: Number(mayorDeEdad),
    promociones: Number(promociones),
    // Con la tienda en prueba, todo pedido es de prueba, diga lo que diga el navegador (R28). Después, uno marcado de
    // prueba se borra al otro día: solo le sirve al equipo para probar la tienda publicada.
    prueba: Number(negocio.estado === 'prueba' || e.prueba === true),
  };
  // El pedido y la prueba de lo que autorizó se guardan juntos: o queda todo, o nada.
  const decisiones = {
    terminos: true,
    datos: true,
    ...(negocio.modulos.promociones ? { promociones } : {}),
    ...(alcohol ? { 'mayor-de-edad': mayorDeEdad } : {}),
  };
  await ctx.db.batch([
    ...repo.guardar(ctx.db, guardado),
    ...(await consentimientos(ctx, conexion, { origen: 'pedido', referencia: numero, nombre: cliente.nombre, celular: cliente.celular, decisiones })),
  ]);
  return { ok: true, numero };
}

// --- El enlace de seguimiento. Muestra el pedido sin ningún dato de la persona.

/** El pedido de un enlace de seguimiento, si el número y el código son los suyos. */
export async function pedidoDelEnlace(ctx: Contexto, e: Cuerpo): Promise<Problema | Pedido> {
  const numero = String(e.n ?? '');
  const codigo = String(e.c ?? '');
  const p = NUMERO.test(numero) && CODIGO.test(codigo) ? await repo.porNumero(ctx.db, numero) : null;
  return p && (await iguales(p.codigo, codigo)) ? p : problema('No encontramos ese pedido. Revisa el enlace que te llegó.', 404);
}

/** true si esta conexión ya consultó demasiadas veces en la última hora. */
export const consultaDemasiado = (ctx: Contexto, conexion: Conexion) => pasoElLimite(ctx.db, conexion.ip, 'seguimiento', CONSULTAS_POR_HORA);

export async function seguimiento(ctx: Contexto, p: Pedido) {
  const historial = await repo.historialDe(ctx.db, p.numero);
  const envio = JSON.parse(p.envio ?? 'null') as EnvioGuardado | null;
  return {
    numero: p.numero,
    creado: p.creado,
    estado: p.estado,
    estadoNombre: ESTADOS[p.estado]?.nombre ?? p.estado,
    estadoTexto: ESTADOS[p.estado]?.cliente ?? '',
    historial: historial.flatMap((h) => (h.a ? [{ t: h.t, estado: h.a, nombre: ESTADOS[h.a]?.nombre ?? h.a }] : [])),
    lineas: (JSON.parse(p.lineas) as LineaGuardada[]).map(({ slug, nombre, presentacion, cantidad, precio }) => ({
      slug,
      nombre,
      presentacion,
      cantidad,
      precio,
    })),
    subtotal: p.subtotal,
    valorEnvio: p.valor_envio,
    total: p.total,
    envio: envio && { empresa: envio.empresa, entrega: envio.entrega, estimada: envio.estimada, diasMin: envio.diasMin, diasMax: envio.diasMax },
    municipio: p.municipio,
    departamento: p.departamento,
    transportadora: p.transportadora,
    guia: p.guia,
    puedeCancelar: sePuedeCancelar(p.estado) && !p.pide_cancelar,
    pidioCancelar: !!p.pide_cancelar,
  };
}

/** El cliente pide cancelar. No cancela solo: le avisa al equipo, que habla con él. */
export async function pedirCancelacion(ctx: Contexto, p: Pedido, e: Cuerpo): Promise<Problema | object> {
  if (!sePuedeCancelar(p.estado)) return problema('El pedido ya salió: escríbenos por WhatsApp.');
  if (!p.pide_cancelar) await ctx.db.batch(repo.pedirCancelacion(ctx.db, p.numero, Date.now(), textoLimpio(e.motivo, 300) || 'Sin motivo'));
  return { ok: true };
}
