// Lo que las páginas necesitan saber de la tienda. Solo se usa al construir el sitio: la ficha entera (con lo que no
// se publica) se lee aquí, y a las páginas solo llega lo que ellas muestran.
import { getCollection, type CollectionEntry } from 'astro:content';
import { AstroError } from 'astro/errors';
import { expediente, negocio } from '../../negocio';
import { servicios, zonas } from '../../data/envios';
import { marca } from '../../data/marca';
import { enColombia, enlaceWhatsApp, oPorConfirmar } from '../base';
import { etiqueta, type Presentacion, type ProductoCatalogo } from '../carrito';
import { avisos, estaListo, loQueFrena, motivoDelFreno, revisar, type ProductoParaRevisar, type Revision } from '../ficha';
import { listaPrecios, textoDesde } from './ajustes';

export type Producto = CollectionEntry<'productos'>;

/** Por su `orden`, y con el mismo orden, por el nombre del archivo. */
export async function todos(): Promise<Producto[]> {
  const lista = await getCollection('productos');
  return lista.sort((a, b) => a.data.orden - b.data.orden || a.id.localeCompare(b.id));
}

/** El día de hoy en Colombia: 2026-12-16. */
export const hoy = () => enColombia(Date.now()).dia;

/** La primera foto real (no un dibujo). Meta y Google no reciben dibujos. */
export const fotoReal = (p: Producto) => p.data.fotos.find((f) => f.src.format !== 'svg');

/** Lo que lleva alcohol es solo para mayores, salvo que el producto diga otra cosa (y entonces la revisión no lo deja pasar). */
export const soloMayores = (p: Producto) => p.data.soloMayores ?? p.data.conservacion === 'alcohol';

/** Cómo se llama cada presentación: «500 g», «6 unidades», «Talla M». */
const etiquetas = (p: Producto) => p.data.presentaciones.map((x) => etiqueta(x.contenido, x.unidad, x.nombre));

export const paraRevisar = (p: Producto): ProductoParaRevisar => ({
  id: p.id,
  nombre: p.data.nombre,
  permiso: p.data.permiso,
  muestra: p.data.muestra,
  fotoReal: !!fotoReal(p),
  conservacion: p.data.conservacion,
  soloMayores: soloMayores(p),
  etiquetas: etiquetas(p),
  ventaSinPermiso: !!p.data.ventaSinPermiso,
});

let revisada: Promise<Revision> | undefined;

/** Lo que está mal escrito o falta en la ficha (src/modulos/ficha/revision.ts). Se revisa una sola vez por construcción. */
export const revision = () =>
  (revisada ??= todos().then((lista) => revisar({ negocio, expediente, zonas, servicios, marca, productos: lista.map(paraRevisar) }, hoy())));

let avisada = false;

/**
 * Frena la construcción si la ficha está mal escrita o le falta algo para el estado que dice (negocio.estado).
 * Si no, muestra una sola vez lo que falta y no frena. La llama cada página (Base.astro): la revisión es una sola.
 */
export async function revisarLaFicha(): Promise<void> {
  const r = await revision();
  const motivo = motivoDelFreno(r, negocio.estado);
  if (motivo) throw new AstroError(motivo, 'Arréglalo en la ficha (src/negocio.ts, src/data/ y src/content/productos) y vuelve a construir.');
  if (avisada) return;
  avisada = true;
  const lista = avisos(r);
  if (lista) console.warn(`\n${lista}\n`);
}

/** En prueba, el pedido y el reclamo se muestran pero no se envían. */
export const enPrueba = () => negocio.estado === 'prueba';

/** Lo que falta para pasar a «vendiendo»: «el número de WhatsApp», «los productos reales»… */
export const faltaParaVender = async () => loQueFrena((await revision()).falta, 'vendiendo').map((p) => p.falta);

/** Sale en Google, en el mapa del sitio y en el catálogo de Meta: la tienda está abierta y el producto, listo. */
export const productoEnGoogle = (p: Producto) => negocio.estado === 'abierta' && estaListo(paraRevisar(p), expediente.permisos, hoy());

