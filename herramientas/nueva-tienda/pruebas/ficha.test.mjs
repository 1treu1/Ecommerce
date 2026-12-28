// Cómo escribe el generador la ficha: TypeScript como lo deja Prettier, y los nombres de Cloudflare desde el slug (R32).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { conLaBase, productoMd, texto, ts, wranglerDe } from '../ficha.mjs';
import { herramienta, PLANTILLA } from '../plantilla.mjs';

const WRANGLER = readFileSync(join(PLANTILLA, 'wrangler.jsonc'), 'utf8');
const MODULOS = { fotosDesdeElPanel: true };

describe('TypeScript como lo deja Prettier', () => {
  it('los textos van con comillas simples, salvo que tengan más simples que dobles', () => {
    assert.equal(texto('Bogotá'), "'Bogotá'");
    assert.equal(texto("Pa'l frío"), `"Pa'l frío"`);
    assert.equal(texto('Dice "hola" y \'chao\''), `'Dice "hola" y \\'chao\\''`);
    assert.equal(texto('a\\b'), "'a\\\\b'");
  });

  it('en una línea si cabe en 160 columnas; si no, abierto y con coma al final', () => {
    assert.equal(ts({ a: 1, b: 'x', 'con-guion': [true, null] }), "{ a: 1, b: 'x', 'con-guion': [true, null] }");
    const largo = { texto: 'x'.repeat(150), otro: 1 };
    assert.equal(ts(largo), `{\n  texto: '${'x'.repeat(150)}',\n  otro: 1,\n}`);
    assert.equal(ts({ a: 1 }, 0, 0, true), '{\n  a: 1,\n}');
    assert.equal(ts([]), '[]');
  });
});

describe('los productos en Markdown', () => {
  it('las palabras sueltas sin comillas, y los demás textos entre comillas, que YAML lee igual que JSON', () => {
    const md = productoMd({
      datos: {
        nombre: 'Dulce: "el de la abuela"',
        orden: 1,
        presentaciones: [{ contenido: 500, unidad: 'g', precio: 9000, peso: 560 }],
        ficha: {},
        retracto: 'perecedero',
      },
      texto: '',
    });
    assert.equal(
      md,
      '---\nnombre: "Dulce: \\"el de la abuela\\""\norden: 1\npresentaciones:\n  - { contenido: 500, unidad: g, precio: 9000, peso: 560 }\nficha: {}\nretracto: perecedero\n---\n',
    );
  });
});

describe('los nombres de Cloudflare (R32)', async () => {
  const { leerJsonc } = await herramienta('jsonc.mjs');

  it('sin dominio, la dirección gratis de Cloudflare', () => {
    const c = leerJsonc(wranglerDe(WRANGLER, { slug: 'mi-tienda', dominio: '', modulos: MODULOS }));
    assert.deepEqual(
      [c.name, c.d1_databases[0].database_name, c.r2_buckets[0].bucket_name, c.workers_dev, c.routes],
      ['mi-tienda', 'mi-tienda-datos', 'mi-tienda-fotos', true, undefined],
    );
  });

  it('con dominio, solo el suyo, con y sin www', () => {
    const c = leerJsonc(wranglerDe(WRANGLER, { slug: 'mi-tienda', dominio: 'https://mitienda.com.co', modulos: MODULOS }));
    assert.deepEqual(c.routes, [
      { pattern: 'mitienda.com.co', custom_domain: true },
      { pattern: 'www.mitienda.com.co', custom_domain: true },
    ]);
    assert.equal(c.workers_dev, false);
  });

  it('sin fotos desde el panel, no pide el depósito de fotos', () => {
    const t = wranglerDe(WRANGLER, { slug: 'mi-tienda', dominio: '', modulos: { fotosDesdeElPanel: false } });
    assert.equal(leerJsonc(t).r2_buckets, undefined);
    assert.doesNotMatch(t, /R2/);
  });

  it('el id de la base, cuando Cloudflare la crea', () => {
    const id = '0123abcd-0000-4000-8000-0123456789ab';
    const c = leerJsonc(conLaBase(wranglerDe(WRANGLER, { slug: 'mi-tienda', dominio: '', modulos: MODULOS }), id));
    assert.equal(c.d1_databases[0].database_id, id);
  });
});
