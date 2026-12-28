// Dos grupos de pruebas:
// - «plantilla»: el núcleo, siempre con la tienda de muestra (pruebas/ficha/) en vez de la ficha de esta tienda.
//   Son las mismas en todas las tiendas y tienen que pasar igual en todas.
// - «tienda»: con la ficha de verdad de esta tienda: un pedido completo (pruebas/mi-tienda.test.ts) y los nombres de
//   Cloudflare (pruebas/mi-cloudflare.test.ts).
import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';
import { deLaMuestra } from './pruebas/muestra.ts';

const conLaMuestra: Plugin = {
  name: 'ficha-de-muestra',
  enforce: 'pre',
  async resolveId(fuente, importador, opciones) {
    if (!importador || !/negocio|data/.test(fuente)) return null;
    const r = await this.resolve(fuente, importador, { ...opciones, skipSelf: true });
    return r ? deLaMuestra(r.id) : null;
  },
};

export default defineConfig({
  test: {
    projects: [
      {
        plugins: [conLaMuestra],
        test: { name: 'plantilla', include: ['src/**/*.test.ts', 'pruebas/**/*.test.ts'], exclude: ['pruebas/mi-*.test.ts'] },
      },
      { test: { name: 'tienda', include: ['pruebas/mi-*.test.ts'] } },
    ],
  },
});
