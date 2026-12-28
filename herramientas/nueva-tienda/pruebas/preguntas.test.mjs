// Las preguntas en la pantalla arman el mismo archivo de datos que se escribe a mano, y el cuestionario para el dueño
// sale de la misma lista «Qué falta» (R14, R29).
import assert from 'node:assert/strict';
import { before, describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { cuestionario, envioEnPalabras, lasNueve } from '../cuestionario.mjs';
import { buscarMunicipio, leerArchivoDeDatos, listaDeMunicipios, revisarDatos } from '../datos.mjs';
import { moduloFicha } from '../plantilla.mjs';
import { numeroDe, preguntar, presentacionDe } from '../preguntas.mjs';

const HOY = '2026-12-17';
let m;
before(async () => {
  m = await moduloFicha();
});

/** Contesta en orden; guarda lo que se le mostró a la persona. */
function conversacion(respuestas) {
  const dicho = [];
  const preguntado = [];
  const lista = [...respuestas];
  return {
    dicho,
    preguntado,
    leer: async (p) => {
      preguntado.push(p);
      if (!lista.length) throw new Error(`Se acabaron las respuestas en: ${p}`);
      return lista.shift();
    },
    escribir: (t) => dicho.push(t),
    sobran: () => lista.length,
  };
}

describe('las preguntas en la pantalla', () => {
  it('arman un archivo de datos que pasa la revisión, con un permiso que cubre dos productos', async () => {
    const unionNarino = buscarMunicipio('La Unión', listaDeMunicipios(m.datosMunicipios)).findIndex((x) => x.departamento === 'Nariño') + 1;
    const c = conversacion([
      'Dulces de la Abuela',
      '', // el slug que propone
      'x'.repeat(160), // demasiado larga: la vuelve a pedir
      'Dulces caseros de coco y de leche, hechos a mano en La Unión, Nariño.',
      'La Unión',
      String(unionNarino),
      '300 123 4567',
      '1', // una persona
      '', // nombre legal: no se sabe
      '',
      '',
      '',
      '',
      '3', // acordado y contra entrega
      'Nequi, efectivo',
      's', // recoger
      'n', // sin domicilio
      '', // envía al resto del país (sí, por defecto)
      'Transportadora del Sur',
      '$12.000',
      '', // kilo extra: 0
      '3-6',
      'Cocadas',
      'Cocadas de coco y panela, hechas a mano.',
      '6 unidades',
      '15000',
      '350',
      '',
      '1', // seco
      '3', // sí, y ya lo tiene
      'INVIMA',
      'NUMERO-DE-PRUEBA',
      '',
      '2027-12-31',
      'Lo dijo la dueña el 2026-12-17',
      '', // sin fotos
      'Manjar blanco',
      'Manjar blanco de leche, en tarro de vidrio.',
      '500 g',
      '20000',
      '560',
      '',
      '', // cómo se guarda: no se sabe (queda seco)
      '4', // lo cubre el permiso de antes
      '',
      '', // no hay más productos
      'n',
      '',
    ]);
    const datos = await preguntar({ leer: c.leer, escribir: c.escribir, m });
    assert.equal(c.sobran(), 0);
    assert.ok(c.dicho.includes('  Tiene 160 letras: caben 155.'));
    assert.ok(c.dicho.some((p) => p.includes('«Cocadas» necesita un permiso para venderse? Suelen necesitarlo la comida')));
    assert.equal(datos.slug, 'dulces-de-la-abuela');
    assert.deepEqual(datos.origen, { codigo: '52399', nombre: 'La Unión' });
    assert.equal(datos.whatsapp, '300 123 4567');
    assert.deepEqual(datos.pagos, { formas: ['acordado', 'contra-entrega'], medios: ['Nequi', 'efectivo'] });
    assert.deepEqual(datos.envios, { recoger: true, nacional: { empresa: 'Transportadora del Sur', precio: 12000, kilos: 1, kiloExtra: 0, dias: [3, 6] } });
    assert.deepEqual(datos.permisos, [
      {
        id: 'invima-1',
        entidad: 'INVIMA',
        numero: 'NUMERO-DE-PRUEBA',
        titular: '',
        vence: '2027-12-31',
        cubre: { cocadas: 'todo', 'manjar-blanco': 'todo' },
        respaldo: 'Lo dijo la dueña el 2026-12-17',
      },
    ]);
    assert.deepEqual(
      datos.productos.map((p) => [p.id, p.permiso, p.conservacion, p.presentaciones]),
      [
        ['cocadas', 'invima-1', 'seco', [{ contenido: 6, unidad: 'unidad', precio: 15000, peso: 350 }]],
        ['manjar-blanco', 'invima-1', 'seco', [{ contenido: 500, unidad: 'g', precio: 20000, peso: 560 }]],
      ],
    );
    assert.deepEqual(datos.modulos, { inventario: false, promociones: false });

    const r = revisarDatos(datos, m, process.cwd(), HOY);
    assert.deepEqual(r.errores, []);
    assert.equal(r.ficha.negocio.whatsapp, '573001234567');
    assert.ok(r.falta.some((p) => p.clave === 'vendedor.nit'));
  });

  it('entienden los tamaños y los precios como los escribe la gente', () => {
    assert.deepEqual(presentacionDe('500 g'), { contenido: 500, unidad: 'g' });
    assert.deepEqual(presentacionDe('1 kg'), { contenido: 1000, unidad: 'g' });
    assert.deepEqual(presentacionDe('1,5 kg'), { contenido: 1500, unidad: 'g' });
    assert.deepEqual(presentacionDe('750 ml'), { contenido: 750, unidad: 'ml' });
    assert.deepEqual(presentacionDe('1 litro'), { contenido: 1000, unidad: 'ml' });
    assert.deepEqual(presentacionDe('6 unidades'), { contenido: 6, unidad: 'unidad' });
    assert.deepEqual(presentacionDe('6'), { contenido: 6, unidad: 'unidad' });
    assert.deepEqual(presentacionDe('Talla M'), { contenido: 1, unidad: 'unidad', nombre: 'Talla M' });
    assert.equal(numeroDe('$89.900'), 89900);
    assert.equal(numeroDe('89 900'), 89900);
    assert.equal(numeroDe('1,5'), 1.5);
    assert.equal(numeroDe('mucho'), null);
  });
});

describe('el cuestionario para el dueño', () => {
  const { datos, carpeta } = leerArchivoDeDatos(fileURLToPath(new URL('./organizadores.json', import.meta.url)));
  const revisado = () => revisarDatos(structuredClone(datos), m, carpeta, HOY);

  it('pregunta lo que falta, agrupado por lo que frena', () => {
    const texto = cuestionario({ ...revisado(), hoy: HOY });
    assert.match(texto, /^# Lo que necesitamos de Orden en Casa\n/);
    const antes = texto.indexOf('### Para empezar a recibir pedidos');
    const google = texto.indexOf('### Para salir en Google');
    const regla = texto.indexOf('### Para tener todo en regla');
    assert.ok(antes > 0 && antes < google && google < regla);
    assert.ok(texto.indexOf('¿A qué número de WhatsApp llegan los pedidos?') > antes);
    assert.ok(texto.indexOf('¿Qué dirección de internet va a tener la tienda?') > google);
    assert.ok(texto.indexOf('¿Qué abogado va a leer') > regla);
    assert.match(texto, /no asesoría jurídica/);
  });

  it('trae las 9 cosas del primer día, con lo que ya se tiene', () => {
    const nueve = lasNueve(revisado());
    assert.equal(nueve.length, 9);
    assert.deepEqual(
      nueve.map((x) => x.esta),
      [true, 'no-aplica', true, false, 'confirmar', false, false, false, false],
    );
    const texto = cuestionario({ ...revisado(), hoy: HOY });
    assert.match(texto, /\| 1 \| El RUT o el certificado de la Cámara de Comercio \| .* \| Lo tenemos \|/);
    assert.match(texto, /\| 9 \| El dominio y la cuenta de Cloudflare \| .* \| Falta \|/);
  });

  it('cuenta los envíos como están, para que el dueño los confirme', () => {
    assert.deepEqual(envioEnPalabras(revisado().ficha), [
      'Envío gratis. Bogotá: gratis, de 2 a 4 días.',
      'Envío gratis. El resto del país: gratis, de 3 a 5 días.',
    ]);
  });

  it('se acorta cuando la ficha se completa (es la misma lista que frena la publicación)', () => {
    const d = structuredClone(datos);
    Object.assign(d, { whatsapp: '3001234567', dominio: 'https://ordenencasa.example.co' });
    const r = revisarDatos(d, m, carpeta, HOY);
    const texto = cuestionario({ ...r, hoy: HOY });
    assert.doesNotMatch(texto, /WhatsApp llegan los pedidos/);
    assert.doesNotMatch(texto, /¿Qué dirección de internet/);
  });
});
