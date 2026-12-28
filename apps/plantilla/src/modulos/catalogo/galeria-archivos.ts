// Las fotos de cada producto que vienen en src/content/productos, ya achicadas y pasadas a AVIF y WebP
// al publicar. Las usa la ficha del producto y /galerias.json (que el Worker junta con las del panel).
// Solo funciona dentro de Astro (usa astro:assets).
import { getImage } from 'astro:assets';
import type { FotoGaleria } from './galeria';
import type { Producto } from './tienda';

const MAXIMO = 1400;

export async function fotosDeArchivo(p: Producto): Promise<FotoGaleria[]> {
  return Promise.all(
    p.data.fotos.map(async (f, i): Promise<FotoGaleria> => {
      const base = { id: `archivo-${i}`, alt: f.alt, pie: f.pie ?? null };
      if (f.src.format === 'svg') return { ...base, ancho: 800, alto: 800, dibujo: true, src: f.src.src, miniatura: f.src.src };
      const anchos = [...new Set([...[480, 720, 960].filter((w) => w < f.src.width), Math.min(f.src.width, MAXIMO)])];
      const [avif, webp, miniatura] = await Promise.all([
        getImage({ src: f.src, format: 'avif', widths: anchos }),
        getImage({ src: f.src, format: 'webp', widths: anchos }),
        getImage({ src: f.src, format: 'webp', width: 160 }),
      ]);
      const ancho = Math.min(f.src.width, 960);
      return {
        ...base,
        ancho,
        alto: Math.round((f.src.height * ancho) / f.src.width),
        src: webp.src,
        avif: avif.srcSet.attribute,
        webp: webp.srcSet.attribute,
        miniatura: miniatura.src,
      };
    }),
  );
}
