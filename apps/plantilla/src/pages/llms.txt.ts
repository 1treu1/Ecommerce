// Un resumen de la tienda para los asistentes de IA que ayudan a comprar.
import type { APIRoute } from 'astro';
import { cop } from '../modulos/base';
import { presentaciones, soloMayores, todos } from '../modulos/catalogo/astro';
import { pago } from '../modulos/pedidos';
import { negocio } from '../negocio';

export const GET: APIRoute = async ({ site }) => {
  const enlace = (ruta: string) => new URL(ruta, site).href;
  const productos = (await todos()).map(
    (p) =>
      `- [${p.data.nombre}](${enlace(`/producto/${p.id}/`)}): ${p.data.resumen} ` +
      presentaciones(p)
        .map((x) => `${x.etiqueta} ${cop(x.precio)}`)
        .join(', ') +
      (soloMayores(p) ? '. Solo para mayores de 18 años' : '') +
      (p.data.conservacion === 'congelado' && negocio.frio ? '. Viaja con frío, solo por rutas rápidas' : '') +
      (p.data.disponible ? '.' : '. Agotado.'),
  );
  return new Response(
    [
      `# ${negocio.nombre}`,
      '',
      `> ${negocio.descripcion} El envío depende del municipio. El pedido se hace por WhatsApp. ${pago.enLosTerminos} Precios en pesos colombianos.`,
      '',
      '## Productos',
      '',
      ...productos,
      '',
      '## Políticas',
      '',
      `- [Envíos](${enlace('/politicas/envios/')})`,
      `- [Cambios y devoluciones](${enlace('/politicas/cambios/')})`,
      `- [Datos personales](${enlace('/politicas/datos/')})`,
      `- [Términos](${enlace('/politicas/terminos/')})`,
      '',
    ].join('\n'),
  );
};
