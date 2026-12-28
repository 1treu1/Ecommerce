// Los documentos que trae cada tienda (specs/003-plantilla/spec.md, secciones 6 y 8): el README para operarla, la guía
// para la IA (CLAUDE.md) y, en documentos/, el cuestionario, la matriz legal, el manual de datos, las imágenes, las fuentes
// de «Nosotros» y la guía de Google. Se arman con los modelos de ./modelos y la ficha. Lo que no se sabe dice «por
// confirmar»: nada se inventa.
//
// Un modelo es Markdown con tres cosas más:
//   {{nombre}}                un texto de la ficha (la lista está en `variables`)
//   {{#si x}} … {{/si}}       solo si x es sí ({{#no x}} … {{/no}}, solo si es no). Cada etiqueta va sola en su línea
//   {{tabla-productos}}       un bloque que arma este archivo, solo en su línea
// Una variable que no existe frena todo: así un modelo con un error no llega a ninguna tienda.
import { readFileSync } from 'node:fs';
import { nombresDe } from './cloudflare.mjs';
import { cuestionario } from './cuestionario.mjs';
import { listaDeMunicipios } from './datos.mjs';
import { herramienta } from './plantilla.mjs';

/** Cuándo se leyeron las normas de la matriz legal (la de camucamu, en su texto vigente). */
export const MATRIZ_LEIDA = '2026-12-12';

/** R36: con más de 6 meses, la matriz hay que revisarla. */
export function matrizVieja(hoy, leida = MATRIZ_LEIDA) {
  const limite = new Date(`${leida}T00:00:00Z`);
  limite.setUTCMonth(limite.getUTCMonth() + 6);
  return new Date(`${hoy}T00:00:00Z`) > limite;
}

/** Los documentos: de qué modelo salen y dónde quedan, desde la carpeta de la tienda. */
export const DOCUMENTOS = [
  ['README.md', 'README.md'],
  ['CLAUDE.md', 'CLAUDE.md'],
  ['matriz-legal.md', 'documentos/matriz-legal.md'],
  ['manual-datos.md', 'documentos/manual-datos.md'],
  ['imagenes.md', 'documentos/imagenes.md'],
  ['fuentes-nosotros.md', 'documentos/fuentes-nosotros.md'],
  ['guia-google.md', 'documentos/guia-google.md'],
];

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
/** "2026-12-17" → «17 de diciembre de 2026». */
export const fechaEnPalabras = (iso) => {
  const [a, m, d] = iso.split('-').map(Number);
  return `${d} de ${MESES[m - 1]} de ${a}`;
};
const PENDIENTE = '**por confirmar**';
const oPendiente = (x) => String(x ?? '').trim() || PENDIENTE;
const enLista = (xs) => new Intl.ListFormat('es').format(xs);
const pesos = (n) => `$${new Intl.NumberFormat('es-CO').format(n)}`;
/** Una celda de tabla: sin saltos de línea ni barras que la rompan. */
const celda = (x) =>
  String(x ?? '')
    .replace(/\s*\n\s*/g, ' ')
    .replaceAll('|', '\\|');
const tabla = (titulos, filas) =>
  [`| ${titulos.join(' | ')} |`, `|${titulos.map(() => '---').join('|')}|`, ...filas.map((f) => `| ${f.map(celda).join(' | ')} |`)].join('\n');
const lista = (xs, siNoHay) => (xs.length ? xs.map((x) => `- ${x}`).join('\n') : siNoHay);

const TIPO_DE_VENDEDOR = { persona: 'persona natural', sociedad: 'sociedad', 'sin-animo-de-lucro': 'entidad sin ánimo de lucro', 'por-confirmar': PENDIENTE };
const CONSERVACION = { congelado: 'congelado', seco: 'al ambiente', alcohol: 'bebida con alcohol' };
const FORMAS = { 'contra-entrega': 'contra entrega', acordado: 'acordado con el cliente por WhatsApp' };
const SIN_RETRACTO = { perecedero: 'es perecedero', 'a-la-medida': 'se hace a la medida', 'uso-personal': 'es de uso personal' };
/** Como la tienda (src/modulos/catalogo/tienda.ts, retractoDe): lo congelado es perecedero. */
const retractoDe = (p) => p.datos.retracto ?? (p.datos.conservacion === 'congelado' ? 'perecedero' : true);

