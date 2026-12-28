// Cuenta texto local. No mide facturación de un proveedor ni envía archivos.
import { createRequire } from 'node:module';
import { readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import assert from 'node:assert/strict';
const require = createRequire(resolve('.ensayos/runtime/package.json'));
const enc = require('js-tiktoken').getEncoding('o200k_base');
const leer = archivo => readFileSync(archivo,'utf8').replaceAll('\r\n','\n');
const contar = ruta => enc.encode(leer(ruta)).length;
const destino = '.ensayos/medicion-final';
const entrada = 'herramientas/nueva-tienda/pruebas/organizadores.json';
const estado = JSON.parse(leer(join(destino,'.nueva-tienda.json')));
assert.equal(resolve(estado.datos),resolve(entrada));
assert.equal(estado.slug,'orden-en-casa');
assert.ok(estado.pasos['probar-tienda'], 'La generación aún no llegó al pedido de prueba');
for (const [app, productos] of [
  [destino+'/apps/orden-en-casa', ['especiero','tendedero']],
  ['.ensayos/camu/apps/camucamu', ['mermelada','pulpa','vino']],
]) {
  const catalogo = JSON.parse(leer(join(app,'dist/catalogo.json')));
  assert.deepEqual(catalogo.map(p => p.slug).sort(), productos, app);
}
const documentos = ['README.md','CLAUDE.md', ...readdirSync(join(destino,'documentos'))
  .filter(f => f.endsWith('.md')).map(f => 'documentos/'+f)];
assert.equal(documentos.length,8);
const segundos = Object.values(estado.pasos).reduce((total,p) => total+p.segundos,0);
console.log({segundos: Number(segundos.toFixed(1)), ficha:contar(entrada),
  documentos:documentos.reduce((n,f) => n + contar(join(destino,f)),0),
  personalizacion:contar('specs/003-plantilla/ensayo/orden.mjs')});
