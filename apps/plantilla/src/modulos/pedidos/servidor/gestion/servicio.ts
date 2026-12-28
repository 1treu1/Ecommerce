// Lo que hace el equipo con los pedidos: verlos, moverlos de estado, anotar y registrar pagos y envíos.
import { cop, enColombia } from '../../../base';
import { fechaYHora, hojaCsv, problema, textoLimpio, type Contexto, type Cuerpo, type Problema } from '../../../base/servidor';
import { olvidarAjustes } from '../../../catalogo/servidor';
import { puede } from '../../../equipo';
import { anotar, type PersonaConSesion } from '../../../equipo/servidor';
import { inventarioDePedido, movimientosDePedido, textoDeFaltantes } from '../../../inventario/servidor';
import { consentimientosDe, verificarConsentimientos } from '../../../legal/servidor';
import { reclamoEnTramite } from '../../../solicitudes/servidor';
import { efectoDeCambio, ESTADOS, esEstado, estaPorSalir, puedeCambiar, VISIBLES_PARA_BODEGA } from '../../estados';
import { enlaceDeSeguimiento } from '../../pedido';
import * as repo from '../repositorio';
import type { LineaGuardada, Pedido } from '../repositorio';

/** Bodega solo ve los pedidos ya confirmados. */
const soloBodega = (yo: PersonaConSesion) => !puede(yo, 'pedidos.todo');

// --- La lista.

/** Lo que se busca en el panel, como llega en la dirección. */
export interface Busqueda {
  dias: number;
  estado: string | null;
  texto: string;
  producto: string;
  conPruebas: boolean;
}

const buscar = (ctx: Contexto, yo: PersonaConSesion, { dias, estado, texto, producto, conPruebas }: Busqueda) =>
  repo.listar(ctx.db, {
    desde: Date.now() - dias * 86400_000,
    estado: esEstado(estado) ? estado : null,
    visibles: soloBodega(yo) ? VISIBLES_PARA_BODEGA : null,
    conPruebas,
    texto: texto.trim().slice(0, 40),
    producto: /^[a-z0-9-]{2,40}$/.test(producto) ? producto : null,
  });

const enLaLista = (p: Pedido) => ({
  numero: p.numero,
  creado: p.creado,
  estado: p.estado,
  nombre: p.nombre,
  celular: p.celular,
  municipio: p.municipio,
  departamento: p.departamento,
  total: p.total,
  avisos: !!p.avisos,
  pideCancelar: !!p.pide_cancelar,
  prueba: !!p.prueba,
  anonimizado: !!p.anonimizado,
});

export async function lista(ctx: Contexto, yo: PersonaConSesion, b: Busqueda) {
  const pedidos = await buscar(ctx, yo, b);
  const conteo: Partial<Record<Pedido['estado'], number>> = {};
  for (const p of pedidos) conteo[p.estado] = (conteo[p.estado] ?? 0) + 1;
  return { pedidos: pedidos.map(enLaLista), conteo };
}

/** Las columnas de la hoja para Excel. Las que no están aquí salen como están en la base. */
const COLUMNAS: [campo: string, valor: (p: Pedido) => unknown][] = [
  ['numero', (p) => p.numero],
  ['creado', (p) => fechaYHora(p.creado)],
  ['estado', (p) => ESTADOS[p.estado]?.nombre ?? p.estado],
  ['nombre', (p) => p.nombre],
  ['celular', (p) => p.celular],
  ['direccion', (p) => p.direccion],
  ['municipio', (p) => p.municipio],
  ['departamento', (p) => p.departamento],
  ['productos', (p) => (JSON.parse(p.lineas) as LineaGuardada[]).map((l) => `${l.cantidad} × ${l.nombre} ${l.presentacion}`).join('; ')],
  ['subtotal', (p) => p.subtotal],
  ['valor_envio', (p) => p.valor_envio],
  ['total', (p) => p.total],
  ['pago_medio', (p) => p.pago_medio],
  ['pago_referencia', (p) => p.pago_referencia],
  ['pago_valor', (p) => p.pago_valor],
  ['transportadora', (p) => p.transportadora],
  ['guia', (p) => p.guia],
];

export async function hoja(ctx: Contexto, yo: PersonaConSesion, b: Busqueda) {
  const pedidos = await buscar(ctx, yo, b);
  await anotar(ctx.db, yo, 'pedidos.exportar', null, `${pedidos.length} pedidos, ${b.dias} días`).run();
  const contenido = hojaCsv(
    COLUMNAS.map(([campo]) => campo),
    pedidos.map((p) => COLUMNAS.map(([, valor]) => valor(p))),
  );
  return { nombre: `pedidos-${enColombia(Date.now()).dia}.csv`, contenido };
}

// --- Un pedido.

const NO_EXISTE = problema('Ese pedido no existe.', 404);

async function pedidoPara(ctx: Contexto, yo: PersonaConSesion, numero: string): Promise<Pedido | null> {
  const p = await repo.porNumero(ctx.db, numero);
  return p && (!soloBodega(yo) || VISIBLES_PARA_BODEGA.includes(p.estado)) ? p : null;
}

/** Lo que el cliente autorizó, con la revisión de cada sello. Bodega no lo necesita. */
async function consentimientosPara(ctx: Contexto, yo: PersonaConSesion, numero: string) {
  if (!puede(yo, 'datos') && !puede(yo, 'pedidos.todo')) return [];
  const revisados = await verificarConsentimientos(ctx, await consentimientosDe(ctx.db, numero));
  return revisados.map(({ sello, huella_persona, ...c }) => c);
}

