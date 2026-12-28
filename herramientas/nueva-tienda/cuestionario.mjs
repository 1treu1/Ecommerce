// El cuestionario para el dueño de la tienda (R14): lo que falta en la ficha, con su pregunta en palabras de todos los días,
// y las 9 cosas que se le piden a toda tienda desde el primer día. Sale de la misma lista «Qué falta» que frena la
// publicación y que muestra el panel (R29): si la ficha se completa, el cuestionario se acorta solo.

const GRUPOS = [
  ['vendiendo', 'Para empezar a recibir pedidos'],
  ['abierta', 'Para salir en Google'],
  [null, 'Para tener todo en regla'],
];

const pesos = (n) => `$${new Intl.NumberFormat('es-CO').format(n)}`;
const enLista = (xs) => new Intl.ListFormat('es').format(xs);
const dias = (a, b) => (a === b ? (a === 0 ? 'el mismo día' : `${a} ${a === 1 ? 'día' : 'días'}`) : `de ${a} a ${b} días`);

/** «Domicilio: en Bogotá, $0, de 2 a 4 días.» Lo que hoy dice la ficha de cada envío, para que el dueño lo confirme. */
export function envioEnPalabras({ zonas, servicios }) {
  return servicios
    .filter((s) => s.activo)
    .map((s) => {
      const tarifas = s.tarifas
        .filter((t) => t.activa)
        .map((t) => {
          const zona = zonas[t.zona]?.nombre ?? t.zona;
          const extra = t.kiloExtra ? ` hasta ${t.kilosIncluidos} kg, y ${pesos(t.kiloExtra)} por cada kilo más` : '';
          return `${zona}: ${t.base ? pesos(t.base) : 'gratis'}${extra}, ${dias(t.diasMin, t.diasMax)}`;
        });
      return `${s.empresa}. ${tarifas.join('; ')}.`;
    });
}

/** Las 9 cosas del primer día (prompt 04), con lo que ya se tiene. `esta`: true, false, 'no-aplica' o 'confirmar'. */
export function lasNueve({ ficha, falta }) {
  const pendiente = (clave) => falta.some((p) => p.clave === clave || p.clave.startsWith(`${clave}.`));
  const conPermiso = ficha.productos.filter((p) => p.datos.permiso !== 'no-necesita');
  return [
    {
      que: 'El RUT o el certificado de la Cámara de Comercio',
      para: 'Para el nombre exacto, el NIT y la dirección completa, que la ley pide mostrar en la tienda.',
      esta: !pendiente('vendedor'),
    },
    {
      que: 'Los permisos (INVIMA u otros), con los productos y tamaños que cubren, y las etiquetas: grado de alcohol, código de barras, tabla nutricional',
      para: 'Un producto que necesita permiso y no lo tiene se puede pedir, pero no sale en Google ni en los catálogos.',
      esta: conPermiso.length ? !pendiente('permiso') : 'no-aplica',
    },
    {
      que: 'Quién responde por los datos personales y a qué correo llegan los avisos',
      para: 'La política de datos lo nombra, y es quien contesta las solicitudes de los clientes.',
      esta: !pendiente('datosPersonales'),
    },
    {
      que: 'Los medios de pago, si cobra IVA, si factura electrónicamente y el valor de los activos',
      para: 'Los términos los nombran. Con más de 100.000 UVT en activos, las bases de datos se inscriben ante la SIC.',
      esta: !pendiente('pagos') && !pendiente('impuestos'),
    },
    {
      que: 'Las tarifas reales de envío y desde dónde sale',
      para: 'Con ellas se calcula el envío de cada pedido.',
      esta: 'confirmar',
    },
    {
      que: 'Fotos y videos originales, mandados como «Documento», y quién los tomó',
      para: 'WhatsApp y las capturas de Instagram les quitan calidad. Sin foto real, el producto no sale en Google.',
      esta: !pendiente('fotos') && !ficha.productos.some((p) => p.dibujo),
    },
    {
      que: 'La autorización firmada de fotos, videos y logo, y la de cada persona que se reconozca',
      para: 'Sin ella no se publica a nadie. Los modelos están en documentos/imagenes.md.',
      esta: false,
    },
    {
      que: 'Si atiende en persona y en qué horario, y quién maneja la cuenta de Google',
      para: 'Sin eso no hay Perfil de Empresa en Google.',
      esta: false,
    },
    {
      que: 'El dominio y la cuenta de Cloudflare',
      para: 'La tienda vive en la cuenta de Cloudflare de su dueño. Con dominio propio puede salir en Google.',
      esta: !pendiente('dominio'),
    },
  ];
}

const COMO_VA = { true: 'Lo tenemos', false: 'Falta', 'no-aplica': 'No aplica: ningún producto lo necesita', confirmar: 'Confírmalo' };

/** El cuestionario en Markdown. `hoy` va como "2026-12-17". */
export function cuestionario({ ficha, falta, hoy }) {
  const { negocio } = ficha;
  const partes = [
    `# Lo que necesitamos de ${negocio.nombre}`,
    '',
    `Al ${hoy}. Con esto la tienda pasa de prueba a recibir pedidos y, después, a salir en Google. Mientras un dato falte, la página dice «por confirmar» en su lugar: nunca se llena con algo inventado.`,
    '',
    '## Lo que falta en la ficha',
    '',
  ];
  if (!falta.length) partes.push('Nada. La ficha está completa.', '');
  let n = 0;
  for (const [frena, titulo] of GRUPOS) {
    const del = falta.filter((p) => p.frena === frena);
    if (!del.length) continue;
    partes.push(`### ${titulo}`, '', ...del.map((p) => `${++n}. ${p.pregunta}`), '');
  }
  partes.push(
    '## Lo que le pedimos a toda tienda desde el primer día',
    '',
    'En la primera tienda lo que demoró la apertura no fue la página: fueron la dirección y el permiso. Por eso se pide todo al empezar.',
    '',
    '| | Qué | Para qué | Cómo va |',
    '|---|---|---|---|',
    ...lasNueve({ ficha, falta }).map((x, i) => `| ${i + 1} | ${x.que} | ${x.para} | ${COMO_VA[x.esta]} |`),
    '',
    '**Los envíos, como están hoy.** Si algo no es así, dinos qué cambia:',
    '',
    ...envioEnPalabras(ficha).map((x) => `- ${x}`),
    '',
    '## Cómo mandarlo',
    '',
    '- Las fotos y los videos, por WhatsApp como «Documento» y no como foto, o por correo. Con el nombre de quien los tomó.',
    '- Los documentos (RUT, Cámara de Comercio, permisos), en PDF o en foto donde se lean completos.',
    '- Lo que todavía no sepas, déjalo en blanco: es mejor «por confirmar» que un dato que después hay que corregir.',
    '',
    `> Los textos legales de la tienda son un punto de partida, no asesoría jurídica. Antes de recibir pedidos, ${enLista(['un abogado los lee', 'un contador revisa los impuestos'])}.`,
    '',
  );
  return partes.join('\n');
}
