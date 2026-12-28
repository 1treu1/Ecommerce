// El generador, en tu computador, hasta los documentos (lo que sigue instala y construye, y se prueba armando una tienda
// de verdad: specs/003-plantilla/tasks.md, fase 8). Sigue donde iba si se corta (R30) y no pisa una carpeta ajena.
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { leerEstado, leerArgumentos, nuevaTienda } from '../index.mjs';
import { herramienta, moduloFicha } from '../plantilla.mjs';

const DATOS = fileURLToPath(new URL('./organizadores.json', import.meta.url));
const HOY = '2026-12-17';

let carpeta;
before(() => {
  carpeta = mkdtempSync(join(tmpdir(), 'nueva-tienda-'));
});
after(() => rmSync(carpeta, { recursive: true, force: true }));

function io() {
  const dicho = [];
  return {
    dicho,
    texto: () => dicho.join('\n'),
    escribir: (t) => dicho.push(t),
    leer: async () => assert.fail('No debía preguntar nada: los datos vienen de un archivo.'),
    siNo: async () => assert.fail('No debía preguntar nada.'),
    correr: () => assert.fail('Hasta los documentos no se instala ni se construye nada.'),
  };
}
const armar = (opciones) => nuevaTienda({ hoy: HOY, flags: new Set(), hasta: 'documentos', ...opciones }, opciones.io ?? io());

