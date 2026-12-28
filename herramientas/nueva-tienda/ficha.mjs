// Escribe la ficha de la tienda nueva en su copia de la plantilla: src/negocio.ts, src/data/, los productos con sus fotos,
// la imagen para compartir, el ícono y los nombres de Cloudflare (R32). Lo que sale de la plantilla (los textos comunes,
// los créditos, «Nosotros») se toma de la ficha de muestra y solo se cambia lo de la tienda: así no se separan.
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

const ANCHO = 160;

/** Un texto en TypeScript, como lo deja Prettier: comillas simples, salvo que el texto tenga más simples que dobles. */
export function texto(s) {
  const simples = (s.match(/'/g) ?? []).length;
  const dobles = (s.match(/"/g) ?? []).length;
  const q = simples > dobles ? '"' : "'";
  return `${q}${s.replace(/\\/g, '\\\\').replaceAll(q, `\\${q}`).replace(/\n/g, '\\n')}${q}`;
}

const clave = (k) => (/^[A-Za-z_$][\w$]*$/.test(k) ? k : texto(k));
const pares = (v) => Object.entries(v).filter(([, x]) => x !== undefined);

function enLinea(v) {
  if (v === null) return 'null';
  if (typeof v === 'string') return texto(v);
  if (typeof v !== 'object') return String(v);
  if (Array.isArray(v)) return `[${v.map(enLinea).join(', ')}]`;
  const lista = pares(v).map(([k, x]) => `${clave(k)}: ${enLinea(x)}`);
  return lista.length ? `{ ${lista.join(', ')} }` : '{}';
}

/**
 * Un valor en TypeScript. En una línea si cabe en 160 columnas; si no, abierto. `columna`: dónde empieza en la línea.
 * `abierto`: abrir el objeto aunque quepa (lo que la gente edita a mano se lee mejor así, y Prettier lo respeta).
 */
export function ts(v, sangria = 0, columna = sangria, abierto = false) {
  const linea = enLinea(v);
  if (typeof v !== 'object' || v === null || (!abierto && columna + linea.length + 1 <= ANCHO)) return linea;
  const dentro = ' '.repeat(sangria + 2);
  const cierre = ' '.repeat(sangria);
  if (Array.isArray(v)) return v.length ? `[\n${v.map((x) => `${dentro}${ts(x, sangria + 2)},`).join('\n')}\n${cierre}]` : '[]';
  const lineas = pares(v).map(([k, x]) => `${dentro}${clave(k)}: ${ts(x, sangria + 2, sangria + 2 + clave(k).length + 2)},`);
  return lineas.length ? `{\n${lineas.join('\n')}\n${cierre}}` : '{}';
}

/** Un objeto abierto, con un comentario al final de algunas líneas: { capacidadKg: 'kilos por termo' }. */
function conNotas(v, notas, sangria) {
  const dentro = ' '.repeat(sangria + 2);
  const lineas = pares(v).map(([k, x]) => `${dentro}${clave(k)}: ${ts(x, sangria + 2)},${notas[k] ? ` // ${notas[k]}` : ''}`);
  return `{\n${lineas.join('\n')}\n${' '.repeat(sangria)}}`;
}

export function negocioTs({ negocio: n, expediente: e }, hoy) {
  const campo = (nombre, valor, abierto = false) => `  ${nombre}: ${ts(valor, 2, 2 + nombre.length + 2, abierto)},`;
  return `// La ficha de ${n.nombre}. La escribió el generador (npm run nueva-tienda) el ${hoy}, con lo que se sabía.
// Lo que falta está vacío o dice «por confirmar», y sale en «Qué falta»: al construir, en el panel y en documentos/cuestionario.md.
import type { Expediente, Negocio } from './modulos/ficha';

export const negocio: Negocio = {
  // Nombra el Worker, la base de datos, las fotos y lo que guarda el navegador. No se cambia después de publicar.
${campo('slug', n.slug)}
${campo('nombre', n.nombre)}
  // Lo que Google muestra bajo el título del inicio: 155 letras como mucho.
${campo('descripcion', n.descripcion)}
  // «marca» cierra el título de cada página: «Nombre del producto · ${n.buscadores.marca}».
${campo('buscadores', n.buscadores)}

  // prueba    = se ve todo, pero los pedidos no se envían y Google no la muestra.
  // vendiendo = recibe pedidos. Google todavía no.
  // abierta   = recibe pedidos y sale en Google.
  // Si a la tienda le falta algo para el estado que dice aquí, no se publica, y el mensaje dice qué.
${campo('estado', n.estado)}

  // Con https:// y sin barra al final. Vacío = la dirección gratis de Cloudflare.
${campo('dominio', n.dominio)}
  // El que recibe los pedidos: 57 y los 10 números del celular.
${campo('whatsapp', n.whatsapp)}
  /** La cuenta de Instagram, sin @. Vacío = no sale. */
${campo('instagram', n.instagram)}

  // La ley pide mostrar estos datos en todo momento (Ley 1480 de 2011, artículo 50). Van como en el RUT o la Cámara de Comercio.
  // tipo: 'persona', 'sociedad', 'sin-animo-de-lucro' o 'por-confirmar'.
${campo('vendedor', n.vendedor, true)}

  // Cómo se paga: 'acordado' (por WhatsApp), 'contra-entrega' o los dos. Y con qué.
${campo('pagos', n.pagos)}
  // Quién responde por los datos personales de los clientes.
${campo('datosPersonales', n.datosPersonales)}

  // De dónde sale cada pedido: el código DIVIPOLA del municipio, su nombre y dónde queda.
${campo('origen', n.origen)}

  // Cómo viaja lo congelado. null si no se vende nada congelado.
  frio: ${n.frio ? conNotas(n.frio, { capacidadKg: 'kilos por termo', taraKg: 'lo que pesa el termo vacío', horas: 'las rutas que tardan más no se ofrecen' }, 2) : 'null'},

  // Las reglas del inventario, si está encendido en \`modulos\`.
  inventario: ${conNotas(n.inventario, { lotes: 'pide lote y vencimiento en cada entrada', umbral: 'el panel avisa cuando quedan esta cantidad o menos', mostrarUltimas: 'true = la tienda dice «Últimas unidades»', venceProntoDias: 'el panel avisa los lotes que vencen en estos días' }, 2)},

  medicion: ${conNotas(n.medicion, { cloudflare: 'Cloudflare cuenta las visitas, sin cookies. Se ven en su panel', googleTagManager: 'GTM-XXXXXXX. Solo se usa con `modulos.anuncios` encendido' }, 2)},

  // Lo que está apagado no deja rastro: ni páginas, ni pestañas, ni permisos, ni frases en las políticas.
  modulos: ${conNotas(n.modulos, { medicion: 'las visitas, contadas por la propia tienda y sin cookies', fotosDesdeElPanel: 'necesita R2 en la cuenta de Cloudflare', promociones: 'solo si de verdad se van a escribir', nosotros: 'la página «Nosotros», con la fuente de cada frase', anuncios: 'Google y Meta, con su aviso de cookies' }, 2)},
};

/** Lo que respalda a la tienda y no se publica. No llega al navegador: ninguna isla lo puede importar. */
export const expediente: Expediente = {
  // Cada permiso (INVIMA, ICA…): qué productos y tamaños cubre ('todo' o ['500 g']), hasta cuándo (null si no vence) y su respaldo.
${campo('permisos', e.permisos)}
  // 'si', 'no' o 'por-confirmar'. Lo dice el contador.
${campo('impuestos', e.impuestos)}
  // Qué abogado leyó los textos de la tienda y qué día.
${campo('revisionLegal', e.revisionLegal)}
  // De cada dato delicado: de dónde salió y en qué fecha. Si dos fuentes no coinciden, van las dos.
${campo('fuentes', e.fuentes)}
};
`;
}

export function enviosTs({ negocio: n, zonas, servicios }) {
  return `// Cómo salen los pedidos de ${n.nombre}. Precio = base (cubre los primeros kilos) + cada kilo de más. Los días son hábiles.
// Un envío gratis es una tarifa en 0. Un servicio que no se usa por ahora queda con \`activo: false\`.
import type { Servicio, ZonaDeEnvio } from '../modulos/envios';

/** Las zonas son grupos de departamentos (los dos primeros números del DIVIPOLA). \`local\` es el municipio de donde sale. */
export const zonas = ${ts(zonas, 0, 'export const zonas = '.length, true)} satisfies Record<string, ZonaDeEnvio>;

export const servicios: Servicio[] = ${ts(servicios, 0, 'export const servicios: Servicio[] = '.length)};
`;
}

const NOTAS_DE_COLORES = {
  background: 'el fondo de la página',
  foreground: 'el texto',
  card: 'las tarjetas y los cuadros',
  primary: 'los botones, los enlaces y lo que se elige',
  secondary: 'los fondos suaves y el fondo de las fotos',
  muted: 'lo apagado: notas, campos sin elegir',
  accent: 'lo que llama la atención: avisos, «quedan pocas»',
  destructive: 'los errores',
  ring: 'el borde del foco del teclado',
};

export function marcaTs({ negocio: n, marca }) {
  return `// La marca de ${n.nombre}: sus colores, sus letras y el espacio a los lados. De aquí salen la página, el panel, la imagen
// para compartir y el ícono (npm run imagenes). Los nombres de los colores son los de shadcn/ui. Cada texto se tiene que
// leer sobre su fondo: la construcción revisa que el contraste sea de 4,5 a 1 o más.
import type { Marca } from '../modulos/ficha';

export const marca: Marca = {
  colores: ${conNotas(marca.colores, NOTAS_DE_COLORES, 2)},
  letras: ${ts(marca.letras, 2, 2 + 'letras: '.length, true)},
  margen: ${ts(marca.margen)},
};
`;
}

/** Cambia un pedazo de un archivo de la plantilla. Si no lo encuentra, la plantilla cambió y el generador tiene que saberlo. */
function cambiar(contenido, de, a, archivo) {
  if (!contenido.includes(de)) throw new Error(`El generador no encuentra en ${archivo} lo que tiene que cambiar: ${de.slice(0, 80)}…`);
  return contenido.replace(de, a);
}

/** Lo que reemplaza `export const <nombre>… = …;` hasta el final del archivo. */
function conValor(contenido, inicio, valor, archivo) {
  const i = contenido.indexOf(inicio);
  if (i < 0) throw new Error(`El generador no encuentra en ${archivo}: ${inicio}`);
  return `${contenido.slice(0, i)}${inicio}${valor};\n`;
}

export function textosTs(muestra, { productos, negocio: n }, etiqueta) {
  const [p] = productos;
  const x = p.datos.presentaciones[0];
  const como = x ? etiqueta(x.contenido, x.unidad, x.nombre) : '1 unidad';
  const csv = n.inventario.lotes ? `${p.datos.nombre}; ${como}; 10; L-2027-01; 30/06/2027` : `${p.datos.nombre}; ${como}; 10`;
  const archivo = 'pruebas/ficha/textos.ts';
  let t = cambiar(muestra, "import { negocio } from './negocio';", "import { negocio } from '../negocio';", archivo);
  t = cambiar(t, "fotoAlt: 'Canasto de fique sobre una mesa de madera',", `fotoAlt: ${texto(`${p.datos.nombre} sobre una mesa, con luz de día`)},`, archivo);
  t = cambiar(t, "fotoPie: 'El canasto grande, con asas.',", `fotoPie: ${texto(`${p.datos.nombre}, tal como llega.`)},`, archivo);
  return cambiar(t, "csv: 'Canasto tejido; 3 unidades; 120; L-2026-12; 30/06/2027',", `csv: ${texto(csv)},`, archivo);
}

export const creditosTs = (muestra, { creditos }) =>
  conValor(muestra, 'export const creditos: Credito[] = ', ts(creditos, 0, 'export const creditos: Credito[] = '.length), 'pruebas/ficha/creditos.ts');

export const nosotrosTs = (muestra, { nosotros }) => {
  const inicio = 'export const nosotros: { titulo: string; resumen: string; parrafos: Parrafo[] } = ';
  return conValor(muestra, inicio, ts(nosotros, 0, inicio.length, true), 'pruebas/ficha/nosotros.ts');
};

// --- Los productos

/** Las palabras sueltas van sin comillas, como en la muestra (seco, unidad, no-necesita): así las leen también las herramientas. */
const SIMPLE = /^[a-z][a-z0-9-]*$/;
const RESERVADAS = new Set(['true', 'false', 'null', 'yes', 'no', 'on', 'off', 'y', 'n']);
/** Un valor de YAML: una palabra suelta tal cual; los demás textos, entre comillas dobles (como en JSON, que YAML lee igual). */
const y = (v) => (typeof v !== 'string' ? String(v) : SIMPLE.test(v) && !RESERVADAS.has(v) ? v : JSON.stringify(v));
const enFlujo = (o) =>
  `{ ${pares(o)
    .map(([k, v]) => `${k}: ${y(v)}`)
    .join(', ')} }`;

function yaml(k, v) {
  if (Array.isArray(v)) return v.length ? [`${k}:`, ...v.map((x) => `  - ${typeof x === 'object' ? enFlujo(x) : y(x)}`)] : [`${k}: []`];
  if (v && typeof v === 'object') {
    const lista = pares(v);
    return lista.length ? [`${k}:`, ...lista.map(([c, x]) => `  ${JSON.stringify(c)}: ${y(x)}`)] : [`${k}: {}`];
  }
  return [`${k}: ${y(v)}`];
}

/** El archivo .md de un producto: lo que dice en su ficha, y su historia abajo. */
export function productoMd(p) {
  const encabezado = pares(p.datos).flatMap(([k, v]) => yaml(k, v));
  return `---\n${encabezado.join('\n')}\n---\n${p.texto.trim() ? `\n${p.texto.trim()}\n` : ''}`;
}

const xml = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

/** El recuadro de un producto sin foto: su nombre sobre el color suave de la marca. Es un dibujo: no sale en Google. */
export function svgRecuadro(nombre, colores) {
  const lineas = [];
  for (const palabra of nombre.split(/\s+/)) {
    const ultima = lineas.at(-1);
    if (ultima && `${ultima} ${palabra}`.length <= 16) lineas[lineas.length - 1] = `${ultima} ${palabra}`;
    else lineas.push(palabra);
  }
  const tam = 64;
  const primera = 400 - ((lineas.length - 1) * tam * 1.15) / 2;
  const textos = lineas.map(
    (l, i) =>
      `<text x="400" y="${Math.round(primera + i * tam * 1.15)}" text-anchor="middle" font-family="system-ui, 'Segoe UI', Arial, sans-serif" font-weight="700" font-size="${tam}" fill="${colores['secondary-foreground']}">${xml(l)}</text>`,
  );
  return `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="800" viewBox="0 0 800 800">
<rect width="800" height="800" fill="${colores.secondary}"/>
${textos.join('\n')}
<text x="400" y="${Math.round(primera + lineas.length * tam * 1.15 + 30)}" text-anchor="middle" font-family="system-ui, 'Segoe UI', Arial, sans-serif" font-size="32" fill="${colores['secondary-foreground']}">Foto por llegar</text>
</svg>
`;
}

// --- Cloudflare

/** Los nombres de Cloudflare salen de la ficha (R32): el Worker es el slug; la base, <slug>-datos; las fotos, <slug>-fotos. */
export function wranglerDe(plantilla, { slug, dominio, modulos }) {
  const archivo = 'wrangler.jsonc';
  let t = cambiar(plantilla, '"name": "tienda-de-muestra",', `"name": ${JSON.stringify(slug)},`, archivo);
  t = cambiar(t, '"database_name": "tienda-de-muestra-datos",', `"database_name": ${JSON.stringify(`${slug}-datos`)},`, archivo);
  t = cambiar(
    t,
    '// La tienda de muestra no se publica: este número no es de ninguna base.',
    '// Lo escribe el generador cuando crea la base en Cloudflare.',
    archivo,
  );
  const fotos = '  "r2_buckets": [{ "binding": "FOTOS", "bucket_name": "tienda-de-muestra-fotos" }],\n';
  const notaFotos = '  // Las fotos de producto que se suben desde el panel (src/modulos/catalogo/servidor/fotos). Plan gratis de R2: 10 GB.\n';
  t = modulos.fotosDesdeElPanel
    ? cambiar(t, fotos, fotos.replace('tienda-de-muestra-fotos', `${slug}-fotos`), archivo)
    : cambiar(t, notaFotos + fotos, '', archivo);
  if (dominio) {
    const host = dominio.replace(/^https:\/\//, '');
    t = cambiar(
      t,
      `  // Mientras no haya dominio, la tienda vive en la dirección gratis de Cloudflare (….workers.dev). Con dominio, va aquí:
  // "routes": [
  //   { "pattern": "tienda.com", "custom_domain": true },
  //   { "pattern": "www.tienda.com", "custom_domain": true },
  // ],
  "workers_dev": true,`,
      `  // La tienda vive en su dominio, con y sin www. La dirección gratis de Cloudflare (….workers.dev) queda apagada.
  "routes": [
    { "pattern": ${JSON.stringify(host)}, "custom_domain": true },
    { "pattern": ${JSON.stringify(`www.${host}`)}, "custom_domain": true },
  ],
  "workers_dev": false,`,
      archivo,
    );
  }
  return t;
}

/** El id de la base, cuando Cloudflare la crea. */
export const conLaBase = (config, id) =>
  cambiar(config, '"database_id": "00000000-0000-0000-0000-000000000000",', `"database_id": ${JSON.stringify(id)},`, 'wrangler.jsonc');

/** La cuenta de Cloudflare donde va la tienda: así `npm run publicar` va siempre a la misma, aunque entres con varias. */
export const conLaCuenta = (config, id) =>
  cambiar(
    config,
    '  "compatibility_date":',
    `  // La cuenta de Cloudflare de la tienda. La escribió el generador.\n  "account_id": ${JSON.stringify(id)},\n  "compatibility_date":`,
    'wrangler.jsonc',
  );

// --- Todo junto

/** El id de la base que ya está escrito, si Cloudflare ya la creó. */
const baseYaCreada = (config) => config.match(/"database_id": "([0-9a-f-]{36})"/)?.[1]?.replace(/^0{8}-0{4}-0{4}-0{4}-0{12}$/, '') || null;
/** La cuenta que ya está escrita, si ya escogiste en cuál va. */
const cuentaYaEscogida = (config) => config.match(/"account_id": "([^"]+)"/)?.[1] ?? null;

/**
 * Escribe la ficha en la app de la tienda nueva (`app` = <destino>/apps/<slug>). `hacerImagenes` es la herramienta de la
 * plantilla (herramientas/imagenes.mjs); `plantilla`, su carpeta. Devuelve los archivos que escribió, para mostrarlos.
 */
export async function escribirFicha(ficha, app, { hoy, etiqueta, hacerImagenes, plantilla }) {
  const escritos = [];
  const escribir = (ruta, contenido) => {
    mkdirSync(dirname(join(app, ruta)), { recursive: true });
    writeFileSync(join(app, ruta), contenido);
    escritos.push(ruta);
  };
  const leer = (ruta) => readFileSync(join(app, ruta), 'utf8');

  escribir('src/negocio.ts', negocioTs(ficha, hoy));
  escribir('src/data/envios.ts', enviosTs(ficha));
  escribir('src/data/marca.ts', marcaTs(ficha));
  escribir('src/data/textos.ts', textosTs(leer('pruebas/ficha/textos.ts'), ficha, etiqueta));
  escribir('src/data/creditos.ts', creditosTs(leer('pruebas/ficha/creditos.ts'), ficha));
  escribir('src/data/nosotros.ts', nosotrosTs(leer('pruebas/ficha/nosotros.ts'), ficha));
  // Las políticas de esta tienda todavía no tienen fecha: la primera construcción se la pone (npm run fechar).
  escribir('src/data/versiones.json', '{}\n');

  // Los productos de muestra y sus dibujos se van; llegan los de la tienda.
  rmSync(join(app, 'src/content/productos'), { recursive: true, force: true });
  rmSync(join(app, 'src/assets/muestra'), { recursive: true, force: true });
  for (const p of ficha.productos) {
    escribir(`src/content/productos/${p.id}.md`, productoMd(p));
    for (const a of p.archivos) {
      mkdirSync(dirname(join(app, a.destino)), { recursive: true });
      copyFileSync(a.origen, join(app, a.destino));
      escritos.push(a.destino);
    }
    if (p.dibujo) escribir(`src/assets/productos/${p.id}.svg`, svgRecuadro(p.datos.nombre, ficha.marca.colores));
  }

  // Desde la configuración de la plantilla, para poder escribirla otra vez si los datos cambian; sin perder ni la cuenta
  // ni la base, si ya están.
  const antes = existsSync(join(app, 'wrangler.jsonc')) ? leer('wrangler.jsonc') : '';
  const base = baseYaCreada(antes);
  const cuenta = cuentaYaEscogida(antes);
  let config = wranglerDe(readFileSync(join(plantilla, 'wrangler.jsonc'), 'utf8'), ficha.negocio);
  if (cuenta) config = conLaCuenta(config, cuenta);
  if (base) config = conLaBase(config, base);
  escribir('wrangler.jsonc', config);
  const paquete = JSON.parse(leer('package.json'));
  escribir('package.json', `${JSON.stringify({ ...paquete, name: ficha.negocio.slug }, null, 2)}\n`);

  await hacerImagenes({ nombre: ficha.negocio.nombre, colores: ficha.marca.colores }, join(app, 'public'));
  escritos.push('public/favicon.svg', 'public/compartir.png');
  return escritos;
}
