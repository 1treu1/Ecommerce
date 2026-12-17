import type { APIRoute } from 'astro';
import { faltantes } from '../lib/tienda';

// Mientras la tienda esté en prueba, los buscadores no la muestran.
export const GET: APIRoute = async ({ site }) => {
  const prueba = (await faltantes()).length > 0;
  return new Response(
    prueba
      ? 'User-agent: *\nDisallow: /\n'
      : `User-agent: *\nAllow: /\nDisallow: /pedido/\n\nSitemap: ${new URL('/sitemap-index.xml', site)}\n`,
  );
};
