// El archivo de datos de una tienda nueva (por ejemplo, tienda.json): lo que se sabe de ella, escrito lo más corto posible.
// De aquí sale la ficha: src/negocio.ts, src/data/ y src/content/productos. Lo que no se sabe se deja vacío o no se
// escribe: queda «por confirmar» y sale en «Qué falta». Nada se inventa (R16).
//
// La forma del archivo está en LEEME.md, en esta carpeta. Las fotos se nombran con su ruta desde el archivo de datos.
import { existsSync, readFileSync } from 'node:fs';
import { dirname, extname, isAbsolute, resolve } from 'node:path';

/** Cómo nacen los interruptores (spec, sección 4). */
export const MODULOS_AL_NACER = { inventario: false, medicion: true, fotosDesdeElPanel: true, promociones: false, nosotros: false, anuncios: false };
export const INVENTARIO_AL_NACER = { lotes: false, umbral: 5, mostrarUltimas: false, venceProntoDias: 30 };
const SIN_SABER = 'por-confirmar';
const FOTOS = ['.jpg', '.jpeg', '.png', '.webp', '.avif'];
const DIBUJOS = ['.svg'];

/** Las categorías que suelen necesitar permiso para venderse (R7). El generador las nombra; no decide. */
export const SUELEN_NECESITAR_PERMISO =
  'Suelen necesitarlo la comida, las bebidas, los cosméticos, los productos de aseo y los medicamentos (INVIMA), y algunos del campo (ICA).';

