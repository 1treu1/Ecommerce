// Lee la ficha de la tienda (que es TypeScript) desde las herramientas, que son JavaScript: la empaqueta con esbuild,
// sin escribir nada en el disco, y la importa. Así las herramientas ven lo mismo que la página.
import { build } from 'esbuild';
import { fileURLToPath } from 'node:url';

const raiz = fileURLToPath(new URL('../', import.meta.url));

/**
 * @param {string} contents un módulo que reexporta lo que se quiere leer, con rutas desde la raíz de la tienda
 * @param {string} [desde] la raíz de la tienda: esta, o la que está armando el generador
 */
export async function importar(contents, desde = raiz) {
  const r = await build({
    stdin: { contents, resolveDir: desde, loader: 'ts' },
    bundle: true,
    write: false,
    format: 'esm',
    platform: 'node',
    logLevel: 'silent',
  });
  return import(`data:text/javascript;base64,${Buffer.from(r.outputFiles[0].text).toString('base64')}`);
}

/** `negocio`, `expediente` y `marca`, como los ve la tienda. */
export const leerFicha = (desde = raiz) =>
  importar("export { negocio, expediente } from './src/negocio';\nexport { marca } from './src/data/marca';", desde);

/** Solo `negocio`, de esta tienda ('./src/negocio') o de la de muestra ('./pruebas/ficha/negocio'). */
export const leerNegocio = async (ruta = './src/negocio') => (await importar(`export { negocio } from ${JSON.stringify(ruta)};`)).negocio;
