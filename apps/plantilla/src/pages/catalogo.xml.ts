// El catálogo para Meta y Google, en RSS. Solo salen los productos que salen en Google: la tienda abierta y el producto
// listo (real, con foto real y con su permiso, si lo necesita). Lo que lleva alcohol nunca sale: Meta no lo acepta en sus
// catálogos. Si un permiso vence después de publicar, el Worker saca ese producto de aquí (src/modulos/catalogo/servidor).
import rss from '@astrojs/rss';
import { getImage } from 'astro:assets';
import type { APIRoute } from 'astro';
import { etiquetas } from '../modulos/seo';
import { idDelArticulo } from '../modulos/catalogo';
import { fotoReal, presentaciones, productoEnGoogle, soloMayores, todos } from '../modulos/catalogo/astro';
import { negocio } from '../negocio';

export const GET: APIRoute = async ({ site }) => {
  const vendibles = (await todos()).filter((p) => productoEnGoogle(p) && !soloMayores(p) && p.data.conservacion !== 'alcohol');
  const items = await Promise.all(
    vendibles.map(async (p) => {
      const foto = await getImage({ src: fotoReal(p)!.src, format: 'jpeg', width: 1200 });
      const enlace = new URL(`/producto/${p.id}/`, site).href;
      return presentaciones(p).map((x) => ({
        title: `${p.data.nombre} (${x.etiqueta})`,
        link: enlace,
        customData: etiquetas({
          id: idDelArticulo(p.id, x),
          grupo: p.id,
          titulo: `${p.data.nombre} (${x.etiqueta})`,
          descripcion: p.data.descripcion ?? p.data.resumen,
          enlace,
          imagen: new URL(foto.src, site).href,
          precio: x.precio,
          disponible: p.data.disponible,
          marca: p.data.marca ?? negocio.nombre,
          codigoDeBarras: p.data.codigoDeBarras,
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
