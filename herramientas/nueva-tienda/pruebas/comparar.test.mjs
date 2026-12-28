// npm run comparar (R4): una tienda recién armada tiene el núcleo igual al de la plantilla. Si después cambia algo del
// núcleo, lo dice y dice quién lo cambió; lo del diseño lo lista aparte, y la ficha no la compara.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { appendFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { comparar, enPalabras, parteDe } from '../comparar.mjs';
import { conLaBase, conLaCuenta } from '../ficha.mjs';
import { nuevaTienda } from '../index.mjs';
import { PLANTILLA } from '../plantilla.mjs';

const DATOS = fileURLToPath(new URL('./organizadores.json', import.meta.url));
const COMPARAR = fileURLToPath(new URL('../comparar.mjs', import.meta.url));

let carpeta;
let destino;
let app;
before(async () => {
  carpeta = mkdtempSync(join(tmpdir(), 'nueva-tienda-comparar-'));
  destino = join(carpeta, 'orden-en-casa');
  app = join(destino, 'apps', 'orden-en-casa');
  const dicho = [];
  const io = { escribir: (t) => dicho.push(t), leer: async () => assert.fail('sin preguntas'), siNo: async () => assert.fail('sin preguntas'), correr: () => assert.fail('no corre nada') };
  const r = await nuevaTienda({ datos: DATOS, destino, hoy: '2026-12-17', hasta: 'ficha', flags: new Set() }, io);
  assert.equal(r.ok, true, dicho.join('\n'));
});
after(() => rmSync(carpeta, { recursive: true, force: true }));

