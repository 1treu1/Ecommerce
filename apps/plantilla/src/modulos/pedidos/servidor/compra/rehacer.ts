// El servidor no le cree al navegador: vuelve a calcular precios y envío con los datos de hoy. Si algo no
// cuadra, el pedido igual se guarda, con un aviso para el equipo: el cliente ya abrió WhatsApp.
import { servicios } from '../../../../data/envios';
import { negocio } from '../../../../negocio';
import { cop } from '../../../base';
import { problema, type Cuerpo, type Problema } from '../../../base/servidor';
import { cargaDe, subtotal, type Linea, type ProductoCatalogo } from '../../../carrito';
import { aplicar, type Ajustes } from '../../../catalogo';
import { cotizar, leerMunicipios, type DatosMunicipios, type Municipio, type Opcion } from '../../../envios';
import datosMunicipios from '../../../envios/datos/municipios.json';

const LINEAS = 30;
const CANTIDAD = 999;

let municipios: Map<string, Municipio> | null = null;
const municipio = (codigo: string) => (municipios ??= new Map(leerMunicipios(datosMunicipios as DatosMunicipios).map((m) => [m.codigo, m]))).get(codigo);

/** Un producto del pedido como se vende hoy, con lo que el equipo debe revisar. null si la tienda no lo conoce. */
function rehacerLinea(base: ProductoCatalogo[], ajustes: Ajustes, l: Cuerpo | null): { linea: Linea; avisos: string[] } | null {
  const original = base.find((x) => x.slug === l?.slug);
  const p = original && aplicar(original, ajustes[original.slug]);
  // Lo agotado no está entre las presentaciones de hoy, pero si el cliente alcanzó a pedirlo, el pedido se guarda.
  const deHoy = p?.presentaciones.find((y) => y.etiqueta === l?.presentacion);
  const x = deHoy ?? original?.presentaciones.find((y) => y.etiqueta === l?.presentacion);
  const cantidad = Math.round(Number(l?.cantidad));
  if (!p || !x || !(cantidad >= 1 && cantidad <= CANTIDAD)) return null;
  const que = `${p.nombre} de ${x.etiqueta}`;
  const visto = Number(l?.precio);
  const avisos = [
    !p.disponible || !deHoy ? `${que} está agotado.` : '',
    x.maximo !== undefined && cantidad > x.maximo ? `Pidió ${cantidad} de ${que} y en el inventario hay ${x.maximo} disponibles.` : '',
    Number.isFinite(visto) && visto !== x.precio ? `El cliente vio ${que} a ${cop(visto)}; hoy cuesta ${cop(x.precio)}.` : '',
  ].filter(Boolean);
  const { slug, nombre, foto, fondo, conservacion, soloMayores } = p;
  const { etiqueta: presentacion, precio, pesoGramos } = x;
  return { linea: { slug, presentacion, cantidad, nombre, foto, fondo, precio, pesoGramos, conservacion, soloMayores }, avisos };
}

/** La forma de envío que eligió el cliente, con el precio de hoy. Si ya no está, la más barata. */
function elegirEnvio(destino: Municipio, lineas: Linea[], elegido: unknown): { envio: Opcion | null; avisos: string[] } {
  const { opciones } = cotizar(destino, cargaDe(lineas), servicios, negocio.frio);
  const envio = opciones.find((o) => o.servicioId === elegido);
  if (envio) return { envio, avisos: [] };
  if (!opciones.length) return { envio: null, avisos: ['A ese municipio no llega todo lo del pedido.'] };
  return { envio: opciones[0], avisos: ['La forma de envío que eligió el cliente ya no estaba; se tomó la más barata.'] };
}

export interface PedidoDeHoy {
  lineas: Linea[];
  destino: Municipio;
  envio: Opcion | null;
  subtotal: number;
  valorEnvio: number;
  total: number;
  avisos: string[];
}

/** El pedido que mandó el navegador, vuelto a calcular con el catálogo, los ajustes del panel y las tarifas de hoy. */
export function rehacerPedido(base: ProductoCatalogo[], ajustes: Ajustes, e: Cuerpo): PedidoDeHoy | Problema {
  if (!Array.isArray(e.lineas) || !e.lineas.length || e.lineas.length > LINEAS) return problema('El pedido no trae productos.');
  const avisos: string[] = [];
  const lineas: Linea[] = [];
  for (const l of e.lineas as (Cuerpo | null)[]) {
    const r = rehacerLinea(base, ajustes, l);
    if (!r) return problema('Hay un producto que la tienda no conoce.');
    lineas.push(r.linea);
    avisos.push(...r.avisos);
  }
  const destino = municipio(String(e.destino ?? ''));
  if (!destino) return problema('El municipio no está en la lista.');
  const { envio, avisos: delEnvio } = elegirEnvio(destino, lineas, e.envio);
  avisos.push(...delEnvio);
  const sub = subtotal(lineas);
  const valorEnvio = envio?.total ?? 0;
  return { lineas, destino, envio, subtotal: sub, valorEnvio, total: sub + valorEnvio, avisos };
}
