// Los archivos de la ficha que las pruebas cambian por los de la tienda de muestra (pruebas/ficha/). Así las pruebas
// del núcleo pasan igual en cualquier tienda, sin importar sus productos, sus envíos ni sus textos (E1).
// Lo usan vitest.config.ts, al cargar cada archivo, y el banco de pruebas (tienda.ts), al armar el Worker.
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

export const RAIZ = fileURLToPath(new URL('..', import.meta.url));

const FICHA = /^src[\\/](?:(negocio)|data[\\/](envios|textos|marca|creditos|nosotros))(?:\.ts)?$/;

/** Si `ruta` (absoluta) es un archivo de la ficha de la tienda, el de la muestra que lo cambia. Si no, null. */
export function deLaMuestra(ruta: string): string | null {
  const m = relative(RAIZ, ruta).match(FICHA);
  return m ? join(RAIZ, 'pruebas', 'ficha', `${m[1] ?? m[2]}.ts`) : null;
}
