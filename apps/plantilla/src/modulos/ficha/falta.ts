// La lista «Qué falta»: cada dato que no está, dónde se escribe, qué preguntarle al dueño y qué estado de la tienda frena.
// Es una sola. Sale al construir, en el panel y en el cuestionario del cliente.
import { falta as noEsta } from '../base';
import type { Servicio } from '../envios';
import type { Expediente, Negocio } from './esquema';
import { situacionDelPermiso, type ProductoConPermiso } from './permisos';

export interface ProductoParaRevisar extends ProductoConPermiso {
  nombre: string;
  muestra: boolean;
  /** Tiene una foto real, no solo un dibujo. */
  fotoReal: boolean;
  conservacion: 'congelado' | 'seco' | 'alcohol';
  soloMayores: boolean;
  /** Las presentaciones, como se leen en la tienda. */
  etiquetas: string[];
  ventaSinPermiso: boolean;
}

export interface Pendiente {
  /** Para reconocerlo: 'vendedor.nit'. */
  clave: string;
  /** «el NIT del vendedor» */
  falta: string;
  /** Dónde y cómo se arregla. */
  arreglo: string;
  /** Lo que se le pregunta al dueño de la tienda, en palabras de todos los días. */
  pregunta: string;
  /** El estado al que no se puede pasar sin esto. null = solo avisa. */
  frena: 'vendiendo' | 'abierta' | null;
}

export interface LoQueSeRevisa {
  negocio: Negocio;
  expediente: Expediente;
  servicios: Servicio[];
  productos: ProductoParaRevisar[];
}

const enLista = (xs: string[]) => new Intl.ListFormat('es').format(xs);
const enNegocio = (campo: string, como = '') => `Escríbelo en \`src/negocio.ts\`, en \`${campo}\`${como ? `: ${como}` : ''}.`;

function delVendedor({ vendedor: v, whatsapp, datosPersonales }: Negocio): Pendiente[] {
  const lista: Pendiente[] = [];
  const pedir = (esta: boolean, p: Pendiente) => void (esta || lista.push(p));
  const comoEnElRut = 'como sale en el RUT o en la Cámara de Comercio';
  pedir(v.tipo !== 'por-confirmar', {
    clave: 'vendedor.tipo',
    falta: 'si quien vende es una persona, una sociedad o una entidad sin ánimo de lucro',
    arreglo: enNegocio('vendedor.tipo', "'persona', 'sociedad' o 'sin-animo-de-lucro'"),
    pregunta: '¿Quién vende: una persona, una sociedad (S. A. S., Ltda.) o una entidad sin ánimo de lucro (asociación, fundación, cooperativa)?',
    frena: 'vendiendo',
  });
  pedir(!!whatsapp, {
    clave: 'whatsapp',
    falta: 'el número de WhatsApp',
    arreglo: enNegocio('whatsapp', '57 y los 10 números del celular, sin espacios'),
    pregunta: '¿A qué número de WhatsApp llegan los pedidos?',
    frena: 'vendiendo',
  });
  const datos: [campo: 'nombre' | 'nit' | 'direccion' | 'ciudad' | 'correo', falta: string, como: string, pregunta: string][] = [
    ['nombre', 'el nombre legal del vendedor', comoEnElRut, '¿Cuál es el nombre legal de quien vende, como sale en el RUT o en la Cámara de Comercio?'],
    ['nit', 'el NIT del vendedor', 'con el número de verificación, como sale en el RUT', '¿Cuál es su NIT? Si vende una persona sin NIT, su cédula.'],
    ['direccion', 'la dirección del vendedor', comoEnElRut, '¿En qué dirección está?'],
    ['ciudad', 'el municipio del vendedor', 'municipio y departamento, separados por una coma', '¿En qué municipio y departamento?'],
    ['correo', 'el correo del vendedor', 'el que sí se revisa', '¿A qué correo le puede escribir un cliente?'],
  ];
  for (const [campo, falta, como, pregunta] of datos)
    pedir(!noEsta(v[campo]), { clave: `vendedor.${campo}`, falta, arreglo: enNegocio(`vendedor.${campo}`, como), pregunta, frena: 'vendiendo' });
  pedir(!!v.notificaciones, {
    clave: 'vendedor.notificaciones',
    falta: 'a dónde llegan las notificaciones judiciales',
    arreglo: enNegocio('vendedor.notificaciones', "'las-mismas', u otra dirección y otro correo"),
    pregunta: '¿Las notificaciones judiciales llegan a la misma dirección y al mismo correo, o a otros?',
    frena: null,
  });
  pedir(!noEsta(datosPersonales.responsable) && !noEsta(datosPersonales.correo), {
    clave: 'datosPersonales',
    falta: 'quién responde por los datos personales',
    arreglo: `${enNegocio('datosPersonales', 'la persona o el área, y su correo')} Mientras tanto responde el vendedor.`,
    pregunta: '¿Qué persona o área responde por los datos personales de los clientes, y en qué correo?',
    frena: null,
  });
  return lista;
}

