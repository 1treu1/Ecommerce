// R32: los nombres de Cloudflare salen de la ficha. El generador los escribe en wrangler.jsonc, y esta prueba revisa que
// digan lo mismo: así nadie publica una tienda con la base o las fotos de otra. Es del grupo «tienda»: lee la ficha de verdad.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, test } from 'vitest';
import { leerJsonc } from '../herramientas/jsonc.mjs';
import { negocio } from '../src/negocio';
import { RAIZ } from './muestra';

const config = leerJsonc(readFileSync(join(RAIZ, 'wrangler.jsonc'), 'utf8'));
const { slug } = negocio;

describe(`wrangler.jsonc dice lo mismo que la ficha de ${negocio.nombre} (R32)`, () => {
  test('el Worker, la base y las fotos llevan el slug', () => {
    expect(config.name).toBe(slug);
    expect(config.d1_databases.map((d: { binding: string; database_name: string }) => [d.binding, d.database_name])).toEqual([['BASE', `${slug}-datos`]]);
    const fotos = (config.r2_buckets ?? []).map((b: { binding: string; bucket_name: string }) => [b.binding, b.bucket_name]);
    expect(fotos).toEqual(negocio.modulos.fotosDesdeElPanel ? [['FOTOS', `${slug}-fotos`]] : []);
  });

  test('sin dominio vive en la dirección gratis de Cloudflare; con dominio, solo en el suyo, con y sin www', () => {
    const dominio = negocio.dominio.replace(/^https:\/\//, '');
    if (!dominio) {
      expect(config.routes ?? []).toEqual([]);
      expect(config.workers_dev).toBe(true);
    } else {
      expect(config.routes).toEqual([
        { pattern: dominio, custom_domain: true },
        { pattern: `www.${dominio}`, custom_domain: true },
      ]);
      expect(config.workers_dev).toBe(false);
    }
  });

  test('la limpieza corre cada noche', () => {
    expect(config.triggers.crons).toEqual(['0 8 * * *']);
  });
});
