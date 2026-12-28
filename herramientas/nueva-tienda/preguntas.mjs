// Las preguntas en la pantalla, para quien no trae un archivo de datos. Las respuestas arman el mismo archivo que se puede
// escribir a mano (datos.mjs), y el generador lo guarda: si algo se corta, no hay que volver a contestar.
// Lo que no se sabe se deja en blanco con Enter: queda «por confirmar» y sale en «Qué falta». Nada se inventa.
import { buscarMunicipio, listaDeMunicipios, slugDe, SUELEN_NECESITAR_PERMISO, whatsappDe } from './datos.mjs';

/** «$89.900», «89900» o «89 900» → 89900. null si no es un número. */
export function numeroDe(texto) {
  const limpio = String(texto ?? '')
    .trim()
    .replace(/^\$\s*/, '')
    .replace(/[.\s]/g, '')
    .replace(',', '.');
  return /^\d+(\.\d+)?$/.test(limpio) ? Number(limpio) : null;
}

/** «500 g», «1 kg», «750 ml», «1 litro», «6 unidades» o un nombre («Talla M», «Caja de 6»). */
export function presentacionDe(texto) {
  const t = String(texto).trim();
  const x = t
    .toLowerCase()
    .replace(',', '.')
    .match(/^(\d+(?:\.\d+)?)\s*(g|gr|gramos?|kg|kilos?|ml|l|litros?|unidad(?:es)?|und|u)?$/);
  if (!x) return { contenido: 1, unidad: 'unidad', nombre: t };
  const [, n, u = 'unidad'] = x;
  const cuanto = Number(n);
  if (/^(kg|kilo)/.test(u)) return { contenido: cuanto * 1000, unidad: 'g' };
  if (/^(l$|litro)/.test(u)) return { contenido: cuanto * 1000, unidad: 'ml' };
  if (/^(g|gr|gramo)/.test(u)) return { contenido: cuanto, unidad: 'g' };
  if (u === 'ml') return { contenido: cuanto, unidad: 'ml' };
  return { contenido: cuanto, unidad: 'unidad' };
}

/**
 * Hace las preguntas y devuelve el archivo de datos. `leer(pregunta)` devuelve lo que escribió la persona; `escribir(texto)`
 * le muestra algo. `m` es el módulo de la ficha de la plantilla (para los municipios y los nombres de los tamaños).
 */