describe('una tienda nueva, hasta los documentos', () => {
  let destino;
  let app;
  let primera;
  before(async () => {
    destino = join(carpeta, 'orden-en-casa');
    app = join(destino, 'apps', 'orden-en-casa');
    primera = io();
    const r = await armar({ datos: DATOS, destino, io: primera });
    assert.equal(r.ok, true, primera.texto());
  });
  const leer = (ruta) => readFileSync(join(app, ruta), 'utf8');

  it('copia la plantilla sin lo que se genera solo, sin secretos y sin la tienda de muestra', () => {
    for (const ruta of ['src/modulos/ficha/esquema.ts', 'worker/index.ts', 'migrations', 'pruebas/ficha/negocio.ts', '.gitignore', '.prettierrc.json'])
      assert.ok(existsSync(join(app, ruta)), ruta);
    for (const ruta of [
      'node_modules',
      'dist',
      '.dev.vars',
      'CLAVE-ADMIN.txt',
      'README.md',
      'AGENTS.md',
      'src/content/productos/canasto.md',
      'src/assets/muestra',
    ])
      assert.ok(!existsSync(join(app, ruta)), ruta);
  });

  it('escribe la ficha, y la tienda la lee igual que los datos', async () => {
    const { importar } = await herramienta('leer-ficha.mjs');
    const { negocio, expediente } = await importar("export { negocio, expediente } from './src/negocio';", app);
    assert.equal(negocio.slug, 'orden-en-casa');
    assert.equal(negocio.estado, 'prueba');
    assert.deepEqual(negocio.pagos, { formas: ['contra-entrega'], medios: ['efectivo', 'Nequi'] });
    assert.equal(expediente.fuentes.length, 1);
    assert.match(leer('src/negocio.ts'), /^\/\/ La ficha de Orden en Casa\. La escribió el generador \(npm run nueva-tienda\) el 2026-12-17/);
    assert.match(leer('src/data/textos.ts'), /import \{ negocio \} from '\.\.\/negocio';/);
    assert.match(leer('src/data/textos.ts'), /csv: 'Especiero giratorio; 1 unidad; 10',/);
    assert.doesNotMatch(leer('src/data/textos.ts'), /Canasto/);
    assert.equal(leer('src/data/versiones.json'), '{}\n');
  });

  it('cada producto en su archivo, con un recuadro mientras no hay foto', () => {
    const md = leer('src/content/productos/especiero.md');
    assert.match(md, /^---\nnombre: "Especiero giratorio"\n/);
    assert.match(md, /\npresentaciones:\n {2}- \{ contenido: 1, unidad: unidad, precio: 89900, peso: 1800 \}\n/);
    assert.match(
      md,
      /\nfotos:\n {2}- \{ src: "\.\.\/\.\.\/assets\/productos\/especiero\.svg", alt: "Recuadro con el nombre «Especiero giratorio»: su foto todavía no ha llegado" \}\n/,
    );
    assert.match(md, /\nficha:\n {2}"Alto": "22 cm"\n/);
    assert.match(md, /\n---\n\nProducto inventado para probar la plantilla\.\n$/);
    assert.match(leer('src/assets/productos/especiero.svg'), /<text [^>]*>Especiero<\/text>/);
  });

  it('los nombres de Cloudflare salen del slug (R32)', async () => {
    const { leerJsonc } = await herramienta('jsonc.mjs');
    const config = leerJsonc(leer('wrangler.jsonc'));
    assert.equal(config.name, 'orden-en-casa');
    assert.equal(config.d1_databases[0].database_name, 'orden-en-casa-datos');
    assert.deepEqual(config.r2_buckets, [{ binding: 'FOTOS', bucket_name: 'orden-en-casa-fotos' }]);
    assert.equal(config.workers_dev, true);
    assert.equal(JSON.parse(leer('package.json')).name, 'orden-en-casa');
    assert.doesNotMatch(leer('wrangler.jsonc'), /tienda-de-muestra/);
  });

  it('hace la imagen para compartir y el ícono con el nombre de la tienda', () => {
    assert.match(leer('public/favicon.svg'), />O<\/text>/);
    assert.ok(readFileSync(join(app, 'public/compartir.png')).length > 1000);
  });

  it('deja los documentos, la constitución y de qué plantilla salió (R4)', () => {
    assert.match(readFileSync(join(destino, 'documentos/cuestionario.md'), 'utf8'), /^# Lo que necesitamos de Orden en Casa/);
    for (const ruta of ['README.md', 'CLAUDE.md', 'matriz-legal.md', 'manual-datos.md', 'imagenes.md', 'fuentes-nosotros.md', 'guia-google.md'].map((x) => (/^[A-Z]/.test(x) ? x : `documentos/${x}`)))
      assert.ok(existsSync(join(destino, ruta)), ruta);
    assert.ok(existsSync(join(destino, '02-constitucion.md')));
    const origen = JSON.parse(readFileSync(join(destino, 'plantilla.json'), 'utf8'));
    assert.ok(origen.commit);
    assert.equal(origen.fecha, HOY);
    assert.match(readFileSync(join(destino, '.gitignore'), 'utf8'), /CLAVE-ADMIN\.txt/);
  });

  it('anota los pasos hechos y cuánto tardó cada uno', () => {
    const estado = leerEstado(destino);
    assert.deepEqual(Object.keys(estado.pasos), ['copiar', 'ficha', 'documentos']);
    assert.ok(Object.values(estado.pasos).every((p) => typeof p.segundos === 'number'));
    assert.match(primera.texto(), /Cuánto tardó cada paso:/);
  });

  it('si se corre otra vez, sigue donde iba y no vuelve a copiar (R30)', async () => {
    writeFileSync(join(app, 'src', 'marca-de-prueba.txt'), 'sigue aquí');
    const otra = io();
    const r = await armar({ destino, io: otra });
    assert.equal(r.ok, true);
    assert.match(otra.texto(), /✓ Copio la plantilla \(ya estaba\)/);
    assert.match(otra.texto(), /✓ Lleno los documentos de la tienda \(ya estaba\)/);
    assert.ok(existsSync(join(app, 'src', 'marca-de-prueba.txt')));
  });

  it('si los datos cambiaron, vuelve a escribir la ficha', async () => {
    const datos = JSON.parse(readFileSync(DATOS, 'utf8'));
    datos.whatsapp = '3001234567';
    const nuevos = join(carpeta, 'orden-cambiado.json');
    writeFileSync(nuevos, JSON.stringify(datos));
    const otra = io();
    const r = await armar({ datos: nuevos, destino, io: otra });
    assert.equal(r.ok, true, otra.texto());
    assert.match(otra.texto(), /Los datos cambiaron desde la última vez/);
    assert.match(otra.texto(), /→ Escribo la ficha/);
    assert.match(leer('src/negocio.ts'), /whatsapp: '573001234567',/);
  });

  it('si la base ya está creada, la vuelve a escribir sin perder su id', async () => {
    const id = '0123abcd-0000-4000-8000-0123456789ab';
    writeFileSync(join(app, 'wrangler.jsonc'), leer('wrangler.jsonc').replace('00000000-0000-0000-0000-000000000000', id));
    const datos = JSON.parse(readFileSync(DATOS, 'utf8'));
    datos.whatsapp = '3007654321';
    const nuevos = join(carpeta, 'orden-otra-vez.json');
    writeFileSync(nuevos, JSON.stringify(datos));
    const r = await armar({ datos: nuevos, destino });
    assert.equal(r.ok, true);
    assert.match(leer('src/negocio.ts'), /whatsapp: '573007654321',/);
    assert.match(leer('wrangler.jsonc'), new RegExp(`"database_id": "${id}"`));
  });
});

describe('lo que el generador no hace', () => {
  it('no pisa una carpeta que no armó él', async () => {
    const ajena = join(carpeta, 'ajena');
    mkdirSync(ajena);
    writeFileSync(join(ajena, 'algo.txt'), 'de alguien');
    const salida = io();
    const r = await armar({ datos: DATOS, destino: ajena, io: salida });
    assert.equal(r.ok, false);
    assert.match(salida.texto(), /ya existe y no la armó el generador/);
    assert.equal(readFileSync(join(ajena, 'algo.txt'), 'utf8'), 'de alguien');
  });

  it('no arma nada si los datos no cuadran', async () => {
    const datos = JSON.parse(readFileSync(DATOS, 'utf8'));
    delete datos.envios;
    const malos = join(carpeta, 'malos.json');
    writeFileSync(malos, JSON.stringify(datos));
    const salida = io();
    const destino = join(carpeta, 'mala');
    const r = await armar({ datos: malos, destino, io: salida });
    assert.equal(r.ok, false);
    assert.match(salida.texto(), /Falta cómo se entregan los pedidos/);
    assert.ok(!existsSync(destino));
  });

  it('entiende sus opciones, y dice cuáles son los pasos', async () => {
    await moduloFicha();
    const o = leerArgumentos(['--datos', 'x.json', '--hasta', 'ficha', '--sin-commit']);
    assert.deepEqual([o.datos, o.hasta, [...o.flags]], ['x.json', 'ficha', ['sin-commit']]);
    assert.throws(() => leerArgumentos(['--hasta', 'volar']), /No hay un paso «volar»: copiar, ficha, documentos/);
    assert.throws(() => leerArgumentos(['suelto']), /No entiendo «suelto»/);
  });
});
