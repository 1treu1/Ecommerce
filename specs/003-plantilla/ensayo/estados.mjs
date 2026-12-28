// Solo construcción local. La copia no recibe credenciales ni se publica.
import { cpSync, existsSync, mkdtempSync, readFileSync, symlinkSync, writeFileSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
import assert from 'node:assert/strict';
const origen = resolve('.ensayos/orden/apps/orden-en-casa');
const cwd = mkdtempSync(resolve('.ensayos/estados-'));
const excluir = new Set(['node_modules', 'dist', '.astro', '.wrangler', '.dev.vars', 'CLAVE-ADMIN.txt', '.git', 'wrangler.jsonc']);
cpSync(origen, cwd, {recursive:true, filter: p => !excluir.has(basename(p)) && !basename(p).startsWith('.env')});
symlinkSync(join(origen,'node_modules'),join(cwd,'node_modules'),'junction');
const ruta = join(cwd,'src/negocio.ts');
// Datos sintéticos exclusivos de la prueba, en un dominio reservado sin publicación.
const ficha = readFileSync(ruta,'utf8').replace("dominio: ''","dominio: 'https://tienda.test'")
  .replace("whatsapp: ''","whatsapp: '573001234567'");
const producto = join(cwd,'src/content/productos/especiero.md');
const segundo = join(cwd,'src/content/productos/tendedero.md');
writeFileSync(segundo, readFileSync(segundo,'utf8').replace('muestra: true','muestra: false'));
writeFileSync(producto, readFileSync(producto,'utf8').replace('muestra: true','muestra: false').replace('especiero.svg','especiero.png'));
const { copyFileSync } = await import('node:fs');
copyFileSync(join(cwd,'public/compartir.png'),join(cwd,'src/assets/productos/especiero.png'));
assert.ok(ficha.includes("estado: 'prueba'"));
for (const estado of ['prueba','vendiendo','abierta']) {
  writeFileSync(ruta, ficha.replace("estado: 'prueba'", "estado: '"+estado+"'"));
  execFileSync(process.execPath,[join(cwd,'node_modules/astro/bin/astro.mjs'),'build'],{cwd,stdio:'inherit',env:{...process.env,FECHAR:'1'}});
  const html = readFileSync(join(cwd,'dist/index.html'),'utf8');
  assert.equal(html.includes('id="prueba"'),estado==='prueba');
  assert.equal(html.includes('name="robots" content="noindex"'),estado!=='abierta');
  assert.equal(existsSync(join(cwd,'dist/sitemap-index.xml')),estado==='abierta');
  console.log('Verificado', estado);
}