function delNegocio({ negocio: n, expediente: e, servicios }: LoQueSeRevisa): Pendiente[] {
  const lista: Pendiente[] = [];
  const pedir = (esta: boolean, p: Pendiente) => void (esta || lista.push(p));
  pedir(n.pagos.formas.length > 0, {
    clave: 'pagos.formas',
    falta: 'cómo se paga',
    arreglo: enNegocio('pagos.formas', "'acordado' (por WhatsApp), 'contra-entrega' o los dos"),
    pregunta: '¿Cómo le pagan: lo acuerda por WhatsApp, contra entrega, o las dos?',
    frena: 'vendiendo',
  });
  pedir(
    servicios.some((s) => s.activo && s.tarifas.some((t) => t.activa)),
    {
      clave: 'envios',
      falta: 'una forma de envío',
      arreglo: 'Activa en `src/data/envios.ts` un servicio que tenga al menos una tarifa.',
      pregunta: '¿Cómo entrega los pedidos, a dónde, cuánto cobra y cuánto tarda?',
      frena: 'vendiendo',
    },
  );
  pedir(!!n.dominio && !n.dominio.endsWith('.workers.dev') && !n.dominio.endsWith('.example'), {
    clave: 'dominio',
    falta: 'el dominio propio',
    arreglo: enNegocio('dominio', 'con https:// y sin barra al final'),
    pregunta: '¿Qué dirección de internet va a tener la tienda? ¿Ya es suya?',
    frena: 'abierta',
  });
  pedir(n.pagos.medios.some((m) => !noEsta(m)), {
    clave: 'pagos.medios',
    falta: 'con qué medios se paga',
    arreglo: enNegocio('pagos.medios', "por ejemplo ['Nequi', 'transferencia']"),
    pregunta: '¿Con qué le pueden pagar: Nequi, Daviplata, transferencia, efectivo?',
    frena: null,
  });
  pedir(!Object.values(e.impuestos).includes('por-confirmar'), {
    clave: 'impuestos',
    falta: 'lo que diga el contador sobre los impuestos',
    arreglo: enNegocio('expediente.impuestos', "'si' o 'no' en cada uno"),
    pregunta: '¿Cobra IVA? ¿Factura? ¿Tiene más de 100.000 UVT en activos? Si no sabe, su contador sí.',
    frena: null,
  });
  pedir(!noEsta(e.revisionLegal.abogado) && !!e.revisionLegal.fecha, {
    clave: 'revisionLegal',
    falta: 'que un abogado lea los textos de la tienda',
    arreglo: enNegocio('expediente.revisionLegal', 'quién los leyó y qué día'),
    pregunta: '¿Qué abogado va a leer los términos, la política de datos y la de cambios?',
    frena: null,
  });
  pedir(e.fuentes.length > 0, {
    clave: 'fuentes',
    falta: 'de dónde salió cada dato delicado',
    arreglo: enNegocio('expediente.fuentes', 'el dato, su valor, el documento y la fecha'),
    pregunta: '¿De qué documento salen el nombre, el NIT y la dirección, y de qué fecha es?',
    frena: null,
  });
  return lista;
}

function delPermiso(p: ProductoParaRevisar, { negocio, expediente }: LoQueSeRevisa, hoy: string): Pendiente[] {
  const situacion = situacionDelPermiso(p, expediente.permisos, hoy);
  if (situacion === 'no-necesita') return [];
  const lista: Pendiente[] = [];
  const suyo = expediente.permisos.find((x) => x.id === p.permiso && x.cubre[p.id]);
  const mientras = 'Mientras tanto se puede pedir, pero no sale en Google ni en los catálogos.';
  if (!suyo || situacion === 'vencido') {
    lista.push({
      clave: `permiso.${p.id}`,
      falta: suyo ? `un permiso vigente para «${p.nombre}» (el que tiene venció el ${suyo.vence})` : `el permiso de «${p.nombre}»`,
      arreglo: `${enNegocio('expediente.permisos')} ${mientras}`,
      pregunta: `¿Qué permiso tiene «${p.nombre}»? ¿A nombre de quién está, qué tamaños cubre y hasta cuándo vale?`,
      frena: null,
    });
  }
  const cubre = suyo?.cubre[p.id];
  const porFuera = Array.isArray(cubre) ? p.etiquetas.filter((x) => !cubre.includes(x)) : [];
  if (porFuera.length && !p.ventaSinPermiso) {
    lista.push({
      clave: `permiso.${p.id}.tamanos`,
      falta: `decidir si «${p.nombre}» se vende en ${enLista(porFuera)}: su permiso no lo nombra`,
      arreglo: `Si se vende así, anota en \`src/content/productos/${p.id}.md\`, en \`ventaSinPermiso\`, quién lo decidió y qué día. Si no, quita ese tamaño.`,
      pregunta: `El permiso de «${p.nombre}» no nombra ${enLista(porFuera)}. ¿Lo vende así?`,
      frena: null,
    });
  }
  if (situacion !== 'vigente' && negocio.estado !== 'prueba' && !p.ventaSinPermiso) {
    lista.push({
      clave: `permiso.${p.id}.decision`,
      falta: `quién decidió vender «${p.nombre}» sin su permiso`,
      arreglo: `Anótalo en \`src/content/productos/${p.id}.md\`, en \`ventaSinPermiso\`: quién y qué día. Vender comida o licor sin permiso sanitario puede traer sanciones.`,
      pregunta: `¿Quién decide vender «${p.nombre}» mientras sale su permiso?`,
      frena: null,
    });
  }
  return lista;
}

