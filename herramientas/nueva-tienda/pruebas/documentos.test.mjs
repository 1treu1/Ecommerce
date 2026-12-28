// Los documentos de cada tienda: los modelos se llenan con la ficha, sin variables a medias, sin nada de otra tienda y
// con «por confirmar» donde falta un dato. R36: la matriz dice cuándo se leyeron las normas.
import assert from 'node:assert/strict';
import { before, describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { leerArchivoDeDatos, revisarDatos } from '../datos.mjs';
import { documentos, fechaEnPalabras, llenar, MATRIZ_LEIDA, matrizVieja, variables } from '../documentos.mjs';
import { moduloFicha, PLANTILLA } from '../plantilla.mjs';

const DATOS = fileURLToPath(new URL('./organizadores.json', import.meta.url));
const HOY = '2026-12-17';

describe('llenar un modelo', () => {
  const v = {
    textos: { nombre: 'Orden en Casa', slug: 'orden-en-casa' },
    condiciones: { alcohol: false, 'hay-dominio': true },
    bloques: { 'tabla-productos': '| Producto |\n|---|\n| Especiero |' },
  };

  it('cambia los textos, deja o quita cada parte según su condición y pone los bloques', () => {
    const modelo = [
      '# {{nombre}}',
      '',
      '{{#si alcohol}}',
      'Solo para mayores.',
      '{{/si}}',
      '{{#no alcohol}}',
      'Para todos.',
      '{{/no}}',
      '',
      '{{tabla-productos}}',
    ];
    assert.equal(llenar(modelo.join('\n'), v), '# Orden en Casa\n\nPara todos.\n\n| Producto |\n|---|\n| Especiero |\n');
  });

  it('las partes se pueden anidar, y donde se quita una no quedan renglones vacíos de más', () => {
    const modelo = [
      'Antes.',
      '',
      '{{#si hay-dominio}}',
      'Con dominio.',
      '{{#si alcohol}}',
      'Y alcohol.',
      '{{/si}}',
      '{{/si}}',
      '',
      '{{#si alcohol}}',
      'Nada.',
      '{{/si}}',
      '',
      'Después.',
    ];
    assert.equal(llenar(modelo.join('\r\n'), v), 'Antes.\n\nCon dominio.\n\nDespués.\n');
  });

  it('frena si el modelo trae algo que no existe o una parte sin cerrar, y dice dónde', () => {
    assert.throws(() => llenar('Hola, {{nombr}}', v, 'modelos/x.md'), /modelos\/x\.md, línea 1: no conozco \{\{nombr\}\}/);
    assert.throws(() => llenar('a\n{{#si alcol}}\nb\n{{/si}}', v), /línea 2: no hay una condición «alcol»/);
    assert.throws(() => llenar('{{#si alcohol}}\nb', v), /el bloque de la línea 1 no se cierra/);
    assert.throws(() => llenar('b\n{{/no}}', v), /\{\{\/no\}\} no cierra ningún/);
    assert.throws(() => llenar('{{#si alcohol}}\nb\n{{/no}}', v), /no cierra ningún/);
    assert.throws(() => llenar('Mira {{tabla-productos}}', v), /es un bloque: va solo en su línea/);
  });
});

describe('R36: cuándo se leyeron las normas', () => {
  it('la matriz es del 12 de diciembre de 2026, y después de 6 meses pide revisarla', () => {
    assert.equal(fechaEnPalabras(MATRIZ_LEIDA), '12 de diciembre de 2026');
    assert.equal(matrizVieja('2027-06-12'), false);
    assert.equal(matrizVieja('2027-06-13'), true);
  });
});

describe('los documentos de los organizadores', () => {
  let m;
  let r;
  let docs;
  let v;
  const doc = (ruta) => docs.find((d) => d.ruta === ruta).contenido;
  before(async () => {
    m = await moduloFicha();
    const { datos, carpeta } = leerArchivoDeDatos(DATOS);
    r = revisarDatos(datos, m, carpeta, HOY);
    // Los plazos se leen de la plantilla: son los mismos en todas las tiendas.
    docs = await documentos({ ficha: r.ficha, falta: r.falta, hoy: HOY, m, app: PLANTILLA });
    v = await variables({ ficha: r.ficha, falta: r.falta, hoy: HOY, m, app: PLANTILLA });
  });

  it('salen todos, sin nada a medias', () => {
    assert.deepEqual(
      docs.map((d) => d.ruta),
      [
        'README.md',
        'CLAUDE.md',
        'documentos/matriz-legal.md',
        'documentos/manual-datos.md',
        'documentos/imagenes.md',
        'documentos/fuentes-nosotros.md',
        'documentos/guia-google.md',
        'documentos/cuestionario.md',
      ],
    );
    for (const d of docs) {
      assert.doesNotMatch(d.contenido, /\{\{|\}\}/, d.ruta);
      assert.match(d.contenido, /^# /, d.ruta);
    }
  });

  it('no traen nada de camucamu ni de la tienda de muestra', () => {
    for (const d of docs)
      assert.doesNotMatch(d.contenido, /camu|Leguízamo|Putumayo|asociaci[oó]n|pulpa|agrocamucamu|1treu1|tienda de muestra|Canasto/i, d.ruta);
  });

  it('los textos legales dicen que no son asesoría jurídica; la matriz, cuándo se leyeron las normas', () => {
    for (const ruta of ['documentos/matriz-legal.md', 'documentos/manual-datos.md']) assert.match(doc(ruta), /no es asesor[ií]a jur[ií]dica/i, ruta);
    assert.match(doc('documentos/matriz-legal.md'), /12 de diciembre de 2026/);
    assert.match(doc('documentos/matriz-legal.md'), /6 meses/);
  });

  it('dicen el nombre de la tienda y dónde está cada cosa', () => {
    assert.match(doc('README.md'), /Orden en Casa/);
    assert.match(doc('README.md'), /apps\/orden-en-casa/);
    assert.match(doc('documentos/manual-datos.md'), /La gerencia/);
    assert.match(doc('documentos/manual-datos.md'), /datos@orden-en-casa\.example/);
  });

  it('lo que no se sabe dice «por confirmar»: los organizadores no tienen WhatsApp ni dominio', () => {
    assert.equal(v.textos.whatsapp, '**por confirmar**');
    assert.equal(v.condiciones['hay-whatsapp'], false);
    assert.equal(v.condiciones['hay-dominio'], false);
    assert.equal(v.textos['direccion-web'], 'la dirección gratis de Cloudflare (termina en .workers.dev)');
    assert.equal(v.textos['vendedor-documento'], 'NIT 999999990-9');
    assert.equal(`${v.textos.municipio}, ${v.textos.departamento}`, 'Bogotá, D. C.');
    assert.equal(llenar('Sale de {{municipio}}, {{departamento}}. Llega a {{municipio}}.', v), 'Sale de Bogotá, D. C. Llega a Bogotá.\n');
    for (const d of docs) assert.doesNotMatch(d.contenido, /D\. C\.\./, d.ruta);
  });

  it('los plazos salen del mismo archivo que usan las políticas, el panel y la limpieza', () => {
    assert.deepEqual(
      ['dias-consulta', 'dias-reclamo', 'dias-pqr', 'anos-venta', 'dias-prueba', 'dias-copias'].map((k) => v.textos[k]),
      ['10', '15', '15', '10', '1', '30'],
    );
  });

  it('la tabla de productos dice presentaciones, precios, retracto y permiso; la de fotos, de quién es cada una', () => {
    assert.match(
      v.bloques['tabla-productos'],
      /\| Especiero giratorio \| 1 unidad: \$89\.900; 2 unidades: \$149\.900 \| al ambiente \| Sí, 5 días hábiles \| No necesita \|/,
    );
    assert.match(v.bloques['tabla-fotos'], /\| Especiero giratorio \| src\/assets\/productos\/especiero\.svg \| .* \| Lo dibujó el generador \|/);
    assert.match(v.bloques['tabla-fotos'], /public\/compartir\.png/);
    assert.equal(v.bloques['tabla-permisos'], 'Todavía no hay permisos registrados en la ficha (`expediente.permisos`).');
    assert.match(v.bloques['tabla-fuentes'], /\| Todos los datos \| Inventados \|/);
  });

  it('con alcohol y congelado, la matriz trae las reglas de su rubro; sin ellos, pide investigarlas', async () => {
    assert.doesNotMatch(doc('documentos/matriz-legal.md'), /### Comida y bebidas|### Licor/);
    assert.match(doc('documentos/matriz-legal.md'), /hay que investigarlas/);
    const ficha = structuredClone(r.ficha);
    ficha.productos[0].datos.conservacion = 'alcohol';
    ficha.productos[0].datos.soloMayores = true;
    ficha.productos[1].datos.conservacion = 'congelado';
    const otros = await documentos({ ficha, falta: r.falta, hoy: HOY, m, app: PLANTILLA });
    const matriz = otros.find((d) => d.ruta === 'documentos/matriz-legal.md').contenido;
    assert.match(matriz, /### Comida y bebidas/);
    assert.match(matriz, /### Licor/);
    assert.match(matriz, /Prohíbase el expendio de bebidas embriagantes a menores de edad/);
  });

  it('lo que falta para vender es la misma lista de la ficha (R29)', () => {
    const vender = m.loQueFrena(r.falta, 'vendiendo').map(m.enUnaFrase);
    assert.ok(vender.length > 0);
    for (const x of vender) assert.ok(v.bloques['falta-vender'].includes(x), x);
  });

  it('una foto con su origen y su licencia los muestra; sin ellos, «por confirmar»', async () => {
    const ficha = structuredClone(r.ficha);
    ficha.productos[0].archivos = [
      { origen: 'x.jpg', destino: 'src/assets/productos/especiero/1.jpg', de: 'Foto propia de la tienda', licencia: 'Toda la tienda' },
    ];
    ficha.productos[0].datos.fotos = [{ src: '../../assets/productos/especiero/1.jpg', alt: 'El especiero sobre un mesón' }];
    ficha.productos[0].dibujo = false;
    ficha.productos[1].archivos = [{ origen: 'y.jpg', destino: 'src/assets/productos/tendedero/1.jpg', de: '', licencia: '' }];
    ficha.productos[1].datos.fotos = [{ src: '../../assets/productos/tendedero/1.jpg', alt: '' }];
    ficha.productos[1].dibujo = false;
    const { bloques } = await variables({ ficha, falta: r.falta, hoy: HOY, m, app: PLANTILLA });
    assert.match(
      bloques['tabla-fotos'],
      /\| Especiero giratorio \| src\/assets\/productos\/especiero\/1\.jpg \| El especiero sobre un mesón \| Foto propia de la tienda \| Toda la tienda \|/,
    );
    assert.match(
      bloques['tabla-fotos'],
      /\| Tendedero de pared \| src\/assets\/productos\/tendedero\/1\.jpg \| \*\*por confirmar\*\* \| \*\*por confirmar\*\* \| \*\*por confirmar\*\* \|/,
    );
  });
});