/** Sin tildes, en minúsculas y con espacios sencillos: para comparar nombres. */
export const plano = (t) =>
  String(t ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

/** «Orden en Casa» → «orden-en-casa». Empieza por una letra y tiene 40 letras como mucho. */
export const slugDe = (texto) =>
  plano(texto)
    .replace(/^[^a-z]+/, '')
    .replace(/ /g, '-')
    .slice(0, 40)
    .replace(/-+$/, '');

/** Los municipios de Colombia (DIVIPOLA): { codigo, nombre, departamento, lon, lat }. */
export const listaDeMunicipios = ({ municipios, departamentos }) =>
  municipios.map(([codigo, nombre, d, lon, lat]) => ({ codigo, nombre, departamento: departamentos[d], lon, lat }));

/** Por su código DIVIPOLA o por su nombre: «Bogotá», «Cali», «La Unión, Nariño». Devuelve todos los que coinciden. */
export function buscarMunicipio(texto, lista) {
  const t = String(texto ?? '').trim();
  if (/^\d{5}$/.test(t)) return lista.filter((m) => m.codigo === t);
  const [nombre, departamento] = t.split(',').map(plano);
  if (!nombre) return [];
  const palabras = (x) => ` ${plano(x)} `;
  const delDepartamento = (m) => !departamento || plano(m.departamento).includes(departamento);
  const iguales = lista.filter((m) => plano(m.nombre) === nombre && delDepartamento(m));
  if (iguales.length) return iguales;
  // «Cali» es «Santiago de Cali», pero no «Calima»: se buscan palabras enteras.
  return lista.filter((m) => palabras(m.nombre).includes(` ${nombre} `) && delDepartamento(m));
}

const enLista = (xs) => new Intl.ListFormat('es').format(xs);

/** «300 123 4567» o «+57 300 1234567» → «573001234567». Si no se entiende, se deja como vino y el esquema lo dice. */
export function whatsappDe(texto) {
  const numeros = String(texto ?? '').replace(/\D/g, '');
  if (!numeros) return '';
  if (/^3\d{9}$/.test(numeros)) return `57${numeros}`;
  return /^57\d{10}$/.test(numeros) ? numeros : String(texto).trim();
}

/** Las zonas y los servicios de envío. Acepta la forma corta (recoger, domicilio, nacional) o la completa de envios.ts. */
export function enviosDe(envios, origen) {
  const zonas = { local: { nombre: origen.nombre, departamentos: [] }, resto: { nombre: 'El resto del país', departamentos: 'los demás' } };
  if (!envios) return { zonas, servicios: [] };
  if (envios.zonas || envios.servicios) return { zonas: envios.zonas ?? {}, servicios: envios.servicios ?? [] };
  const tarifa = (zona, { precio = 0, kilos = 1, kiloExtra = 0, dias = [0, 0] }) => ({
    zona,
    base: precio,
    kilosIncluidos: kilos,
    kiloExtra,
    diasMin: dias[0],
    diasMax: dias[1] ?? dias[0],
    activa: true,
  });
  const servicios = [];
  if (envios.recoger) {
    const r = envios.recoger === true ? {} : envios.recoger;
    servicios.push({
      id: 'recoger',
      empresa: `Recoger en ${origen.nombre}`,
      medio: 'recoger',
      cobertura: 'origen',
      detalle: r.detalle ?? 'Acordamos la hora por WhatsApp',
      estimada: false,
      activo: true,
      orden: 1,
      tarifas: [tarifa('local', { precio: 0 })],
    });
  }
  if (envios.domicilio) {
    const d = envios.domicilio;
    servicios.push({
      id: 'domicilio',
      empresa: d.empresa ?? 'Domicilio',
      medio: 'carretera',
      cobertura: 'puerta',
      detalle: d.detalle ?? `Dentro de ${origen.nombre}`,
      estimada: false,
      activo: true,
      orden: 2,
      tarifas: [tarifa('local', { dias: [1, 1], ...d })],
    });
  }
  if (envios.nacional) {
    const n = envios.nacional;
    servicios.push({
      id: 'transportadora',
      empresa: n.empresa ?? 'Transportadora',
      medio: 'carretera',
      cobertura: 'puerta',
      detalle: n.detalle ?? 'Por carretera, a todo el país',
      // La transportadora cobra según la guía: el precio es aproximado, salvo que sea gratis.
      estimada: n.estimada ?? (n.precio ?? 0) + (n.kiloExtra ?? 0) > 0,
      activo: true,
      orden: 3,
      tarifas: [tarifa('resto', n)],
    });
  }
  return { zonas, servicios };
}

/** Las presentaciones, como se leen en la tienda: «500 g», «6 unidades», «Talla M». */
const etiquetasDe = (p, etiqueta) => (p.presentaciones ?? []).map((x) => etiqueta(x.contenido, x.unidad, x.nombre));

/** Un producto del archivo de datos → lo que va en su .md, las fotos que hay que copiar y lo que revisa la ficha. */
function productoDe(p, i, { carpeta, etiqueta, errores, avisos }) {
  const id = p.id ?? slugDe(p.nombre ?? '');
  const nombre = p.nombre ?? `el producto ${i + 1}`;
  if (!id) errores.push(`Al producto ${i + 1} le falta el nombre (\`productos[${i}].nombre\`).`);
  let permiso = p.permiso;
  if (!permiso) {
    permiso = SIN_SABER;
    avisos.push(`No se dijo si «${nombre}» necesita un permiso para venderse: quedó «por confirmar». ${SUELEN_NECESITAR_PERMISO}`);
  }
  const archivos = [];
  const fotos = [];
  for (const [j, f] of (p.fotos ?? []).entries()) {
    const ruta = isAbsolute(f.archivo ?? '') ? f.archivo : resolve(carpeta, f.archivo ?? '');
    const ext = extname(ruta).toLowerCase();
    if (!f.archivo || !existsSync(ruta)) {
      errores.push(`No encuentro la foto ${j + 1} de «${nombre}»: ${f.archivo ?? '(sin archivo)'} (\`productos[${i}].fotos[${j}].archivo\`).`);
      continue;
    }
    if (![...FOTOS, ...DIBUJOS].includes(ext)) {
      errores.push(`La foto ${f.archivo} de «${nombre}» no es una imagen que la página sepa mostrar: usa ${enLista([...FOTOS, ...DIBUJOS])}.`);
      continue;
    }
    const destino = `src/assets/productos/${id}/${j + 1}${ext === '.jpeg' ? '.jpg' : ext}`;
    // De quién es y con qué licencia: no va en la página, va en documentos/imagenes.md.
    archivos.push({ origen: ruta, destino, de: f.de ?? '', licencia: f.licencia ?? '' });
    fotos.push({ src: `../../${destino.slice('src/'.length)}`, alt: f.alt ?? '', ...(f.pie ? { pie: f.pie } : {}) });
  }
  // Sin fotos, un recuadro con su nombre (src/assets/productos/<id>.svg). Es un dibujo: no sale en Google ni en Meta.
  const dibujo = !fotos.length;
  if (dibujo) fotos.push({ src: `../../assets/productos/${id}.svg`, alt: `Recuadro con el nombre «${nombre}»: su foto todavía no ha llegado` });
  const conservacion = p.conservacion ?? 'seco';
  if (!p.conservacion) avisos.push(`No se dijo cómo se guarda «${nombre}»: quedó como «seco». Si es congelado o lleva alcohol, cámbialo.`);
  const datos = {
    nombre: p.nombre ?? '',
    resumen: p.resumen ?? '',
    ...(p.descripcion ? { descripcion: p.descripcion } : {}),
    ...(p.seccion ? { seccion: p.seccion } : {}),
    orden: p.orden ?? i + 1,
    ...(p.fondo ? { fondo: p.fondo } : {}),
    presentaciones: p.presentaciones ?? [],
    conservacion,
    permiso,
    ...(p.ventaSinPermiso ? { ventaSinPermiso: p.ventaSinPermiso } : {}),
    ...(p.soloMayores !== undefined ? { soloMayores: p.soloMayores } : {}),
    ...(p.retracto !== undefined ? { retracto: p.retracto } : {}),
    ...(p.marca ? { marca: p.marca } : {}),
    ...(p.codigoDeBarras ? { codigoDeBarras: p.codigoDeBarras } : {}),
    fotos,
    ficha: p.ficha ?? {},
    ...(p.disponible === false ? { disponible: false } : {}),
    ...(p.muestra ? { muestra: true } : {}),
  };
  return {
    id,
    datos,
    texto: p.texto ?? '',
    archivos,
    dibujo,
    paraRevisar: {
      id,
      nombre: datos.nombre,
      permiso,
      muestra: !!p.muestra,
      fotoReal: archivos.some((a) => FOTOS.includes(extname(a.origen).toLowerCase())),
      conservacion,
      soloMayores: p.soloMayores ?? conservacion === 'alcohol',
      etiquetas: etiquetasDe(p, etiqueta),
      ventaSinPermiso: !!p.ventaSinPermiso,
    },
  };
}

/**
 * Del archivo de datos a la ficha. `m` es el módulo de la ficha de la plantilla (plantilla.mjs → moduloFicha).
 * Devuelve la ficha, los errores que impiden armarla y los avisos del generador (lo que quedó por confirmar).
 */
export function aFicha(d, m, carpeta = process.cwd()) {
  const errores = [];
  const avisos = [];
  const municipios = listaDeMunicipios(m.datosMunicipios);

  const delOrigen = typeof d.origen === 'object' && d.origen ? (d.origen.codigo ?? d.origen.nombre) : d.origen;
  const encontrados = buscarMunicipio(delOrigen, municipios);
  let origen = { codigo: '00000', nombre: String(delOrigen ?? ''), lon: 0, lat: 0 };
  if (!delOrigen) errores.push('Falta de qué municipio salen los pedidos (`origen`): su nombre o su código DIVIPOLA.');
  else if (!encontrados.length) errores.push(`No encuentro el municipio «${delOrigen}» (\`origen\`). Escribe su código DIVIPOLA, de 5 números.`);
  else if (encontrados.length > 1)
    errores.push(
      `«${delOrigen}» puede ser ${enLista(encontrados.slice(0, 6).map((x) => `${x.nombre} (${x.departamento}, ${x.codigo})`))}. Escribe el código, o el nombre con su departamento: «${encontrados[0].nombre}, ${encontrados[0].departamento}» (\`origen\`).`,
    );
  else {
    const [x] = encontrados;
    // El nombre que se muestra: el que escribió la tienda, si es uno de los de ese municipio («Bogotá» por «Bogotá, D.C.»).
    const propio = typeof d.origen === 'object' && d.origen?.nombre ? d.origen.nombre : null;
    origen = { codigo: x.codigo, nombre: propio ?? x.nombre, lon: x.lon, lat: x.lat };
  }

  const modulos = { ...MODULOS_AL_NACER, ...d.modulos };
  if (modulos.nosotros && !d.nosotros?.parrafos?.length) {
    modulos.nosotros = false;
    avisos.push('La página «Nosotros» quedó apagada: no hay párrafos con su fuente (`nosotros.parrafos`).');
  }
  const medicion = { cloudflare: true, googleTagManager: '', ...d.medicion };
  if (modulos.anuncios && !medicion.googleTagManager) avisos.push('Los anuncios están encendidos, pero sin el ID de Google Tag Manager no cargan nada.');
  if (d.estado && d.estado !== 'prueba')
    avisos.push(`La tienda nace en «prueba», no en «${d.estado}». Cámbiala en \`src/negocio.ts\` cuando tenga lo que le falta.`);

  const v = d.vendedor ?? {};
  const negocio = {
    slug: d.slug ?? slugDe(d.nombre ?? ''),
    nombre: d.nombre ?? '',
    descripcion: d.descripcion ?? '',
    buscadores: { marca: d.buscadores?.marca ?? d.nombre ?? '', tituloInicio: d.buscadores?.tituloInicio ?? d.nombre ?? '' },
    estado: 'prueba',
    dominio: d.dominio ?? '',
    whatsapp: whatsappDe(d.whatsapp),
    instagram: String(d.instagram ?? '').replace(/^@/, ''),
    vendedor: {
      tipo: v.tipo ?? SIN_SABER,
      nombre: v.nombre ?? '',
      nit: v.nit ?? '',
      direccion: v.direccion ?? '',
      ciudad: v.ciudad ?? '',
      correo: v.correo ?? '',
      ...(v.notificaciones ? { notificaciones: v.notificaciones } : {}),
    },
    pagos: { formas: d.pagos?.formas ?? [], medios: d.pagos?.medios ?? [] },
    datosPersonales: { responsable: d.datosPersonales?.responsable ?? '', correo: d.datosPersonales?.correo ?? '' },
    origen,
    frio: d.frio ?? null,
    inventario: { ...INVENTARIO_AL_NACER, ...d.inventario },
    medicion,
    modulos,
  };
  if (negocio.slug === m.muestra.slug) errores.push(`«${m.muestra.slug}» es el slug de la tienda de muestra: escoge uno para esta tienda (\`slug\`).`);
  if (!d.buscadores?.tituloInicio && d.nombre)
    avisos.push('El título del inicio quedó igual al nombre. Mejor uno con lo que la gente busca: «Nombre: qué vende en dónde» (`buscadores.tituloInicio`).');

  const expediente = {
    permisos: d.permisos ?? [],
    impuestos: { iva: SIN_SABER, factura: SIN_SABER, activosDeMasDe100000Uvt: SIN_SABER, ...d.impuestos },
    revisionLegal: { abogado: '', fecha: '', ...d.revisionLegal },
    fuentes: d.fuentes ?? [],
  };

  const { zonas, servicios } = enviosDe(d.envios, origen);
  if (!d.envios) errores.push('Falta cómo se entregan los pedidos (`envios`): recoger, domicilio o una transportadora, con lo que cobran y lo que tardan.');
  else if (!servicios.some((s) => s.tarifas.some((t) => t.zona !== 'local')))
    errores.push(
      `Con estos envíos nada sale de ${origen.nombre}. La tienda se prueba con un pedido a otra ciudad: agrega una transportadora (\`envios.nacional\`).`,
    );

  const contexto = { carpeta, etiqueta: m.etiqueta, errores, avisos };
  const productos = (d.productos ?? []).map((p, i) => productoDe(p, i, contexto));
  if (!productos.length) errores.push('Falta al menos un producto (`productos`): nombre, resumen, tamaños con su precio y su peso.');
  for (const id of new Set(productos.map((p) => p.id).filter((x, i, xs) => x && xs.indexOf(x) !== i)))
    errores.push(`Hay dos productos con el mismo nombre de archivo, «${id}». Dale a uno otro \`id\`.`);

  const ficha = {
    negocio,
    expediente,
    zonas,
    servicios,
    marca: d.marca ?? structuredClone(m.marcaNeutra),
    productos,
    nosotros: d.nosotros ?? { titulo: 'Quiénes somos', resumen: '', parrafos: [] },
    creditos: d.creditos ?? [],
  };
  return { ficha, errores, avisos };
}

/** Lee el archivo de datos. Las fotos se buscan desde su carpeta. */
export function leerArchivoDeDatos(ruta) {
  const texto = readFileSync(ruta, 'utf8').replace(/^﻿/, '');
  try {
    return { datos: JSON.parse(texto), carpeta: dirname(resolve(ruta)) };
  } catch (e) {
    throw new Error(`El archivo ${ruta} no es un JSON válido: ${e.message}`);
  }
}

/** Los errores de un producto contra el esquema de la plantilla, dichos con el nombre del producto. */
function delEsquemaDeProductos(productos, m) {
  const esquema = m.esquemaProducto(m.z.string());
  return productos.flatMap((p) => {
    const r = esquema.safeParse(p.datos);
    return r.success ? [] : r.error.issues.map((x) => `${x.message} (\`${[p.id, ...x.path].join('.')}\`, en \`src/content/productos/${p.id}.md\`)`);
  });
}

/**
 * La revisión completa, con el mismo esquema que la construcción (R12): lo que impide armar la tienda (`errores`), todo lo
 * que falta (`falta`, con la pregunta para el dueño) y lo del generador (`avisos`). `hoy` va como "2026-12-17".
 */
export function revisarDatos(d, m, carpeta, hoy) {
  const { ficha, errores, avisos } = aFicha(d, m, carpeta);
  const deLosProductos = delEsquemaDeProductos(ficha.productos, m);
  const r = m.revisar({ ...ficha, productos: ficha.productos.map((p) => p.paraRevisar) }, hoy);
  return { ficha, errores: [...errores, ...deLosProductos, ...r.errores], falta: r.falta, avisos };
}