describe('comparar una tienda con la plantilla', () => {
  it('reparte los archivos: la ficha no se compara, el diseño va aparte y lo demás es núcleo', () => {
    assert.deepEqual(
      ['src/negocio.ts', 'src/data/textos.ts', 'src/content/productos/x.md', 'src/assets/productos/x.svg', 'public/favicon.svg'].map(parteDe),
      ['ficha', 'ficha', 'ficha', 'ficha', 'ficha'],
    );
    assert.deepEqual(
      ['src/pages/index.astro', 'src/pages/producto/[slug].astro', 'src/components/Pie.astro', 'src/styles/global.css', 'src/assets/mapa-colombia.svg'].map(parteDe),
      ['diseno', 'diseno', 'diseno', 'diseno', 'diseno'],
    );
    assert.deepEqual(
      ['src/modulos/pedidos/index.ts', 'worker/index.ts', 'src/components/admin/Equipo.tsx', 'src/components/piezas/Precio.astro', 'src/pages/admin/index.astro', 'src/layouts/Base.astro', 'migrations/0001_inicio.sql'].map(parteDe),
      ['nucleo', 'nucleo', 'nucleo', 'nucleo', 'nucleo', 'nucleo', 'nucleo'],
    );
  });

  it('recién armada, el núcleo es igual al de la plantilla: con la ficha, la cuenta y la base escritas', async () => {
    // Como queda después de Cloudflare.
    const ruta = join(app, 'wrangler.jsonc');
    writeFileSync(ruta, conLaBase(conLaCuenta(readFileSync(ruta, 'utf8'), 'cuenta-1'), '11111111-2222-4333-8444-555555555555'));
    const r = await comparar(destino);
    assert.equal(r.tienda, 'Orden en Casa');
    assert.deepEqual([r.nucleo, r.diseno], [[], []]);
    assert.match(enPalabras(r), /El núcleo es igual al de la plantilla\./);
  });

  it('dice qué cambió en el núcleo y quién lo cambió; lo del diseño, aparte', async () => {
    appendFileSync(join(app, 'src/modulos/base/dinero.ts'), '\n// Un cambio de la tienda.\n');
    appendFileSync(join(app, 'src/pages/index.astro'), '\n<!-- Otro diseño -->\n');
    mkdirSync(join(app, 'src/modulos/nuevo'), { recursive: true });
    writeFileSync(join(app, 'src/modulos/nuevo/index.ts'), 'export const nuevo = 1;\n');
    const dinero = readFileSync(join(PLANTILLA, 'src/modulos/base/dinero.ts'));
    const fechas = readFileSync(join(PLANTILLA, 'src/modulos/base/fechas.ts'));
    // Como si la plantilla hubiera cambiado fechas.ts después de que nació la tienda.
    const antes = (ruta) => ({ 'src/modulos/base/dinero.ts': dinero, 'src/modulos/base/fechas.ts': Buffer.from('// La versión de antes.\n') })[ruta] ?? null;
    writeFileSync(join(app, 'src/modulos/base/fechas.ts'), '// La versión de antes.\n');
    try {
      const r = await comparar(destino, { antes });
      assert.deepEqual(r.nucleo, [
        { ruta: 'src/modulos/base/dinero.ts', como: 'lo cambió la tienda: llévalo a la plantilla si sirve para todas' },
        { ruta: 'src/modulos/base/fechas.ts', como: 'lo cambió la plantilla después: tráelo a la tienda' },
        { ruta: 'src/modulos/nuevo/index.ts', como: 'solo está en la tienda' },
      ]);
      assert.deepEqual(r.diseno, ['src/pages/index.astro']);
      const dicho = enPalabras(r);
      assert.match(dicho, /En el núcleo, 3 archivos distintos:/);
      assert.match(dicho, /En el diseño \(es normal que cada tienda lo cambie\), un archivo distinto:\n {2}src\/pages\/index\.astro/);
    } finally {
      writeFileSync(join(app, 'src/modulos/base/dinero.ts'), dinero);
      writeFileSync(join(app, 'src/modulos/base/fechas.ts'), fechas);
      rmSync(join(app, 'src/modulos/nuevo'), { recursive: true });
    }
  });

  it('package.json solo cuenta si cambian los comandos o las librerías; wrangler.jsonc, si no es lo que escribiría el generador', async () => {
    const paquete = JSON.parse(readFileSync(join(app, 'package.json'), 'utf8'));
    writeFileSync(join(app, 'package.json'), JSON.stringify({ ...paquete, dependencies: { ...paquete.dependencies, 'otra-libreria': '1.0.0' } }, null, 2));
    const config = readFileSync(join(app, 'wrangler.jsonc'), 'utf8');
    writeFileSync(join(app, 'wrangler.jsonc'), config.replace('"compatibility_date": "2026-12-01"', '"compatibility_date": "2027-01-01"'));
    const r = await comparar(destino);
    assert.deepEqual(r.nucleo, [
      { ruta: 'package.json', como: 'cambian los comandos o las librerías' },
      { ruta: 'wrangler.jsonc', como: 'no es lo que el generador escribiría hoy con esta ficha' },
    ]);
    writeFileSync(join(app, 'package.json'), `${JSON.stringify(paquete, null, 2)}\n`);
    writeFileSync(join(app, 'wrangler.jsonc'), config);
  });

  it('desde la consola: sale con 0 sin diferencias y con 1 si el núcleo cambió; la ruta se lee desde donde lo llamaste', () => {
    const correrlo = () => spawnSync(process.execPath, [COMPARAR, 'orden-en-casa'], { encoding: 'utf8', env: { ...process.env, INIT_CWD: carpeta } });
    const igual = correrlo();
    assert.equal(igual.status, 0, igual.stderr);
    assert.match(igual.stdout, /^Orden en Casa \(.*orden-en-casa\) salió de la plantilla del commit [0-9a-f]{7}, el 2026-12-17\./);
    appendFileSync(join(app, 'worker/index.ts'), '\n// Un cambio.\n');
    const distinto = correrlo();
    assert.equal(distinto.status, 1);
    assert.match(distinto.stdout, /worker\/index\.ts/);
    const sinTienda = spawnSync(process.execPath, [COMPARAR, 'no-existe'], { encoding: 'utf8', env: { ...process.env, INIT_CWD: carpeta } });
    assert.equal(sinTienda.status, 1);
    assert.match(sinTienda.stderr, /no hay una tienda armada por el generador/);
  });
});
