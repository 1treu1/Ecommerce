// Un resumen de la tienda para los asistentes de IA que ayudan a comprar.
import type { APIRoute } from 'astro';
import { cop } from '../lib/dinero';
import { nombrePack, todos } from '../lib/tienda';
import { negocio } from '../negocio';

export const GET: APIRoute = async ({ site }) => {
  const enlace = (ruta: string) => new URL(ruta, site).href;
  const productos = (await todos()).map(
    (p) =>
      `- [${p.data.nombre}](${enlace(`/producto/${p.id}/`)}): ${p.data.resumen} ` +
      p.data.packs.map((x) => `${nombrePack(p, x.unidades)} ${cop(x.precio)}`).join(', ') +
      (p.data.disponible ? '.' : '. Agotado.'),
  );
  return new Response(
    [
      `# ${negocio.nombre}`,
      '',
      `> ${negocio.descripcion} Envíos en Colombia. Precios en pesos colombianos.`,
      '',
      '## Productos',
      '',
      ...productos,
      '',
      '## Políticas',
      '',
      `- [Envíos](${enlace('/politicas/envios/')})`,
      `- [Cambios y garantía](${enlace('/politicas/cambios/')})`,
      `- [Datos personales](${enlace('/politicas/datos/')})`,
      `- [Términos](${enlace('/politicas/terminos/')})`,
      '',
    ].join('\n'),
  );
};
