import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { idsCuartos } from './data/cuartos';

const productos = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/productos' }),
  schema: ({ image }) =>
    z.object({
      nombre: z.string().max(60),
      resumen: z.string().max(140),
      cuarto: z.enum(idsCuartos),
      orden: z.number().default(99),
      // Cómo se llama una unidad y cómo se llaman varias: "1 caja", "6 cajas".
      unidad: z.string(),
      unidades: z.string(),
      packs: z
        .array(z.object({ unidades: z.number().int().positive(), precio: z.number().int().min(1000) }))
        .min(1)
        .refine((p) => p.every((x, i) => i === 0 || x.unidades > p[i - 1].unidades), 'Ordena los packs de menor a mayor'),
      fotos: z.array(z.object({ src: image(), alt: z.string() })).min(1),
      ficha: z.record(z.string(), z.string()),
      disponible: z.boolean().default(true),
      // true = producto inventado para ver el diseño. No sale en el catálogo de Meta y Google.
      muestra: z.boolean().default(false),
    }),
});

export const collections = { productos };
