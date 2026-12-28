import type { APIRoute } from 'astro';
import { negocio } from '../negocio';

// Siempre abierto: lo que no debe salir en Google (el pedido, el panel, los seguimientos, un producto que no está
// listo, la tienda entera mientras no esté abierta) no se bloquea aquí, sino con noindex en su página. Google tiene
// que poder entrar para leerlo: bloqueada, una página puede salir igual si alguien la enlaza.
// El mapa del sitio solo existe con la tienda abierta (negocio.estado).
export const GET: APIRoute = ({ site }) =>
  new Response(`User-agent: *\nAllow: /\n${negocio.estado === 'abierta' ? `\nSitemap: ${new URL('/sitemap-index.xml', site)}\n` : ''}`);
