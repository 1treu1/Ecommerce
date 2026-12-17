// El catálogo para Meta y Google, en RSS. Solo salen los productos listos para vender.
import rss from '@astrojs/rss';
import { getImage } from 'astro:assets';
import type { APIRoute } from 'astro';
import { etiquetas } from '../lib/catalogo';
import { listo, nombrePack, todos } from '../lib/tienda';
import { negocio } from '../negocio';

export const GET: APIRoute = async ({ site }) => {
  const items = await Promise.all(
    (await todos()).filter(listo).map(async (p) => {
      const foto = await getImage({ src: p.data.fotos[0].src, format: 'jpeg', width: 1200 });
      const enlace = new URL(`/producto/${p.id}/`, site).href;
      return p.data.packs.map((pack) => ({
        title: `${p.data.nombre} (${nombrePack(p, pack.unidades)})`,
        link: enlace,
        customData: etiquetas({
          id: `${p.id}-${pack.unidades}`,
          grupo: p.id,
          titulo: `${p.data.nombre} (${nombrePack(p, pack.unidades)})`,
          descripcion: p.data.resumen,
          enlace,
          imagen: new URL(foto.src, site).href,
          precio: pack.precio,
          disponible: p.data.disponible,
          marca: negocio.nombre,
        }),
      }));
    }),
  );

  return rss({
    title: negocio.nombre,
    description: negocio.descripcion,
    site: site!,
    xmlns: { g: 'http://base.google.com/ns/1.0' },
    items: items.flat(),
  });
};
