// Lo que el generador toma de la plantilla. No tiene librerías propias: usa las de apps/plantilla, y revisa la ficha con
// el mismo esquema que la construcción y las pruebas (R12), para que nunca digan cosas distintas.
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const ECOMMERCE = fileURLToPath(new URL('../../', import.meta.url));
export const PLANTILLA = join(ECOMMERCE, 'apps', 'plantilla');

/** Una herramienta de la plantilla (apps/plantilla/herramientas). */
export const herramienta = (nombre) => import(pathToFileURL(join(PLANTILLA, 'herramientas', nombre)).href);

let ficha;

/**
 * El módulo `ficha` de la plantilla, con lo que hace falta para usarlo: los nombres de las presentaciones, los municipios,
 * zod y la marca neutra. Se empaqueta una vez por corrida (tarda un par de segundos).
 */
export async function moduloFicha() {
  if (!ficha) {
    const { importar } = await herramienta('leer-ficha.mjs');
    ficha = await importar(
      [
        "export * from './src/modulos/ficha';",
        "export { etiqueta } from './src/modulos/carrito/carrito';",
        "export { default as datosMunicipios } from './src/modulos/envios/datos/municipios.json';",
        "export { z } from 'astro/zod';",
        "export { marca as marcaNeutra } from './pruebas/ficha/marca';",
        "export { negocio as muestra } from './pruebas/ficha/negocio';",
      ].join('\n'),
      PLANTILLA,
    );
  }
  return ficha;
}

/** De qué commit de Ecommerce sale la tienda, y si había cambios sin guardar en la plantilla (R4). */
export function commitDeLaPlantilla() {
  const git = (...args) => {
    try {
      return execFileSync('git', ['-C', ECOMMERCE, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
    } catch {
      return '';
    }
  };
  const commit = git('rev-parse', 'HEAD');
  return { commit: commit || 'sin commit', conCambios: git('status', '--porcelain', '--', 'apps/plantilla') !== '' };
}