/** Real, con foto real y con su permiso al día, si lo necesita. Es lo que hace falta para salir en Google. */
export const estaListo = (p: ProductoParaRevisar, permisos: Expediente['permisos'], hoy: string) =>
  !p.muestra && p.fotoReal && ['no-necesita', 'vigente'].includes(situacionDelPermiso(p, permisos, hoy));

function deLosProductos(f: LoQueSeRevisa, hoy: string): Pendiente[] {
  const { productos, expediente } = f;
  const lista: Pendiente[] = [];
  if (!productos.length || productos.some((p) => p.muestra)) {
    lista.push({
      clave: 'productos',
      falta: 'los productos reales',
      arreglo: 'Cambia los de muestra (`muestra: true`) de `src/content/productos/` por los de la tienda.',
      pregunta: '¿Qué vende? De cada producto: nombre, tamaños, precio, peso con empaque y qué es.',
      frena: 'vendiendo',
    });
  }
  const sinFoto = productos.filter((p) => !p.muestra && !p.fotoReal).map((p) => `«${p.nombre}»`);
  if (sinFoto.length) {
    lista.push({
      clave: 'fotos',
      falta: `la foto real de ${enLista(sinFoto)}`,
      arreglo: 'Ponla en `src/assets/` y agrégala a `fotos` en el archivo del producto. Mientras tanto no sale en Google.',
      pregunta: `¿Tiene fotos reales de ${enLista(sinFoto)}? ¿Quién las tomó?`,
      frena: null,
    });
  }
  if (!productos.some((p) => estaListo(p, expediente.permisos, hoy))) {
    lista.push({
      clave: 'productoListo',
      falta: 'al menos un producto listo para Google',
      arreglo: 'Un producto está listo si es real, tiene foto real y tiene su permiso, si lo necesita.',
      pregunta: '¿Cuál de sus productos ya tiene foto y permiso, si lo necesita?',
      frena: 'abierta',
    });
  }
  return [...lista, ...productos.filter((p) => !p.muestra).flatMap((p) => delPermiso(p, f, hoy))];
}

/** Todo lo que falta, primero lo que frena. `hoy` va como "2026-12-16". */
export function loQueFalta(f: LoQueSeRevisa, hoy: string): Pendiente[] {
  const peso = { vendiendo: 0, abierta: 1, avisa: 2 };
  return [...delVendedor(f.negocio), ...delNegocio(f), ...deLosProductos(f, hoy)]
    .map((p, i) => [p, i] as const)
    .sort(([a, i], [b, j]) => peso[a.frena ?? 'avisa'] - peso[b.frena ?? 'avisa'] || i - j)
    .map(([p]) => p);
}

/** Lo que no deja que la tienda esté en el estado que dice la ficha. */
export const loQueFrena = (falta: Pendiente[], estado: Negocio['estado']) =>
  falta.filter((p) => (estado === 'vendiendo' && p.frena === 'vendiendo') || (estado === 'abierta' && p.frena !== null));

/** «Falta el dominio propio», «Faltan los productos reales». */
export const loQueFaltaDicho = (falta: string) => `${/^(los|las|unos|unas) /.test(falta) ? 'Faltan' : 'Falta'} ${falta}`;
/** «Falta el NIT del vendedor. Escríbelo en `src/negocio.ts`, en `vendedor.nit`.» */
export const enUnaFrase = (p: Pick<Pendiente, 'falta' | 'arreglo'>) => `${loQueFaltaDicho(p.falta)}. ${p.arreglo}`;