export async function preguntar({ leer, escribir, m }) {
  const municipios = listaDeMunicipios(m.datosMunicipios);

  /** Repite la pregunta hasta que la respuesta sirva. `revisar` devuelve el motivo si no sirve. */
  async function pedir(texto, { obligatorio = false, revisar = () => null, defecto = '' } = {}) {
    for (;;) {
      const r = (await leer(defecto ? `${texto} [${defecto}] ` : `${texto} `)).trim() || defecto;
      if (!r && !obligatorio) return '';
      const motivo = r ? revisar(r) : 'Esta sí hace falta.';
      if (!motivo) return r;
      escribir(`  ${motivo}`);
    }
  }
  const siNo = async (texto, defecto = 'n') =>
    (await pedir(`${texto} (s/n)`, { defecto, revisar: (r) => (/^(s|si|sí|n|no)$/i.test(r) ? null : 'Escribe s o n.') })).toLowerCase().startsWith('s');
  async function escoger(texto, opciones, { obligatorio = false } = {}) {
    escribir(texto);
    opciones.forEach(([, nombre], i) => escribir(`  ${i + 1}. ${nombre}`));
    const r = await pedir(obligatorio ? 'Escribe el número:' : 'Escribe el número (Enter si no se sabe):', {
      obligatorio,
      revisar: (x) => (opciones[Number(x) - 1] ? null : `Escribe un número del 1 al ${opciones.length}.`),
    });
    return r ? opciones[Number(r) - 1][0] : null;
  }
  const numero = async (texto, { obligatorio = true, minimo = 0, defecto = '' } = {}) => {
    const r = await pedir(texto, {
      obligatorio,
      defecto,
      revisar: (x) => (numeroDe(x) === null || numeroDe(x) < minimo ? `Escribe un número${minimo ? ` de ${minimo} o más` : ''}, sin letras.` : null),
    });
    return r ? numeroDe(r) : null;
  };
  const dias = async (texto, defecto) => {
    const r = await pedir(texto, {
      obligatorio: true,
      defecto,
      revisar: (x) => (/^\d+\s*(-\s*\d+)?$/.test(x) ? null : 'Escribe los días así: 2-5, o un solo número.'),
    });
    const [a, b = a] = r.split('-').map((x) => Number(x.trim()));
    return [Math.min(a, b), Math.max(a, b)];
  };

  escribir('Vamos a armar la ficha de la tienda. Si no sabes algo, deja la respuesta en blanco con Enter: queda «por confirmar».\n');

  const nombre = await pedir('¿Cómo se llama la tienda?', { obligatorio: true, revisar: (r) => (r.length > 60 ? 'Caben 60 letras.' : null) });
  const slug = await pedir('Su nombre corto, para la dirección y para Cloudflare (minúsculas y guiones):', {
    obligatorio: true,
    defecto: slugDe(nombre),
    revisar: (r) =>
      /^[a-z][a-z0-9]*(-[a-z0-9]+)*$/.test(r) && r.length <= 40 ? null : 'Solo minúsculas sin tilde, números y guiones, y empieza por una letra.',
  });
  const descripcion = await pedir('¿Qué vende, en una frase? Google la muestra bajo el título (155 letras como mucho):', {
    obligatorio: true,
    revisar: (r) => (r.length > 155 ? `Tiene ${r.length} letras: caben 155.` : null),
  });

  let origen;
  while (!origen) {
    const texto = await pedir('¿De qué municipio salen los pedidos?', { obligatorio: true });
    const hallados = buscarMunicipio(texto, municipios);
    if (hallados.length === 1) origen = hallados[0];
    else if (!hallados.length) escribir('  No lo encuentro. Prueba con el nombre como lo escribe el DANE, o con su código de 5 números.');
    else
      origen = await escoger(
        `«${texto}» puede ser:`,
        hallados.slice(0, 9).map((x) => [x, `${x.nombre} (${x.departamento})`]),
        { obligatorio: true },
      );
  }

  const whatsapp = await pedir('¿A qué WhatsApp llegan los pedidos?', {
    revisar: (r) => (/^57\d{10}$/.test(whatsappDe(r)) ? null : 'Escribe los 10 números del celular.'),
  });

  escribir('\nQuién vende. La ley pide mostrarlo como sale en el RUT o en la Cámara de Comercio.');
  const tipo = await escoger('¿Quién vende?', [
    ['persona', 'Una persona'],
    ['sociedad', 'Una sociedad (S. A. S., Ltda.)'],
    ['sin-animo-de-lucro', 'Una entidad sin ánimo de lucro (asociación, fundación, cooperativa)'],
  ]);
  const vendedor = {
    ...(tipo ? { tipo } : {}),
    nombre: await pedir('Nombre legal:'),
    nit: await pedir('NIT, con el número de verificación (900123456-7). Si es una persona sin NIT, su cédula:', {
      revisar: (r) => (/^\d{5,10}(-\d)?$/.test(r.replace(/[.\s]/g, '')) ? null : 'Escríbelo así: 900123456-7, o solo los números de la cédula.'),
    }),
    direccion: await pedir('Dirección:'),
    ciudad: await pedir('Municipio y departamento del vendedor (Manizales, Caldas):'),
    correo: await pedir('Correo al que le puede escribir un cliente:', {
      revisar: (r) => (/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(r) ? null : 'Ese correo no parece completo.'),
    }),
  };
  if (vendedor.nit) vendedor.nit = vendedor.nit.replace(/[.\s]/g, '');

  const formas = await escoger('¿Cómo le pagan?', [
    [['acordado'], 'Lo acuerda por WhatsApp (transferencia, Nequi…)'],
    [['contra-entrega'], 'Contra entrega'],
    [['acordado', 'contra-entrega'], 'Las dos'],
  ]);
  const medios = (await pedir('¿Con qué medios? Sepáralos con comas (Nequi, transferencia, efectivo):'))
    .split(',')
    .map((x) => x.trim())
    .filter(Boolean);

  escribir(`\nLos envíos. Las tarifas van en pesos, sin puntos, y los días son hábiles.`);
  const envios = {};
  if (await siNo(`¿Se puede recoger en ${origen.nombre}?`)) envios.recoger = true;
  if (await siNo(`¿Hace domicilios dentro de ${origen.nombre}?`)) {
    envios.domicilio = {
      precio: await numero('¿Cuánto cobra el domicilio? (0 si es gratis)'),
      dias: await dias('¿En cuántos días llega? (0 si es el mismo día; 1-2 si varía)', '1'),
    };
  }
  if (await siNo('¿Envía al resto del país?', 's')) {
    envios.nacional = {
      empresa: await pedir('¿Con qué empresa?', { obligatorio: true }),
      precio: await numero('¿Cuánto cuesta enviar un paquete de hasta 1 kilo? (0 si el envío es gratis)'),
      kilos: 1,
      kiloExtra: await numero('¿Y cuánto más por cada kilo adicional?', { defecto: '0' }),
      dias: await dias('¿Cuántos días tarda, del más rápido al más lento? (2-5)', '2-5'),
    };
  }

  escribir('\nLos productos. Escribe el nombre de cada uno; cuando termines, deja el nombre en blanco.');
  const productos = [];
  const permisos = [];
  for (;;) {
    const nombreP = await pedir(`Producto ${productos.length + 1}:`, { obligatorio: productos.length === 0 });
    if (!nombreP) break;
    const id = slugDe(nombreP);
    const resumen = await pedir('  En una frase, ¿qué es? (140 letras como mucho)', {
      obligatorio: true,
      revisar: (r) => (r.length > 140 ? `Tiene ${r.length} letras: caben 140.` : null),
    });
    const presentaciones = [];
    for (;;) {
      const t = await pedir(`  Tamaño o presentación ${presentaciones.length + 1} (500 g, 1 unidad, Talla M; en blanco para seguir):`, {
        obligatorio: presentaciones.length === 0,
      });
      if (!t) break;
      const x = presentacionDe(t);
      const como = m.etiqueta(x.contenido, x.unidad, x.nombre);
      presentaciones.push({
        ...x,
        precio: await numero(`  Precio de «${como}»:`, { minimo: 1000 }),
        peso: await numero(`  Peso de «${como}» con su empaque, en gramos:`, { minimo: 1 }),
      });
    }
    const conservacion =
      (await escoger('  ¿Cómo se guarda?', [
        ['seco', 'Normal, sin frío'],
        ['congelado', 'Congelado'],
        ['alcohol', 'Lleva alcohol'],
      ])) ?? 'seco';
    // R7: el generador pregunta y dice quiénes suelen necesitarlo, pero no decide.
    const opciones = [
      ['no-necesita', 'No lo necesita'],
      ['por-confirmar', 'No sé todavía (queda «por confirmar»)'],
      ['nuevo', 'Sí, y ya lo tiene'],
      ...permisos.map((x) => [x.id, `Lo cubre el permiso ${x.entidad} ${x.numero}, el de antes`]),
    ];
    let permiso = (await escoger(`  ¿«${nombreP}» necesita un permiso para venderse? ${SUELEN_NECESITAR_PERMISO}`, opciones)) ?? 'por-confirmar';
    if (permiso === 'nuevo') {
      const entidad = await pedir('  ¿Qué entidad lo dio? (INVIMA, ICA…)', { obligatorio: true });
      const nuevo = {
        id: `${slugDe(entidad) || 'permiso'}-${permisos.length + 1}`,
        entidad,
        numero: await pedir('  ¿Cuál es el número?', { obligatorio: true }),
        titular: await pedir('  ¿A nombre de quién está?'),
        vence:
          (await pedir('  ¿Hasta cuándo vale? (2027-12-31; en blanco si no vence)', {
            revisar: (r) => (/^\d{4}-\d{2}-\d{2}$/.test(r) ? null : 'Escríbela así: 2027-12-31.'),
          })) || null,
        cubre: {},
        respaldo: await pedir('  ¿De dónde sale el dato? (el documento, o quién lo confirmó y qué día)', { obligatorio: true }),
      };
      permisos.push(nuevo);
      permiso = nuevo.id;
    }
    const delPermiso = permisos.find((x) => x.id === permiso);
    if (delPermiso) delPermiso.cubre[id] = 'todo';
    const rutas = (await pedir('  Fotos: la ruta de cada archivo, separadas por punto y coma (en blanco si todavía no hay):'))
      .split(';')
      .map((x) => x.trim().replace(/^"|"$/g, ''))
      .filter(Boolean);
    const fotos = [];
    for (const archivo of rutas)
      fotos.push({ archivo, alt: await pedir(`  ¿Qué se ve en ${archivo}? (lo lee quien no puede ver la foto)`, { obligatorio: true }) });
    productos.push({ id, nombre: nombreP, resumen, presentaciones, conservacion, permiso, fotos });
  }

  let frio = null;
  if (productos.some((p) => p.conservacion === 'congelado')) {
    escribir('\nLo congelado viaja en termos.');
    frio = {
      capacidadKg: await numero('¿Cuántos kilos caben en un termo?', { minimo: 1 }),
      precioTermo: await numero('¿Cuánto cobra por cada termo?'),
      taraKg: await numero('¿Cuánto pesa el termo vacío, en kilos?'),
      horas: await numero('¿Cuántas horas aguanta congelado?', { minimo: 1 }),
    };
  }

  escribir('\nPara terminar, lo que la tienda puede encender.');
  const modulos = {
    inventario: await siNo('¿Va a llevar en el panel la cuenta de lo que hay en bodega?'),
    promociones: await siNo('¿Le va a escribir promociones a quien lo autorice?'),
  };

  return {
    nombre,
    slug,
    descripcion,
    origen: { codigo: origen.codigo, nombre: origen.nombre },
    whatsapp,
    vendedor,
    pagos: { formas: formas ?? [], medios },
    envios,
    ...(frio ? { frio } : {}),
    modulos,
    productos,
    ...(permisos.length ? { permisos } : {}),
  };
}