/** "250 g", "1 kg", "Talla M", con su precio y su peso. */
export const presentaciones = (p: Producto): Presentacion[] =>
  p.data.presentaciones.map((x) => ({
    etiqueta: etiqueta(x.contenido, x.unidad, x.nombre),
    contenido: x.contenido,
    unidad: x.unidad,
    precio: x.precio,
    pesoGramos: x.peso,
  }));

/** El fondo de sus fotos en el carrito y en la galería. */
export const fondoDe = (p: Producto) => p.data.fondo ?? marca.colores.secondary;

export function paraCatalogo(p: Producto): ProductoCatalogo {
  return {
    slug: p.id,
    nombre: p.data.nombre,
    foto: p.data.fotos[0].src.src,
    fondo: fondoDe(p),
    disponible: p.data.disponible,
    conservacion: p.data.conservacion,
    soloMayores: soloMayores(p),
    presentaciones: presentaciones(p),
  };
}

/** true, o por qué no tiene derecho de retracto (Ley 1480, artículo 47). Lo congelado es perecedero. */
export const retractoDe = (p: Producto) => p.data.retracto ?? (p.data.conservacion === 'congelado' ? 'perecedero' : true);

/** Por qué no tiene retracto, en palabras: «es perecedero». */
export const SIN_RETRACTO_EN_PALABRAS = { perecedero: 'es perecedero', 'a-la-medida': 'se hace a la medida', 'uso-personal': 'es de uso personal' } as const;

/** Lo que las políticas necesitan saber de lo que se vende: si hay alcohol o congelado, y el retracto de cada producto. */
export async function loQueVende() {
  const lista = await todos();
  return {
    alcohol: lista.some(soloMayores),
    congelado: lista.some((p) => p.data.conservacion === 'congelado'),
    conRetracto: lista.filter((p) => retractoDe(p) === true).map((p) => p.data.nombre),
    sinRetracto: lista.flatMap((p) => {
      const r = retractoDe(p);
      return r === true ? [] : [{ nombre: p.data.nombre, porque: SIN_RETRACTO_EN_PALABRAS[r] }];
    }),
  };
}

/** "Desde $4.000", "$4.000" o "Agotado por ahora". El Worker lo reescribe igual si cambia en el panel. */
export const desde = (p: Producto) => textoDesde(paraCatalogo(p));

/** "250 g: $4.000 · 500 g: $7.000" o "Agotado por ahora". */
export const precios = (p: Producto) => listaPrecios(paraCatalogo(p));

/** Enlace para escribirle al negocio. Sin número todavía, lleva al aviso de prueba. */
export const escribirnos = (texto: string) => (negocio.whatsapp ? enlaceWhatsApp(negocio.whatsapp, texto) : '#prueba');

/** "a, b y c" */
export const enLista = (xs: string[]) => new Intl.ListFormat('es').format(xs);

const { notificaciones } = negocio.vendedor;
const judicial = notificaciones && notificaciones !== 'las-mismas' ? notificaciones : null;

/** Los datos del vendedor que la ley pide mostrar. Lo que todavía no se tiene dice «por confirmar»: nunca se inventa. */
const TIPOS = {
  persona: 'persona natural',
  sociedad: 'sociedad',
  'sin-animo-de-lucro': 'entidad sin ánimo de lucro',
  'por-confirmar': 'tipo de vendedor por confirmar',
} as const;

export const vendedor = {
  tipo: negocio.vendedor.tipo,
  /** «persona natural», «sociedad», «entidad sin ánimo de lucro». */
  tipoEnPalabras: TIPOS[negocio.vendedor.tipo],
  nombre: oPorConfirmar(negocio.vendedor.nombre),
  nit: oPorConfirmar(negocio.vendedor.nit),
  direccion: oPorConfirmar(negocio.vendedor.direccion),
  ciudad: oPorConfirmar(negocio.vendedor.ciudad),
  correo: oPorConfirmar(negocio.vendedor.correo),
  whatsapp: negocio.whatsapp ? '+' + negocio.whatsapp : 'por confirmar',
  /** Para notificaciones judiciales (Ley 1480, artículo 50). */
  notificaciones: {
    direccion: oPorConfirmar(judicial?.direccion ?? negocio.vendedor.direccion),
    correo: oPorConfirmar(judicial?.correo ?? negocio.vendedor.correo),
  },
};

export { leyendasAlcohol } from '../legal';