/** El permiso de un producto, en palabras. */
function permisoDe(p, permisos) {
  const d = p.datos;
  if (d.permiso === 'no-necesita') return 'No necesita';
  const x = permisos.find((y) => y.id === d.permiso);
  const dicho = x ? `${x.entidad} ${x.numero}` : PENDIENTE;
  return d.ventaSinPermiso ? `${dicho}. Se vende sin él por decisión de ${d.ventaSinPermiso.decidio} (${d.ventaSinPermiso.fecha}); no sale en Google` : dicho;
}

/**
 * Los textos, las condiciones y los bloques con que se llenan los modelos. `app` es la carpeta de la tienda: los plazos
 * se leen de su src/modulos/legal/plazos.ts, el mismo archivo que usan las políticas, el panel y la limpieza.
 */
export async function variables({ ficha, falta, hoy, m, app }) {
  const { negocio: n, expediente, productos } = ficha;
  const v = n.vendedor;
  const { importar } = await herramienta('leer-ficha.mjs');
  const { TIPOS, CONSERVAR } = await importar("export { TIPOS, CONSERVAR } from './src/modulos/legal/plazos';", app);
  const nombres = nombresDe(n);
  const departamento = listaDeMunicipios(m.datosMunicipios).find((x) => x.codigo === n.origen.codigo)?.departamento;
  const congelado = productos.some((p) => p.datos.conservacion === 'congelado');
  const alcohol = productos.some((p) => p.datos.conservacion === 'alcohol' || p.datos.soloMayores);
  const alimentos = congelado || expediente.permisos.some((x) => /invima/i.test(x.entidad));

  const textos = {
    nombre: n.nombre,
    slug: n.slug,
    descripcion: n.descripcion,
    municipio: n.origen.nombre,
    departamento: oPendiente(departamento),
    'direccion-web': n.dominio || 'la dirección gratis de Cloudflare (termina en .workers.dev)',
    whatsapp: n.whatsapp ? `+57 ${n.whatsapp.slice(2, 5)} ${n.whatsapp.slice(5, 8)} ${n.whatsapp.slice(8)}` : PENDIENTE,
    instagram: n.instagram ? `@${n.instagram}` : 'no tiene',
    'vendedor-nombre': oPendiente(v.nombre),
    'vendedor-tipo': TIPO_DE_VENDEDOR[v.tipo],
    'vendedor-documento': v.nit ? `${v.tipo === 'persona' && !v.nit.includes('-') ? 'cédula' : 'NIT'} ${v.nit}` : PENDIENTE,
    'vendedor-direccion': oPendiente(v.direccion),
    'vendedor-ciudad': oPendiente(v.ciudad),
    'vendedor-correo': oPendiente(v.correo),
    'responsable-datos': oPendiente(n.datosPersonales.responsable),
    'correo-datos': oPendiente(n.datosPersonales.correo),
    'formas-de-pago': n.pagos.formas.length ? enLista(n.pagos.formas.map((f) => FORMAS[f])) : PENDIENTE,
    'medios-de-pago': n.pagos.medios.length ? enLista(n.pagos.medios) : PENDIENTE,
    productos: enLista(productos.map((p) => p.datos.nombre)),
    hoy: fechaEnPalabras(hoy),
    'matriz-fecha': fechaEnPalabras(MATRIZ_LEIDA),
    worker: nombres.worker,
    base: nombres.base,
    fotos: nombres.fotos ?? 'ninguno (las fotos desde el panel están apagadas)',
    'dias-consulta': String(TIPOS['datos-consulta'].dias),
    'dias-reclamo': String(TIPOS['datos-correccion'].dias),
    'dias-pqr': String(TIPOS.queja.dias),
    'anos-venta': String(CONSERVAR.ventaAnos),
    'anos-cancelado': String(CONSERVAR.canceladoAnos),
    'anos-solicitud': String(CONSERVAR.solicitudAnos),
    'anos-actividad': String(CONSERVAR.actividadAnos),
    'anos-retiro': String(CONSERVAR.retiroAnos),
    'dias-sin-confirmar': String(CONSERVAR.pedidoSinConfirmarDias),
    'dias-prueba': String(CONSERVAR.pruebaDias),
    'dias-copias': String(CONSERVAR.copiasDias),
  };

  const condiciones = {
    'hay-dominio': !!n.dominio,
    'hay-whatsapp': !!n.whatsapp,
    'hay-instagram': !!n.instagram,
    'vendedor-listo': v.tipo !== 'por-confirmar' && !!v.nombre && !!v.nit,
    persona: v.tipo === 'persona',
    sociedad: v.tipo === 'sociedad',
    'sin-animo-de-lucro': v.tipo === 'sin-animo-de-lucro',
    alcohol,
    congelado,
    alimentos,
    'rubro-conocido': alimentos || alcohol,
    inventario: n.modulos.inventario,
    medicion: n.modulos.medicion,
    'fotos-desde-el-panel': n.modulos.fotosDesdeElPanel,
    promociones: n.modulos.promociones,
    nosotros: n.modulos.nosotros,
    anuncios: n.modulos.anuncios,
    'contra-entrega': n.pagos.formas.includes('contra-entrega'),
    'pago-acordado': n.pagos.formas.includes('acordado'),
    'con-permisos': expediente.permisos.length > 0,
    'sin-retracto': productos.some((p) => retractoDe(p) !== true),
  };

  const fotos = productos.flatMap((p) => [
    ...p.archivos.map((a, i) => [p.datos.nombre, a.destino, p.datos.fotos[i]?.alt || PENDIENTE, a.de || PENDIENTE, a.licencia || PENDIENTE]),
    ...(p.dibujo
      ? [
          [
            p.datos.nombre,
            `src/assets/productos/${p.id}.svg`,
            'Un recuadro con su nombre, mientras llega la foto',
            'Lo dibujó el generador',
            'No es de nadie más: se puede usar',
          ],
        ]
      : []),
  ]);
  const bloques = {
    'tabla-productos': tabla(
      ['Producto', 'Presentaciones y precios', 'Cómo se guarda', 'Retracto', 'Permiso'],
      productos.map((p) => [
        p.datos.nombre,
        p.datos.presentaciones.map((x, i) => `${p.paraRevisar.etiquetas[i]}: ${pesos(x.precio)}`).join('; '),
        CONSERVACION[p.datos.conservacion],
        retractoDe(p) === true ? 'Sí, 5 días hábiles' : `No: ${SIN_RETRACTO[retractoDe(p)]}`,
        permisoDe(p, expediente.permisos),
      ]),
    ),
    'tabla-permisos': expediente.permisos.length
      ? tabla(
          ['Entidad', 'Número', 'Titular', 'Vence', 'Qué cubre'],
          expediente.permisos.map((x) => [
            x.entidad,
            x.numero,
            oPendiente(x.titular),
            x.vence ? fechaEnPalabras(x.vence) : 'No vence',
            Object.entries(x.cubre)
              .map(([id, c]) => `${productos.find((p) => p.id === id)?.datos.nombre ?? id}${c === 'todo' ? '' : ` (${c.join(', ')})`}`)
              .join('; '),
          ]),
        )
      : 'Todavía no hay permisos registrados en la ficha (`expediente.permisos`).',
    'tabla-fotos': tabla(
      ['Producto', 'Archivo', 'Qué muestra', 'De quién es', 'Licencia'],
      [
        ...fotos,
        [
          'Toda la tienda',
          'public/compartir.png y public/favicon.svg',
          'El nombre de la tienda con sus colores',
          'Lo hizo el generador',
          'No es de nadie más: se puede usar',
        ],
      ],
    ),
    'parrafos-nosotros': ficha.nosotros.parrafos.length
      ? ficha.nosotros.parrafos.map((x, i) => `${i + 1}. «${x.texto}»\n   - Fuente: ${x.fuente}`).join('\n')
      : 'La página «Nosotros» está apagada: todavía no hay párrafos con su fuente.',
    'tabla-fuentes': expediente.fuentes.length
      ? tabla(
          ['Dato', 'Valor', 'De dónde salió', 'Fecha'],
          expediente.fuentes.map((x) => [x.dato, x.valor, x.origen, fechaEnPalabras(x.fecha)]),
        )
      : 'Todavía no hay fuentes anotadas en la ficha (`expediente.fuentes`).',
    'falta-vender': lista(m.loQueFrena(falta, 'vendiendo').map(m.enUnaFrase), 'Nada: ya tiene lo que necesita para recibir pedidos.'),
    'falta-google': lista(m.loQueFrena(falta, 'abierta').map(m.enUnaFrase), 'Nada: ya tiene lo que necesita para salir en Google.'),
  };
  return { textos, condiciones, bloques };
}