export async function detalle(ctx: Contexto, yo: PersonaConSesion, numero: string): Promise<Problema | object> {
  const p = await pedidoPara(ctx, yo, numero);
  if (!p) return NO_EXISTE;
  return {
    ...p,
    codigo: undefined,
    reclamoEnTramite: p.celular ? await reclamoEnTramite(ctx.db, p.celular) : null,
    lineas: JSON.parse(p.lineas),
    envio: JSON.parse(p.envio ?? 'null'),
    avisos: JSON.parse(p.avisos ?? '[]'),
    historial: await repo.historialDe(ctx.db, numero),
    consentimientos: await consentimientosPara(ctx, yo, numero),
    enlace: enlaceDeSeguimiento(ctx.origen, p.numero, p.codigo),
    inventario: await inventarioDePedido(ctx, p, estaPorSalir(p.estado)),
    siguientes: ESTADOS[p.estado].siguientes.filter((a) => !puedeCambiar(p.estado, a, yo.permisos)),
  };
}

/** Un cambio sobre un pedido que existe y que esta persona puede ver. */
type Cambio = (ctx: Contexto, yo: PersonaConSesion, p: Pedido, e: Cuerpo) => Promise<Problema | object>;
const sobre =
  (cambiar: Cambio) =>
  async (ctx: Contexto, yo: PersonaConSesion, numero: string, e: Cuerpo): Promise<Problema | object> => {
    const p = await pedidoPara(ctx, yo, numero);
    return p ? cambiar(ctx, yo, p, e) : NO_EXISTE;
  };

/**
 * Pasa el pedido a otro estado. El inventario va en el mismo lote: si no alcanza para apartar, la base deshace también
 * el cambio de estado.
 */
export const cambiarEstado = sobre(async (ctx, yo, p, e) => {
  const { a } = e;
  if (!esEstado(a)) return problema('Ese estado no existe.');
  const noPuede = puedeCambiar(p.estado, a, yo.permisos);
  if (noPuede) return problema(noPuede);
  const nota = textoLimpio(e.nota, 500);
  if (a === 'cancelado' && nota.length < 3) return problema('Escribe por qué se cancela.');
  const transportadora = textoLimpio(e.transportadora, 60) || p.transportadora;
  const guia = textoLimpio(e.guia, 60) || p.guia;
  const t = Date.now();
  const inventario = await movimientosDePedido(ctx, p, efectoDeCambio(p.estado, a, e.volvio === true), yo);
  try {
    await ctx.db.batch([
      ...repo.cambiarEstado(ctx.db, p, t, yo, { a, nota, transportadora, guia }),
      anotar(ctx.db, yo, 'pedido.estado', p.numero, `${ESTADOS[p.estado].nombre} → ${ESTADOS[a].nombre}${nota ? `: ${nota}` : ''}`),
      ...inventario.pasos,
      ...(inventario.texto ? [repo.anotarInterna(ctx.db, p.numero, t, yo, inventario.texto)] : []),
    ]);
  } catch (error) {
    // Lo que la base no deja pasar (migrations/0006 y 0007): apartar más de lo que hay, o hacer dos veces lo mismo.
    const texto = error instanceof Error ? error.message : String(error);
    if (texto.includes('sin existencias')) return problema(await textoDeFaltantes(ctx, p), 409);
    if (texto.includes('UNIQUE') || texto.includes('sin apartado'))
      return problema('Ese cambio ya se hizo o el pedido cambió mientras tanto. Recarga el pedido.', 409);
    throw error;
  }
  if (inventario.pasos.length) await olvidarAjustes(ctx);
  return { ok: true };
});

export const agregarNota = sobre(async (ctx, yo, p, e) => {
  const nota = textoLimpio(e.nota, 1000);
  if (nota.length < 2) return problema('Escribe la nota.');
  const t = Date.now();
  await ctx.db.batch([repo.anotarInterna(ctx.db, p.numero, t, yo, nota), repo.tocar(ctx.db, p.numero, t)]);
  return { ok: true };
});

export const registrarPago = sobre(async (ctx, yo, p, e) => {
  const valor = Math.round(Number(e.valor));
  const medio = textoLimpio(e.medio, 40);
  if (!medio || !(valor > 0)) return problema('Escribe el medio y el valor del pago.');
  const referencia = textoLimpio(e.referencia, 80) || null;
  const t = Date.now();
  await ctx.db.batch([
    repo.registrarPago(ctx.db, p.numero, t, medio, referencia, valor),
    repo.anotarInterna(ctx.db, p.numero, t, yo, `Pago registrado: ${cop(valor)} por ${medio}${referencia ? ` (ref. ${referencia})` : ''}`),
    anotar(ctx.db, yo, 'pedido.pago', p.numero, `${cop(valor)} · ${medio}`),
  ]);
  return { ok: true };
});

export const cambiarEnvio = sobre(async (ctx, yo, p, e) => {
  const transportadora = textoLimpio(e.transportadora, 60) || null;
  const guia = textoLimpio(e.guia, 60) || null;
  const t = Date.now();
  await ctx.db.batch([
    repo.cambiarEnvio(ctx.db, p.numero, t, transportadora, guia),
    repo.anotarInterna(ctx.db, p.numero, t, yo, `Envío: ${transportadora ?? 'sin transportadora'}${guia ? `, guía ${guia}` : ''}`),
    anotar(ctx.db, yo, 'pedido.envio', p.numero, `${transportadora ?? ''} ${guia ?? ''}`.trim()),
  ]);
  return { ok: true };
});