/** Llena un modelo. `nombre` es para decir dónde está el error, si hay uno. */
export function llenar(modelo, { textos, condiciones, bloques }, nombre = 'el modelo') {
  const salida = [];
  const abiertos = [];
  const lineas = modelo.replaceAll('\r\n', '\n').split('\n');
  for (const [i, linea] of lineas.entries()) {
    const donde = `${nombre}, línea ${i + 1}`;
    const abre = linea.match(/^\s*\{\{#(si|no) ([\w-]+)\}\}\s*$/);
    const cierra = linea.match(/^\s*\{\{\/(si|no)\}\}\s*$/);
    if (abre) {
      const [, tipo, clave] = abre;
      if (!(clave in condiciones)) throw new Error(`${donde}: no hay una condición «${clave}».`);
      abiertos.push({ tipo, ver: tipo === 'si' ? !!condiciones[clave] : !condiciones[clave], linea: i + 1 });
    } else if (cierra) {
      const abierto = abiertos.pop();
      if (abierto?.tipo !== cierra[1]) throw new Error(`${donde}: {{/${cierra[1]}}} no cierra ningún {{#${cierra[1]}}}.`);
    } else if (abiertos.every((a) => a.ver)) {
      const solo = linea.match(/^\s*\{\{([\w-]+)\}\}\s*$/);
      if (solo && solo[1] in bloques) salida.push(bloques[solo[1]]);
      else
        salida.push(
          // Un valor que ya termina en punto («D. C.») no lleva otro si el modelo pone uno después.
          linea.replace(/\{\{([^}]*)\}\}(\.?)/g, (_, clave, punto) => {
            if (!(clave in textos)) throw new Error(`${donde}: no conozco {{${clave}}}${clave in bloques ? ' (es un bloque: va solo en su línea)' : ''}.`);
            const valor = String(textos[clave]);
            return valor + (punto && valor.endsWith('.') ? '' : punto);
          }),
        );
    }
  }
  if (abiertos.length) throw new Error(`${nombre}: el bloque de la línea ${abiertos.at(-1).linea} no se cierra.`);
  // Donde se quitó un bloque no quedan renglones vacíos de más.
  return `${salida
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()}\n`;
}

/** Todos los documentos de la tienda: [{ ruta, contenido }], con la ruta desde su carpeta. */
export async function documentos({ ficha, falta, hoy, m, app }) {
  const v = await variables({ ficha, falta, hoy, m, app });
  return [
    ...DOCUMENTOS.map(([modelo, ruta]) => ({
      ruta,
      contenido: llenar(readFileSync(new URL(`./modelos/${modelo}`, import.meta.url), 'utf8'), v, `modelos/${modelo}`),
    })),
    { ruta: 'documentos/cuestionario.md', contenido: cuestionario({ ficha, falta, hoy }) },
  ];
}
